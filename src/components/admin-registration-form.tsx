"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

export function AdminRegistrationForm() {
  const router = useRouter();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/bootstrap-admin")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to check registration status");
        return (await response.json()) as { available: boolean };
      })
      .then((result) => {
        if (active) setAvailable(result.available);
      })
      .catch(() => {
        if (active) setError("Unable to check registration status. Please try again.");
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    let response: Response;
    let result: { error?: { message?: string }; message?: string };
    try {
      response = await fetch("/api/v1/auth/bootstrap-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      result = (await response.json()) as {
        error?: { message?: string };
        message?: string;
      };
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setLoading(false);
      return;
    }

    if (!response.ok) {
      setError(result.error?.message ?? result.message ?? "Could not create the admin account");
      setLoading(false);
      if (response.status === 409) setAvailable(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-blue-600 text-white">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <p className="font-semibold text-slate-950">Sentinel Workforce</p>
            <p className="text-sm text-slate-500">Initial administrator setup</p>
          </div>
        </div>

        {available === false ? (
          <>
            <h1 className="text-xl font-semibold text-slate-950">Setup already complete</h1>
            <p className="mt-2 text-sm text-slate-600">
              Initial admin registration is closed. Sign in with an existing admin account.
            </p>
            <Link href="/login" className="mt-6 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-800">
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-slate-950">Create the first Admin</h1>
            <p className="mt-2 text-sm text-slate-600">
              This one-time setup creates the primary administrator for this system.
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-slate-700">Full name</label>
                <input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name"
                  className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">Admin email</label>
                <input id="email" name="email" type="email" required maxLength={254} autoComplete="email"
                  className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label>
                <input id="password" name="password" type="password" required minLength={8} maxLength={128}
                  autoComplete="new-password" aria-describedby="password-hint"
                  className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                <p id="password-hint" className="mt-1 text-xs text-slate-500">Use at least 8 characters.</p>
              </div>
              <button type="submit" disabled={loading || available !== true}
                className="h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "Creating account..." : available === null ? "Checking setup..." : "Create Admin account"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Already registered? <Link href="/login" className="font-medium text-blue-700 hover:text-blue-800">Sign in</Link>
            </p>
          </>
        )}
      </section>
    </main>
  );
}
