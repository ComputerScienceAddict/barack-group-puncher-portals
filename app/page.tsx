import Link from "next/link";
import { SignOutButton } from "@/app/components/SignOutButton";

export default function PortalSelectPage() {
  return (
    <main className="min-h-screen bg-[#f7f4ee] text-neutral-950">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="text-[14px] font-semibold tracking-[-0.01em]">
            Barack Group Puncher
          </Link>
          <div className="flex items-center gap-5 text-[13px]">
            <span className="text-white/65">Portal directory</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="border-b border-neutral-900 pb-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Select access
          </p>
          <h1 className="mt-4 max-w-3xl text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-black sm:text-[64px]">
            Two portals. One timekeeping system.
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-7 text-neutral-600">
            Workers punch with GPS after signing in. Admins review shift records from Supabase and export payroll-ready Excel files.
          </p>
        </div>

        <div className="grid gap-5 py-8 lg:grid-cols-2">
          <Link
            href="/worker"
            className="group border border-neutral-300 bg-white p-6 transition hover:border-neutral-900"
          >
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Worker page</p>
                <h2 className="mt-4 text-[30px] font-semibold tracking-[-0.04em] text-black">Punch in / out</h2>
                <p className="mt-3 max-w-md text-[15px] leading-7 text-neutral-600">
                  Two buttons. GPS saves when you punch.
                </p>
              </div>
              <span className="mt-1 border border-neutral-300 px-3 py-1.5 text-[12px] font-medium text-neutral-700 group-hover:border-neutral-900">
                Open
              </span>
            </div>
          </Link>

          <Link
            href="/admin"
            className="group border border-neutral-300 bg-white p-6 transition hover:border-neutral-900"
          >
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Admin page</p>
                <h2 className="mt-4 text-[30px] font-semibold tracking-[-0.04em] text-black">Records control</h2>
                <p className="mt-3 max-w-md text-[15px] leading-7 text-neutral-600">
                  Supervisor view for searching, reviewing location records, and exporting payroll-ready Excel files.
                </p>
              </div>
              <span className="mt-1 border border-neutral-300 px-3 py-1.5 text-[12px] font-medium text-neutral-700 group-hover:border-neutral-900">
                Open
              </span>
            </div>
          </Link>
        </div>
      </section>
    </main>
  );
}
