"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function LogoutButton({
  variant = "sidebar",
  className,
  collapsed = false,
}: {
  variant?: "sidebar" | "menu";
  className?: string;
  collapsed?: boolean;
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
        aria-label={collapsed ? "Sign out" : undefined}
        title={collapsed ? "Sign out" : undefined}
        className={cn("flex h-10 w-full items-center gap-3 rounded-lg text-sm font-medium text-[#cbd5e1] transition hover:bg-[#1f2937] hover:text-white disabled:opacity-60", collapsed ? "justify-center px-2" : "px-3")}
      >
        <LogOut className="size-4" />
        <span className={collapsed ? "sr-only" : undefined}>{loading ? "Signing out..." : "Sign out"}</span>
      </button>
      {error && (
        <p
          role="alert"
          className={cn("absolute bottom-full z-30 mb-2 w-56 rounded-lg border border-red-200 bg-white p-3 text-xs text-red-700 shadow-lg", collapsed ? "left-full ml-2" : "left-0")}
        >
          {error}
        </p>
      )}
    </div>
  );
}
