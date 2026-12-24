import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, getUserRoles } from "@/lib/rbac";
import { loadOrgSettings } from "@/lib/settings";
import { AdminNavigation } from "@/components/admin-navigation";
import { Breadcrumbs, Topbar } from "@/components/admin-topbar";
import { Toaster } from "@/components/toaster";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const userId = session.user.id;
  const [permissions, roles, unread, organization] = await Promise.all([
    getUserPermissionSet(userId),
    getUserRoles(userId),
    prisma.notification.count({ where: { userId, readAt: null } }),
    loadOrgSettings(),
  ]);

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNavigation
        userName={session.user.name}
        userEmail={session.user.email}
        roles={roles}
        permissions={[...permissions]}
        companyName={organization.companyName}
      />
      <div className="admin-main lg:pl-64">
        <Topbar userName={session.user.name} unreadNotifications={unread} />
        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <Breadcrumbs />
          <div className="mt-4">{children}</div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}

function ShellFallback() {
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-[#1f2937] bg-[#101828] lg:block">
        <div className="space-y-3 p-6">
          <Skeleton className="h-9 w-9 bg-[#1f2937]" />
          <Skeleton className="h-4 w-32 bg-[#1f2937]" />
        </div>
      </div>
      <div className="lg:pl-64">
        <div className="flex h-16 items-center border-b border-slate-200 bg-white px-6">
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="p-6">
          <Skeleton className="h-8 w-64" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-28" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
