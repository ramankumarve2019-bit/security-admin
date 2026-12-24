import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { AdminRecruitment } from "@/components/admin-recruitment";
import { AdminClientWorkspace } from "@/components/admin-client-workspace";
import { AdminWorkforce } from "@/components/admin-workforce";
import { AdminEngagementWorkspace } from "@/components/admin-engagement-workspace";
import { AdminAccessWorkspace } from "@/components/admin-access-workspace";
import { AdminFinanceWorkspace } from "@/components/admin-finance-workspace";
import { AdminReportsWorkspace, type ReportOption } from "@/components/admin-reports-workspace";

const sections: Record<string, { title: string; description: string }> = {
  recruitment: {
    title: "Recruitment",
    description: "Applications, interviews, and recruitment progress.",
  },
  clients: {
    title: "Clients",
    description: "Client profiles, locations, and service contracts.",
  },
  assignments: {
    title: "Assignments",
    description: "Security personnel deployment and assignment history.",
  },
  attendance: {
    title: "Attendance",
    description: "Daily attendance and correction requests.",
  },
  rosters: {
    title: "Duty Roster",
    description: "Shift coverage and guard duty schedules.",
  },
  payroll: {
    title: "Payroll",
    description: "Salary structures and monthly payroll processing.",
  },
  reports: {
    title: "Reports",
    description: "Workforce, attendance, and operational reports.",
  },
  documents: {
    title: "Documents",
    description: "Workforce and company document records.",
  },
  locations: { title: "Client locations", description: "Deployment sites and staffing requirements." },
  contracts: { title: "Contracts", description: "Client service agreements and renewal dates." },
  shifts: { title: "Shift management", description: "Configured duty shifts and coverage." },
  leaves: { title: "Leave management", description: "Employee leave requests and approvals." },
  billing: { title: "Client billing", description: "Invoices and billing status across clients." },
  payments: { title: "Invoices & payments", description: "Payment collection and outstanding balances." },
  incidents: { title: "Incidents & complaints", description: "Operational reports requiring follow up." },
  announcements: { title: "Messages & announcements", description: "Workforce communications and notices." },
  messages: { title: "Messages", description: "Workforce and site communications." },
  notifications: { title: "Notifications", description: "Your recent system notifications." },
  users: { title: "Back-office users", description: "Admin accounts that sign in to the back office and receive access through assigned roles." },
  roles: { title: "Roles", description: "Role groups that bundle permissions for back-office users." },
  permissions: { title: "Permissions", description: "Individual actions that control access to each admin area." },
};

const permissions: Record<string, string> = {
  recruitment: "applications.read", clients: "clients.read", locations: "locations.read",
  contracts: "contracts.read", assignments: "assignments.read", attendance: "attendance.read",
  rosters: "rosters.read", shifts: "shifts.read", leaves: "leaves.read", payroll: "payroll.read",
  billing: "invoices.read", payments: "payments.read", incidents: "incidents.read",
  announcements: "announcements.read", messages: "messages.read", notifications: "notifications.read",
  reports: "reports.read", users: "users.read", roles: "roles.read", permissions: "permissions.read", documents: "files.read",
};

async function countFor(section: string) {
  switch (section) {
    case "recruitment": return prisma.application.count({ where: { deletedAt: null } });
    case "clients": return prisma.client.count({ where: { deletedAt: null } });
    case "locations": return prisma.clientLocation.count({ where: { deletedAt: null } });
    case "contracts": return prisma.contract.count({ where: { deletedAt: null } });
    case "assignments": return prisma.assignment.count({ where: { deletedAt: null } });
    case "attendance": return prisma.attendance.count();
    case "rosters": return prisma.dutyRoster.count();
    case "shifts": return prisma.shift.count({ where: { deletedAt: null } });
    case "leaves": return prisma.leaveRequest.count();
    case "payroll": return prisma.payroll.count();
    case "billing": return prisma.invoice.count({ where: { deletedAt: null } });
    case "payments": return prisma.payment.count();
    case "incidents": return prisma.incident.count();
    case "announcements": return prisma.announcement.count();
    case "messages": return prisma.message.count();
    case "notifications": return prisma.notification.count();
    case "users": return prisma.user.count({ where: { deletedAt: null } });
    case "roles": return prisma.role.count({ where: { deletedAt: null } });
    case "permissions": return prisma.permission.count({ where: { status: "ACTIVE" } });
    case "documents": return prisma.fileUpload.count({ where: { deletedAt: null } });
    case "reports": return prisma.auditLog.count();
    default: return 0;
  }
}

async function AdminSectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { section } = await params;
  const page = sections[section];
  if (!page) notFound();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  const permissionSet = await getUserPermissionSet(session.user.id);
  if (!hasPermission(permissionSet, permissions[section] ?? "employees.read")) notFound();
  if (section === "reports") {
    const catalog: (ReportOption & { permission: string })[] = [
      { type: "employees", title: "Employee directory", description: "Personnel IDs, roles, contact information, status, and joining dates.", permission: "employees.read", supportsDates: true, supportsClient: false, supportsLocation: false },
      { type: "recruitment", title: "Recruitment", description: "Applicant contact details, applied roles, source, status, and submission dates.", permission: "applications.read", supportsDates: true, supportsClient: false, supportsLocation: false },
      { type: "clients", title: "Clients", description: "Client companies, categories, contacts, and account status.", permission: "clients.read", supportsDates: false, supportsClient: false, supportsLocation: false },
      { type: "deployment", title: "Deployment assignments", description: "Personnel deployment by client, location, designation, shift, and period.", permission: "assignments.read", supportsDates: true, supportsClient: true, supportsLocation: true },
      { type: "attendance", title: "Attendance", description: "Attendance status, check-in/out times, worked minutes, and overtime.", permission: "attendance.read", supportsDates: true, supportsClient: true, supportsLocation: true },
      { type: "leaves", title: "Leave requests", description: "Leave type, dates, duration, emergency flag, status, and reason.", permission: "leaves.read", supportsDates: true, supportsClient: false, supportsLocation: false },
      { type: "payroll", title: "Payroll", description: "Payroll periods, earnings, deductions, net pay, and processing status.", permission: "payroll.read", supportsDates: true, supportsClient: false, supportsLocation: false },
      { type: "billing", title: "Client billing", description: "Invoices, issue and due dates, tax, paid amount, and status.", permission: "invoices.read", supportsDates: true, supportsClient: true, supportsLocation: false },
      { type: "payments", title: "Payments", description: "Receipts, client and invoice, payment date, amount, method, and status.", permission: "payments.read", supportsDates: true, supportsClient: true, supportsLocation: false },
      { type: "incidents", title: "Incidents", description: "Incident references, client and location, severity, status, and occurrence date.", permission: "incidents.read", supportsDates: true, supportsClient: true, supportsLocation: true },
    ];
    const canExport = hasPermission(permissionSet, "reports.export");
    const reports = canExport ? catalog.filter(report => hasPermission(permissionSet, report.permission)).map(report => ({ type: report.type, title: report.title, description: report.description, supportsDates: report.supportsDates, supportsClient: report.supportsClient, supportsLocation: report.supportsLocation })) : [];
    const canFilterByClient = reports.some(report => report.supportsClient) && hasPermission(permissionSet, "clients.read");
    const canFilterByLocation = reports.some(report => report.supportsLocation) && hasPermission(permissionSet, "locations.read");
    const [clients, locations] = await Promise.all([
      canFilterByClient ? prisma.client.findMany({ where: { deletedAt: null }, orderBy: { companyName: "asc" }, select: { id: true, companyName: true } }) : [],
      canFilterByLocation ? prisma.clientLocation.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, clientId: true } }) : [],
    ]);
    return <AdminReportsWorkspace reports={reports} clients={clients} locations={locations} />;
  }
  if (section === "payroll" || section === "billing" || section === "payments") {
    return <AdminFinanceWorkspace section={section} searchParams={await searchParams} />;
  }
  const total = await countFor(section);

  if (section === "recruitment") {
    return <AdminRecruitment />;
  }

  if (["clients", "locations", "contracts"].includes(section)) {
    const available = {
      clients: hasPermission(permissionSet, "clients.read"),
      locations: hasPermission(permissionSet, "locations.read"),
      contracts: hasPermission(permissionSet, "contracts.read"),
    };
    const [clients, locations, contracts] = await Promise.all([
      available.clients ? prisma.client.findMany({ where: { deletedAt: null }, orderBy: { companyName: "asc" }, include: { _count: { select: { locations: { where: { deletedAt: null } }, contracts: { where: { deletedAt: null } }, assignments: { where: { deletedAt: null } } } } } }) : [],
      available.locations ? prisma.clientLocation.findMany({ where: { deletedAt: null }, orderBy: [{ client: { companyName: "asc" } }, { name: "asc" }], include: { client: { select: { id: true, companyName: true } }, _count: { select: { assignments: { where: { status: "ACTIVE", deletedAt: null } } } } } }) : [],
      available.contracts ? prisma.contract.findMany({ where: { deletedAt: null }, orderBy: { endDate: "asc" }, include: { client: { select: { id: true, companyName: true } }, location: { select: { name: true } } } }) : [],
    ]);
    return <AdminClientWorkspace section={section} clients={clients} locations={locations} contracts={contracts} available={available} canCreateClient={hasPermission(permissionSet, "clients.create")} canUpdateClient={hasPermission(permissionSet, "clients.update")} canCreateLocation={hasPermission(permissionSet, "locations.create")} canUpdateLocation={hasPermission(permissionSet, "locations.update")} canDeleteLocation={hasPermission(permissionSet, "locations.delete")} canCreateContract={hasPermission(permissionSet, "contracts.create")} canUpdateContract={hasPermission(permissionSet, "contracts.update")} canDeleteContract={hasPermission(permissionSet, "contracts.delete")} />;
  }

  if (["assignments", "shifts", "rosters", "attendance", "leaves"].includes(section)) {
    return <AdminWorkforce
      section={section}
      title={page.title}
      description={page.description}
      canCreate={hasPermission(permissionSet, `${section}.create`)}
      canUpdate={hasPermission(permissionSet, `${section}.update`)}
      canApprove={hasPermission(permissionSet, section === "leaves" ? "leaves.approve" : "attendance-corrections.approve")}
    />;
  }

  if (["incidents", "announcements", "messages", "notifications"].includes(section)) {
    if (section === "incidents") {
      const [incidents, complaints] = await Promise.all([
        prisma.incident.findMany({ where: { deletedAt: null }, orderBy: { occurredAt: "desc" }, take: 100, include: { client: { select: { companyName: true } }, location: { select: { name: true } } } }),
        prisma.complaint.findMany({ orderBy: { receivedAt: "desc" }, take: 100, include: { client: { select: { companyName: true } } } }),
      ]);
      return <AdminEngagementWorkspace section={section} records={incidents} complaints={complaints} canCreate={{ incidents: hasPermission(permissionSet, "incidents.create"), complaints: hasPermission(permissionSet, "complaints.create") }} />;
    }
    if (section === "announcements") {
      const records = await prisma.announcement.findMany({ where: { deletedAt: null }, orderBy: { publishedAt: "desc" }, take: 100 });
      return <AdminEngagementWorkspace section={section} records={records} canCreate={{ announcements: hasPermission(permissionSet, "announcements.create") }} />;
    }
    if (section === "messages") {
      const records = await prisma.message.findMany({ orderBy: { sentAt: "desc" }, take: 100, include: { sender: { select: { name: true } }, recipient: { select: { name: true } }, recipientEmployee: { select: { fullName: true } }, client: { select: { companyName: true } }, location: { select: { name: true } } } });
      return <AdminEngagementWorkspace section={section} records={records} canCreate={{ messages: hasPermission(permissionSet, "messages.create") }} />;
    }
    const records = await prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { name: true } }, employee: { select: { fullName: true } } } });
    return <AdminEngagementWorkspace section={section} records={records} canCreate={{ notifications: hasPermission(permissionSet, "notifications.create") }} />;
  }

  if (section === "users") {
    const records = await prisma.user.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { userRoles: { include: { role: { select: { id: true, name: true, status: true } } } } } });
    const roles = await prisma.role.findMany({ where: { status: "ACTIVE", deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } });
    return <AdminAccessWorkspace kind="users" records={records} roles={roles} canCreate={hasPermission(permissionSet, "users.create")} />;
  }
  if (section === "roles") {
    const [records, permissionOptions] = await Promise.all([
      prisma.role.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, include: { _count: { select: { userRoles: true } }, permissions: { include: { permission: { select: { id: true, key: true, module: true, action: true, status: true } } } } } }),
      prisma.permission.findMany({ where: { status: "ACTIVE" }, orderBy: [{ module: "asc" }, { action: "asc" }], select: { id: true, key: true, module: true, action: true, description: true } }),
    ]);
    return <AdminAccessWorkspace kind="roles" records={records} permissionOptions={permissionOptions} canCreate={hasPermission(permissionSet, "roles.create")} canUpdate={hasPermission(permissionSet, "roles.update")} canDelete={hasPermission(permissionSet, "roles.delete")} />;
  }
  if (section === "permissions") {
    const records = await prisma.permission.findMany({ orderBy: [{ module: "asc" }, { action: "asc" }], include: { _count: { select: { roles: true } } } });
    return <AdminAccessWorkspace kind="permissions" records={records} canCreate={hasPermission(permissionSet, "permissions.create")} canUpdate={hasPermission(permissionSet, "permissions.update")} canDelete={hasPermission(permissionSet, "permissions.delete")} />;
  }

  return (
    <div className="p-6">
      <Link href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mt-4 text-2xl font-semibold text-slate-950">{page.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{page.description}</p>
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-800">{total.toLocaleString()} records in this area</p>
          <p className="mt-1 text-sm text-slate-500">This count is loaded from the live database. Use the API to access and update records with your assigned permissions.</p>
        </div>
      </section>
    </div>
  );
}

function AdminSectionFallback() {
  return (
    <div className="p-6">
      <Skeleton className="mb-5 h-5 w-24" />
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Skeleton className="size-11 rounded-xl" />
        <Skeleton className="mt-4 h-8 w-48" />
        <Skeleton className="mt-2 h-4 max-w-2xl" />
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="mt-2 h-4 w-80 max-w-full" />
        </div>
      </section>
    </div>
  );
}

export default function AdminSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminSectionFallback />}>
      <AdminSectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
