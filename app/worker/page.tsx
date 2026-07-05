"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { resolveCompanyId, getRpcErrorMessage } from "@/lib/company";
import { ensureCompanyMembership } from "@/lib/membership";
import { getAccurateBrowserPosition, geolocationErrorMessage, formatAccuracyMeters } from "@/lib/geolocation";
import type { WorkerCurrentStatus } from "@/lib/types";

export default function WorkerClockPage() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState<"clock_in" | "clock_out" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [workerStatus, setWorkerStatus] = useState<WorkerCurrentStatus | null>(null);

  const loadWorkerContext = useCallback(async () => {
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    let resolvedCompanyId = await resolveCompanyId(supabase, user.id);

    if (!resolvedCompanyId) {
      try {
        await ensureCompanyMembership(supabase, {
          fullName: user.user_metadata?.full_name as string | undefined
        });
        resolvedCompanyId = await resolveCompanyId(supabase, user.id);
      } catch (membershipError) {
        setMessage(
          membershipError instanceof Error
            ? membershipError.message
            : "Could not add you to the company roster."
        );
        setLoading(false);
        return;
      }
    }

    if (!resolvedCompanyId) {
      setMessage("No active company membership found.");
      setLoading(false);
      return;
    }

    setCompanyId(resolvedCompanyId);

    const { data: statusRows, error: statusError } = await supabase
      .from("v_worker_current_status")
      .select("*")
      .eq("company_id", resolvedCompanyId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (statusError) {
      setMessage(statusError.message);
    } else {
      setWorkerStatus(statusRows as WorkerCurrentStatus | null);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadWorkerContext();
  }, [loadWorkerContext]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/login?next=/worker";
  }

  async function submitPunch(action: "clock_in" | "clock_out") {
    if (!companyId) return;
    setMessage(null);

    try {
      setPunching(action);
      const coords = await getAccurateBrowserPosition();
      const accuracyLabel = formatAccuracyMeters(coords.accuracyMeters);

      if (action === "clock_in") {
        const { error } = await supabase.rpc("clock_in", {
          p_company_id: companyId,
          p_work_site_id: null,
          p_latitude: coords.latitude,
          p_longitude: coords.longitude,
          p_accuracy_m: coords.accuracyMeters,
          p_altitude_m: coords.altitudeMeters,
          p_heading_deg: coords.headingDeg,
          p_speed_mps: coords.speedMps,
          p_location_permission: "granted",
          p_note: null,
          p_source: "web",
          p_user_agent: navigator.userAgent
        });

        if (error) throw new Error(getRpcErrorMessage(error));
        setMessage(`Punch in saved ${accuracyLabel}. Visible on the admin spreadsheet.`);
      } else {
        const openEntryId = workerStatus?.open_time_entry_id;
        if (!openEntryId) {
          throw new Error("You are not punched in.");
        }

        const { error } = await supabase.rpc("clock_out", {
          p_time_entry_id: openEntryId,
          p_work_site_id: null,
          p_latitude: coords.latitude,
          p_longitude: coords.longitude,
          p_accuracy_m: coords.accuracyMeters,
          p_altitude_m: coords.altitudeMeters,
          p_heading_deg: coords.headingDeg,
          p_speed_mps: coords.speedMps,
          p_location_permission: "granted",
          p_note: null,
          p_source: "web",
          p_user_agent: navigator.userAgent
        });

        if (error) throw new Error(getRpcErrorMessage(error));
        setMessage(`Punch out saved ${accuracyLabel}. Shift is on the admin spreadsheet.`);
      }

      await loadWorkerContext();
    } catch (error) {
      setMessage(geolocationErrorMessage(error));
    } finally {
      setPunching(null);
    }
  }

  const isPunchedIn = workerStatus?.worker_status === "clocked_in";
  const displayName = workerStatus?.worker_name || "Worker";

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-neutral-950">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between px-5 py-4">
          <Link href="/" className="text-[14px] font-semibold">
            Barack Group Puncher
          </Link>
          <button type="button" onClick={handleSignOut} className="text-[13px] text-white/60 hover:text-white">
            Sign out
          </button>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-57px)] max-w-lg flex-col justify-center px-5 py-10">
        <div className="border border-neutral-300 bg-white p-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Time clock
          </p>
          <h1 className="mt-3 text-[32px] font-semibold tracking-[-0.04em] text-black">
            {loading ? "Loading..." : displayName}
          </h1>
          <p className="mt-2 text-[15px] text-neutral-600">
            {loading ? "..." : isPunchedIn ? "You are punched in." : "You are punched out."}
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => submitPunch("clock_in")}
              disabled={loading || punching !== null || isPunchedIn || !companyId}
              className="h-14 rounded-md border border-black bg-black text-[16px] font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {punching === "clock_in" ? "Getting GPS fix..." : "Punch in"}
            </button>
            <button
              type="button"
              onClick={() => submitPunch("clock_out")}
              disabled={loading || punching !== null || !isPunchedIn}
              className="h-14 rounded-md border border-neutral-300 bg-white text-[16px] font-semibold text-black transition hover:border-neutral-900 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {punching === "clock_out" ? "Getting GPS fix..." : "Punch out"}
            </button>
          </div>

          {message && (
            <p className="mt-5 border-l-2 border-black bg-neutral-50 px-3 py-2 text-[14px] text-neutral-700">
              {message}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
