import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { auth } from "@/lib/auth";
import { AdminNavigation } from "@/components/admin-navigation";

export const instant = false;

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNavigation userName={session.user.name} userEmail={session.user.email} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white pl-16 pr-4 sm:px-6">
          <div><p className="text-sm font-semibold text-slate-900">Operations</p><p className="text-xs text-slate-500">Security Workforce Management</p></div>
          <button aria-label="Notifications" className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600"><Bell className="size-4" /></button>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
