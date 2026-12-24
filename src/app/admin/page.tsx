import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  ClipboardCheck,
  Clock3,
  FileWarning,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
  WalletCards,
} from "lucide-react";
import { PageHeader, StatCard } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import {
  AttendanceChart,
  DeploymentChart,
  EmployeeStatusChart,
  RecruitmentChart,
  RevenueChart,
} from "@/components/charts/dashboard-charts";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/dates";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import {
  getAttendanceChart,
  getClientDeploymentChart,
  getDashboardStats,
  getEmployeeStatusChart,
  getExpiringContracts,
  getOperationalAlerts,
  getRecentActivity,
  getRecentApplications,
  getRecruitmentChart,
  getRevenueChart,
} from "@/server/dashboard";

async function DashboardContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "dashboard.read")) notFound();
  const [
    stats,
    recruitment,
    attendance,
    deployment,
    employeeStatus,
    revenue,
    expiringContracts,
    recentApplications,
    recentActivity,
    alerts,
  ] = await Promise.all([
    getDashboardStats(),
    getRecruitmentChart(),
    getAttendanceChart(),
    getClientDeploymentChart(),
    getEmployeeStatusChart(),
    getRevenueChart(),
    getExpiringContracts(),
    getRecentApplications(),
    getRecentActivity(),
    getOperationalAlerts(),
  ]);

  return (
    <>
      <PageHeader
        title="Operations Overview"
        description="Live workforce, client and financial status across every location."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/reports">View reports</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/employees/new">Add personnel</Link>
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total employees"
          value={stats.employees.total}
          hint={`${stats.employees.active} active · ${stats.employees.inactive} inactive`}
          icon={Users}
          href="/admin/employees"
        />
        <StatCard
          label="Guards on duty now"
          value={stats.employees.onDuty}
          hint={`${stats.employees.absentToday} absent today`}
          icon={ShieldCheck}
          tone="success"
          href="/admin/attendance"
        />
        <StatCard
          label="Pending applications"
          value={stats.applications.pending}
          hint={`${stats.applications.total} total received`}
          icon={BriefcaseBusiness}
          tone="info"
          href="/admin/recruitment"
        />
        <StatCard
          label="Unfilled duty positions"
          value={stats.clients.unfilledPositions}
          hint={`${stats.clients.assignedGuards} guards deployed`}
          icon={MapPin}
          tone={stats.clients.unfilledPositions > 0 ? "warning" : "default"}
          href="/admin/assignments"
        />
        <StatCard
          label="Active client locations"
          value={stats.clients.activeLocations}
          hint={`${stats.clients.total} clients onboarded`}
          icon={Building2}
        />
        <StatCard
          label="Pending leave requests"
          value={stats.operations.pendingLeaves}
          hint={`${stats.operations.pendingCorrections} attendance corrections`}
          icon={CalendarClock}
          tone={stats.operations.pendingLeaves > 0 ? "warning" : "default"}
          href="/admin/leaves"
        />
        <StatCard
          label="Monthly revenue"
          value={formatCurrency(stats.finance.monthlyRevenue)}
          hint="Invoiced this calendar month"
          icon={WalletCards}
          tone="success"
          href="/admin/billing"
        />
        <StatCard
          label="Outstanding payments"
          value={formatCurrency(stats.finance.outstandingPayments)}
          hint={`${stats.operations.openIncidents} open incidents`}
          icon={Clock3}
          tone={stats.finance.outstandingPayments > 0 ? "danger" : "default"}
          href="/admin/payments"
        />
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <RecruitmentChart data={recruitment} />
        <AttendanceChart data={attendance} />
        <DeploymentChart data={deployment} />
        <RevenueChart data={revenue} />
        <EmployeeStatusChart data={employeeStatus} />
        <Card>
          <CardHeader>
            <CardTitle>Operational alerts</CardTitle>
            <p className="text-xs text-slate-500">Items that need attention today</p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <AlertRow
              icon={UserCheck}
              tone={alerts.absentToday > 0 ? "warning" : "success"}
              title={`${alerts.absentToday} absent guard${alerts.absentToday === 1 ? "" : "s"} today`}
              description="Absence or half-day records captured for the current duty day."
              href="/admin/attendance"
            />
            <AlertRow
              icon={MapPin}
              tone={alerts.understaffedCount > 0 ? "warning" : "success"}
              title={`${alerts.understaffedCount} location${alerts.understaffedCount === 1 ? "" : "s"} understaffed`}
              description={
                alerts.understaffedLocations.length > 0
                  ? alerts.understaffedLocations
                      .map(
                        (location) =>
                          `${location.client} · ${location.name} (${location.deployed}/${location.required})`,
                      )
                      .join(" · ")
                  : "Every active location is fully staffed."
              }
              href="/admin/assignments"
            />
            <AlertRow
              icon={AlertTriangle}
              tone={alerts.overdueInvoices > 0 ? "danger" : "success"}
              title={`${alerts.overdueInvoices} overdue invoice${alerts.overdueInvoices === 1 ? "" : "s"}`}
              description="Invoices past their due date that still need collection."
              href="/admin/billing"
            />
            <AlertRow
              icon={ClipboardCheck}
              tone={alerts.pendingCorrections > 0 ? "warning" : "success"}
              title={`${alerts.pendingCorrections} attendance correction${alerts.pendingCorrections === 1 ? "" : "s"} awaiting approval`}
              description="Manual attendance changes that need an authorised approver."
              href="/admin/attendance"
            />
            <AlertRow
              icon={FileWarning}
              tone={alerts.expiringContracts > 0 ? "warning" : "success"}
              title={`${alerts.expiringContracts} contract${alerts.expiringContracts === 1 ? "" : "s"} expiring within 45 days`}
              description="Renew or renegotiate before the service term ends."
              href="/admin/contracts"
            />
          </CardContent>
        </Card>
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent applications</CardTitle>
              <p className="text-xs text-slate-500">Latest candidates submitted through the mobile app</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/recruitment">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-200">
              {recentApplications.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No applications received yet.
                </p>
              ) : (
                recentApplications.map((application) => (
                  <Link
                    key={application.id}
                    href={`/admin/recruitment/${application.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {application.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {application.applicationNumber} · {application.appliedDesignation} ·{" "}
                        {formatDate(application.submittedAt)}
                      </p>
                    </div>
                    <StatusBadge status={application.status} />
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <p className="text-xs text-slate-500">Audit trail of the latest actions</p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">No recorded activity yet.</p>
            ) : (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex gap-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--brand)]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-800">
                      {activity.summary ?? activity.action.replace(/_/g, " ").toLowerCase()}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {activity.actor?.name ?? "System"} · {formatDateTime(activity.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <section className="mt-6">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming contract expirations</CardTitle>
              <p className="text-xs text-slate-500">Contracts ending within the next 45 days</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/contracts">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-200">
              {expiringContracts.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No contracts are expiring soon.
                </p>
              ) : (
                expiringContracts.map((contract) => {
                  const daysLeft = Math.ceil(
                    (contract.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
                  );
                  return (
                    <div
                      key={contract.id}
                      className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{contract.title}</p>
                        <p className="truncate text-xs text-slate-500">
                          {contract.client.companyName}
                          {contract.location ? ` · ${contract.location.name}` : ""} · Ends{" "}
                          {formatDate(contract.endDate)}
                        </p>
                      </div>
                      <Badge variant={daysLeft <= 15 ? "danger" : "warning"}>
                        {daysLeft} day{daysLeft === 1 ? "" : "s"} left
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </section>
    </>
  );
}

function AlertRow({
  icon: Icon,
  tone,
  title,
  description,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "success" | "warning" | "danger";
  title: string;
  description: string;
  href: string;
}) {
  const tones = {
    success: "bg-emerald-50 text-emerald-600",
    warning: "bg-amber-50 text-amber-600",
    danger: "bg-red-50 text-red-600",
  };

  return (
    <Link
      href={href}
      className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-slate-300 hover:bg-slate-50"
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{description}</span>
      </span>
    </Link>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-28 rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
          <TableSkeleton rows={8} columns={4} />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
