"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ensureCompanyMembership } from "@/lib/membership";

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/worker";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setSuccess(false);

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim() || null
        },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      }
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      try {
        await ensureCompanyMembership(supabase, { fullName });
      } catch (membershipError) {
        setMessage(membershipError instanceof Error ? membershipError.message : "Could not add you to the company roster.");
        setLoading(false);
        return;
      }

      router.push(next);
      router.refresh();
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-neutral-950">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <span className="text-[14px] font-semibold tracking-[-0.01em]">
            Barack Group Puncher
          </span>
          <Link href="/login" className="text-[13px] text-white/65 transition hover:text-white">
            Sign in
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto max-w-lg">
          <div className="border-b border-neutral-900 pb-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Create account
            </p>
            <h1 className="mt-4 text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-black sm:text-[56px]">
              Join the timekeeping system
            </h1>
            <p className="mt-5 text-[16px] leading-7 text-neutral-600">
              Everyone starts as a worker. An admin can set `portal_role` to `admin` in Supabase when needed.
            </p>
          </div>

          <div className="mt-8 border border-neutral-300 bg-white">
            <form onSubmit={handleSubmit}>
              <label className="grid gap-2 border-b border-neutral-200 px-5 py-5 sm:grid-cols-[120px_1fr] sm:items-center">
                <span className="text-[13px] font-medium text-neutral-500">Full name</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Maria Lopez"
                  className="h-11 w-full rounded-md border border-neutral-300 px-3 text-[15px] text-black outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                />
              </label>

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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="h-11 w-full rounded-md border border-neutral-300 px-3 text-[15px] text-black outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                />
              </label>

              <label className="grid gap-2 border-b border-neutral-200 px-5 py-5 sm:grid-cols-[120px_1fr] sm:items-center">
                <span className="text-[13px] font-medium text-neutral-500">Confirm</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat password"
                  className="h-11 w-full rounded-md border border-neutral-300 px-3 text-[15px] text-black outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                />
              </label>

              <div className="px-5 py-5">
                <button
                  type="submit"
                  disabled={loading || success}
                  className="h-11 w-full rounded-md border border-black bg-black text-[14px] font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>
              </div>
            </form>
          </div>

          {message && (
            <p className="mt-5 border-l-2 border-black bg-white px-4 py-3 text-[14px] font-medium text-neutral-700">
              {message}
            </p>
          )}

          {success && (
            <p className="mt-5 border-l-2 border-[#4f8d42] bg-[#f4fbf1] px-4 py-3 text-[14px] font-medium text-[#356b2d]">
              Account created. Check your email to confirm, then sign in.
            </p>
          )}

          <p className="mt-8 text-[14px] text-neutral-600">
            Already have an account?{" "}
            <Link href={`/login${next !== "/worker" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-black underline decoration-neutral-300 underline-offset-4 hover:decoration-black">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f4ee] text-[14px] text-neutral-500">
          Loading sign-up...
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
