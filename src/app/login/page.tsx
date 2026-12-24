"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const result = await authClient.signIn.email({ email, password, callbackURL: "/admin" });

    if (result.error) {
      setError(result.error.message ?? "Unable to sign in");
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.15fr_.85fr]">
      <section className="hidden flex-col justify-between bg-[#101828] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[var(--brand)]">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <p className="font-semibold">Sentinel Workforce</p>
            <p className="text-sm text-slate-400">Admin Console</p>
          </div>
        </div>
        <div className="max-w-xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-blue-400">Operations control</p>
          <h1 className="text-5xl font-semibold leading-tight">Workforce security, without blind spots.</h1>
        </div>
        <p className="text-sm text-slate-500">Secure access for authorized staff only</p>
      </section>

      <section className="flex items-center justify-center bg-white px-6">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid size-10 place-items-center rounded-xl bg-[var(--brand)] text-white">
              <ShieldCheck className="size-6" />
            </div>
            <p className="font-semibold text-slate-900">Sentinel Workforce</p>
          </div>
          <h2 className="text-3xl font-semibold text-slate-950">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-500">Sign in to your admin account</p>

          {error && (
            <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <label className="mt-8 block text-sm font-medium text-slate-700" htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" required autoComplete="email"
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            placeholder="admin@company.com" />

          <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password"
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            placeholder="Enter your password" />

          <button type="submit" disabled={loading}
            className="mt-7 h-11 w-full rounded-lg bg-[var(--brand)] text-sm font-semibold text-white transition hover:bg-[var(--brand-strong)] disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <p className="mt-5 text-center text-sm text-slate-500">
            First time setting up?{" "}
            <Link href="/register-admin" className="font-medium text-blue-700 hover:text-blue-800">
              Create the initial Admin
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
