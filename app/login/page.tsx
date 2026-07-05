"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ensureCompanyMembership } from "@/lib/membership";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/worker";
  const authError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(
    authError ? "Sign-in failed. Check your credentials and try again." : null
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      try {
        await ensureCompanyMembership(supabase, {
          fullName: data.user.user_metadata?.full_name as string | undefined
        });
      } catch (membershipError) {
        setMessage(membershipError instanceof Error ? membershipError.message : "Could not add you to the company roster.");
        setLoading(false);
        return;
      }
    }

    router.push(next);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-neutral-950">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <span className="text-[14px] font-semibold tracking-[-0.01em]">
            Barack Group Puncher
          </span>
          <div className="flex items-center gap-5 text-[13px]">
            <span className="text-white/65">Account access</span>
            <Link href="/signup" className="text-white/65 transition hover:text-white">
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto max-w-lg">
          <div className="border-b border-neutral-900 pb-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Sign in required
            </p>
            <h1 className="mt-4 text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-black sm:text-[56px]">
              Enter the timekeeping system
            </h1>
            <p className="mt-5 text-[16px] leading-7 text-neutral-600">
              Sign in with your company account before opening the worker punch station or admin records portal.
            </p>
          </div>

          <div className="mt-8 border border-neutral-300 bg-white">
            <form onSubmit={handleSubmit}>
              <label className="grid gap-2 border-b border-neutral-200 px-5 py-5 sm:grid-cols-[120px_1fr] sm:items-center">
                <span className="text-[13px] font-medium text-neutral-500">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="h-11 w-full rounded-md border border-neutral-300 px-3 text-[15px] text-black outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                />
              </label>

              <label className="grid gap-2 border-b border-neutral-200 px-5 py-5 sm:grid-cols-[120px_1fr] sm:items-center">
                <span className="text-[13px] font-medium text-neutral-500">Password</span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="h-11 w-full rounded-md border border-neutral-300 px-3 text-[15px] text-black outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                />
              </label>

              <div className="px-5 py-5">
                <button
                  type="submit"
                  disabled={loading}
                  className="h-11 w-full rounded-md border border-black bg-black text-[14px] font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
              </div>
            </form>
          </div>

          {message && (
            <p className="mt-5 border-l-2 border-black bg-white px-4 py-3 text-[14px] font-medium text-neutral-700">
              {message}
            </p>
          )}

          <p className="mt-8 text-[14px] text-neutral-600">
            Don&apos;t have an account?{" "}
            <Link
              href={`/signup${next !== "/worker" ? `?next=${encodeURIComponent(next)}` : ""}`}
              className="font-semibold text-black underline decoration-neutral-300 underline-offset-4 hover:decoration-black"
            >
              Sign up
            </Link>
          </p>

          <p className="mt-3 text-[13px] leading-6 text-neutral-500">
            After sign-in you will choose between the worker punch station and the admin records portal.
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f4ee] text-[14px] text-neutral-500">
          Loading sign-in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
