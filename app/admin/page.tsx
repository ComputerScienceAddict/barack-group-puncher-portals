"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/client";
import { resolveCompanyId } from "@/lib/company";
import { ensureCompanyMembership } from "@/lib/membership";
import { formatDateTime } from "@/lib/format";
import type { TimeEntryExport, TimeEntryStatus } from "@/lib/types";

type StatusFilter = "all" | TimeEntryStatus;

function formatHours(entry: TimeEntryExport) {
  if (entry.total_hours != null) return entry.total_hours.toFixed(2);
  if (entry.total_minutes != null) return (entry.total_minutes / 60).toFixed(2);
  return entry.status === "open" ? "—" : "0.00";
}

function statusClass(status: TimeEntryStatus) {
  if (status === "open") return "border-[#c9dac4] bg-[#f4fbf1] text-[#356b2d]";
  if (status === "closed") return "border-neutral-300 bg-neutral-50 text-neutral-700";
  if (status === "adjusted") return "border-amber-300 bg-amber-50 text-amber-900";
  return "border-neutral-200 bg-neutral-100 text-neutral-500";
}

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [entries, setEntries] = useState<TimeEntryExport[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    let companyId = await resolveCompanyId(supabase, user.id);
    if (!companyId) {
      try {
        await ensureCompanyMembership(supabase, {
          fullName: user.user_metadata?.full_name as string | undefined
        });
        companyId = await resolveCompanyId(supabase, user.id);
      } catch (membershipError) {
        setMessage(membershipError instanceof Error ? membershipError.message : "Could not add you to the company roster.");
        setLoading(false);
        return;
      }
    }
    if (!companyId) {
      setMessage("No active company membership found.");
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("v_time_entries_export")
      .select("*")
      .eq("company_id", companyId)
      .order("clock_in_at", { ascending: false });
    if (error) setMessage(error.message);
    else setEntries((data || []) as TimeEntryExport[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadEntries(); }, [loadEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!q) return true;
      return [e.worker_name, e.employee_number, e.worker_email, e.department]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [entries, search, statusFilter]);

  const stats = useMemo(() => ({
    employees: new Set(entries.map((e) => e.employee_number || e.worker_name)).size,
    open: entries.filter((e) => e.status === "open").length,
    closed: entries.filter((e) => e.status === "closed").length
  }), [entries]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/login?next=/admin";
  }

  function exportExcel() {
    const rows = filtered.map((e) => ({
      "Employee Name": e.worker_name,
      "Employee #": e.employee_number ?? "",
      "Email": e.worker_email ?? "",
      "Status": e.status,
      "Clock In": formatDateTime(e.clock_in_at),
      "Clock Out": e.clock_out_at ? formatDateTime(e.clock_out_at) : "",
      "Total Hours": formatHours(e),
      "Punch In Latitude": e.clock_in_latitude,
      "Punch In Longitude": e.clock_in_longitude,
      "Punch In Accuracy (m)": e.clock_in_accuracy_m ?? "",
      "Punch In Map": e.clock_in_map_url,
      "Punch Out Latitude": e.clock_out_latitude ?? "",
      "Punch Out Longitude": e.clock_out_longitude ?? "",
      "Punch Out Accuracy (m)": e.clock_out_accuracy_m ?? "",
      "Punch Out Map": e.clock_out_map_url ?? "",
      "Department": e.department ?? "",
      "Work Site": e.work_site_name ?? ""
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet["!cols"] = [
      { wch: 22 }, { wch: 14 }, { wch: 26 }, { wch: 10 }, { wch: 22 }, { wch: 22 },
      { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 44 },
      { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 44 }, { wch: 16 }, { wch: 20 }
    ];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Time entries");
    XLSX.writeFile(book, `time-entries-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-neutral-950">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="text-[14px] font-semibold tracking-[-0.01em]">Barack Group Puncher</Link>
          <div className="flex items-center gap-5 text-[13px]">
            <span className="text-white">Admin Portal</span>
            <Link href="/worker" className="text-white/60 hover:text-white">Worker</Link>
            <button type="button" onClick={handleSignOut} className="text-white/60 hover:text-white">Sign out</button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
        <div className="border-b border-neutral-900 pb-7">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Payroll review</p>
          <h1 className="mt-3 text-[44px] font-semibold leading-none tracking-[-0.055em] sm:text-[60px]">Time entries</h1>
        </div>

        <div className="grid gap-4 py-8 sm:grid-cols-3">
          {[
            ["Unique employees", stats.employees],
            ["Open shifts", stats.open],
            ["Closed shifts", stats.closed]
          ].map(([label, value]) => (
            <div key={label} className="border border-neutral-300 bg-white px-5 py-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-neutral-500">{label}</p>
              <p className="mt-2 text-[32px] font-semibold tracking-[-0.04em]">{value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-y border-neutral-900 bg-white px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee"
            className="h-10 min-w-[200px] flex-1 rounded-md border border-neutral-300 px-3 text-[14px] outline-none focus:border-neutral-900"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="h-10 rounded-md border border-neutral-300 bg-white px-3 text-[14px] outline-none focus:border-neutral-900"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="adjusted">Adjusted</option>
            <option value="voided">Voided</option>
          </select>
          <button type="button" onClick={loadEntries} disabled={loading} className="h-10 rounded-md border border-neutral-300 px-4 text-[14px] font-semibold hover:border-neutral-900 disabled:opacity-50">Refresh</button>
          <button type="button" onClick={exportExcel} disabled={!filtered.length} className="h-10 rounded-md border border-black bg-black px-4 text-[14px] font-semibold text-white hover:bg-neutral-800 disabled:opacity-50">Export Excel</button>
        </div>

        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="min-w-full text-left text-[14px]">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[12px] uppercase tracking-[0.12em] text-neutral-500">
              <tr>
                {["Employee", "Status", "Clock in", "Clock out", "Hours", "Map"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {loading && (
                <tr><td colSpan={6} className="px-4 py-8 text-neutral-500">Loading entries…</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-neutral-500">No punches yet. Workers punch in and out from the time clock.</td></tr>
              )}
              {!loading && filtered.map((entry) => (
                <tr key={entry.time_entry_id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{entry.worker_name}</p>
                    {entry.employee_number && <p className="font-mono text-[12px] text-neutral-500">{entry.employee_number}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-medium capitalize ${statusClass(entry.status)}`}>{entry.status}</span>
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{formatDateTime(entry.clock_in_at)}</td>
                  <td className="px-4 py-3 text-neutral-700">{entry.clock_out_at ? formatDateTime(entry.clock_out_at) : "—"}</td>
                  <td className="px-4 py-3 font-mono">{formatHours(entry)}</td>
                  <td className="px-4 py-3">
                    <a href={entry.clock_in_map_url} target="_blank" rel="noreferrer" className="font-medium text-black underline-offset-2 hover:underline">Review</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {message && (
          <p className="mt-6 max-w-2xl border-l-2 border-black bg-white px-4 py-3 text-[14px] font-medium text-neutral-700">{message}</p>
        )}
      </section>
    </main>
  );
}
