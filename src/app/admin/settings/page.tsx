import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserPermissionSet, getUserRoles, hasPermission } from "@/lib/rbac";
import { loadOrgSettings } from "@/lib/settings";
import { AdminSettings } from "@/components/admin-settings";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <AdminSettingsContent />
    </Suspense>
  );
}

async function AdminSettingsContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const permissions = await getUserPermissionSet(session.user.id);
  if (!hasPermission(permissions, "settings.read")) notFound();

  const [roles, organization] = await Promise.all([
    getUserRoles(session.user.id),
    loadOrgSettings(),
  ]);

  const expiresAt = session.session?.expiresAt;

  return (
    <AdminSettings
      organization={organization}
      canUpdateOrganization={hasPermission(permissions, "settings.update")}
      user={{ name: session.user.name, email: session.user.email }}
      roles={roles}
      permissions={permissions.size}
      sessionExpiry={
        expiresAt
          ? new Date(expiresAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })
          : "—"
      }
    />
  );
}

function SettingsFallback() {
  return (
    <div className="space-y-6">
      <div><Skeleton className="h-8 w-40" /><Skeleton className="mt-2 h-4 w-72 max-w-full" /></div>
      <Skeleton className="h-10 w-80 max-w-full" />
      <div className="rounded-xl border border-slate-200 bg-white p-6"><Skeleton className="h-6 w-44" /><Skeleton className="mt-5 h-16 w-full" /><Skeleton className="mt-3 h-16 w-full" /></div>
    </div>
  );
}
