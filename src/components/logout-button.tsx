"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function LogoutButton({
  variant = "sidebar",
  className,
}: {
  variant?: "sidebar" | "menu";
  className?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setError(null);
    setLoading(true);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message ?? "Could not sign out");
        setLoading(false);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try signing out again.");
      setLoading(false);
    }
  }

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className={cn(
          "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 outline-none transition hover:bg-slate-100 disabled:opacity-60",
          className,
        )}
      >
        <LogOut className="size-4" />
        {loading ? "Signing out…" : "Sign out"}
        {error ? (
          <span className="absolute right-3 text-[10px] text-red-600">failed</span>
        ) : null}
      </button>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-60"
      >
        <LogOut className="size-4" />
        <span>{loading ? "Signing out..." : "Sign out"}</span>
      </button>
      {error && (
        <p
          role="alert"
          className="absolute bottom-full left-0 z-30 mb-2 w-56 rounded-lg border border-red-200 bg-white p-3 text-xs text-red-700 shadow-lg"
        >
          {error}
        </p>
      )}
    </div>
  );
}
