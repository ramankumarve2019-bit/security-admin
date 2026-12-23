import { prisma } from "@/lib/prisma";
import { monthKey, recentMonthKeys, startOfDay, toDateKey } from "@/lib/dates";
import { requestNow } from "@/server/request-time";

export type DashboardStats = {
  employees: {
    total: number;
    active: number;
    inactive: number;
    onDuty: number;
    absentToday: number;
  };
  applications: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  clients: {
    total: number;
    activeLocations: number;
    assignedGuards: number;
    unfilledPositions: number;
  };
  operations: {
    pendingLeaves: number;
    pendingCorrections: number;
    openIncidents: number;
  };
  finance: {
    monthlyRevenue: number;
    outstandingPayments: number;
    unpaidInvoices: number;
  };
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const today = startOfDay(await requestNow());
  const monthStart = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
  );

  const [
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    onDuty,
    absentToday,
    totalApplications,
    pendingApplications,
    approvedApplications,
    rejectedApplications,
    totalClients,
    activeLocations,
    assignedGuards,
    requiredGuards,
    pendingLeaves,
    pendingCorrections,
    openIncidents,
    monthlyRevenue,
    unpaidInvoices,
  ] = await Promise.all([
    prisma.employee.count({ where: { deletedAt: null } }),
    prisma.employee.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.employee.count({
      where: { deletedAt: null, status: { not: "ACTIVE" } },
    }),
    prisma.attendance.count({
      where: { date: today, checkIn: { not: null }, checkOut: null },
    }),
    prisma.attendance.count({
      where: { date: today, status: { in: ["ABSENT", "HALF_DAY"] } },
    }),
    prisma.application.count({ where: { deletedAt: null } }),
    prisma.application.count({
      where: {
        deletedAt: null,
        status: {
          in: [
            "SUBMITTED",
            "UNDER_REVIEW",
            "DOCUMENTS_REQUIRED",
            "SHORTLISTED",
            "INTERVIEW_SCHEDULED",
          ],
        },
      },
    }),
    prisma.application.count({
      where: { deletedAt: null, status: { in: ["APPROVED", "JOINED"] } },
    }),
    prisma.application.count({ where: { deletedAt: null, status: "REJECTED" } }),
    prisma.client.count({ where: { deletedAt: null } }),
    prisma.clientLocation.count({
      where: { deletedAt: null, status: "ACTIVE" },
    }),
    prisma.assignment.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.clientLocation.aggregate({
      where: { deletedAt: null, status: "ACTIVE" },
      _sum: { requiredGuards: true },
    }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.attendanceCorrection.count({
      where: { status: { in: ["REQUESTED", "PENDING_APPROVAL"] } },
    }),
    prisma.incident.count({
      where: { status: { in: ["OPEN", "UNDER_INVESTIGATION", "ESCALATED"] } },
    }),
    prisma.invoice.aggregate({
      where: { issueDate: { gte: monthStart }, deletedAt: null },
      _sum: { totalAmount: true },
    }),
    prisma.invoice.aggregate({
      where: { deletedAt: null, status: { in: ["ISSUED", "SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      _sum: { totalAmount: true, paidAmount: true },
    }),
  ]);

  const invoicedTotal = Number(unpaidInvoices._sum.totalAmount ?? 0);
  const collectedTotal = Number(unpaidInvoices._sum.paidAmount ?? 0);

  return {
    employees: {
      total: totalEmployees,
      active: activeEmployees,
      inactive: inactiveEmployees,
      onDuty,
      absentToday,
    },
    applications: {
      total: totalApplications,
      pending: pendingApplications,
      approved: approvedApplications,
      rejected: rejectedApplications,
    },
    clients: {
      total: totalClients,
      activeLocations,
      assignedGuards,
      unfilledPositions: Math.max(
        0,
        (requiredGuards._sum.requiredGuards ?? 0) - assignedGuards,
      ),
    },
    operations: {
      pendingLeaves,
      pendingCorrections,
      openIncidents,
    },
    finance: {
      monthlyRevenue: Number(monthlyRevenue._sum.totalAmount ?? 0),
      outstandingPayments: Math.max(0, invoicedTotal - collectedTotal),
      unpaidInvoices: Math.max(0, invoicedTotal - collectedTotal),
    },
  };
}

export type ChartPoint = { label: string; value: number };

export async function getRecruitmentChart(): Promise<ChartPoint[]> {
  const months = recentMonthKeys(6, await requestNow());
  const from = new Date(`${months[0]}-01T00:00:00.000Z`);
  const applications = await prisma.application.findMany({
    where: { submittedAt: { gte: from } },
    select: { submittedAt: true },
  });

  const counts = new Map(months.map((month) => [month, 0]));
  for (const application of applications) {
    const key = monthKey(application.submittedAt);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return months.map((month) => ({
    label: new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
      new Date(`${month}-01T00:00:00.000Z`),
    ),
    value: counts.get(month) ?? 0,
  }));
}

export async function getAttendanceChart(): Promise<
  { label: string; present: number; absent: number; late: number }[]
> {
  const days = 14;
  const now = await requestNow();
  const rows = await prisma.attendance.findMany({
    where: {
      date: {
        gte: new Date(now.getTime() - days * 24 * 60 * 60 * 1000),
      },
    },
    select: { date: true, status: true },
  });

  const buckets = new Map<
    string,
    { present: number; absent: number; late: number }
  >();

  for (const row of rows) {
    const key = toDateKey(row.date);
    const bucket = buckets.get(key) ?? { present: 0, absent: 0, late: 0 };
    if (row.status === "PRESENT") bucket.present += 1;
    else if (row.status === "ABSENT") bucket.absent += 1;
    else if (row.status === "LATE") bucket.late += 1;
    buckets.set(key, bucket);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, bucket]) => ({
      label: new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        timeZone: "UTC",
      }).format(new Date(`${key}T00:00:00.000Z`)),
      ...bucket,
    }));
}

export async function getClientDeploymentChart(): Promise<
  { label: string; value: number }[]
> {
  const grouped = await prisma.assignment.groupBy({
    by: ["clientId"],
    where: { status: "ACTIVE", deletedAt: null },
    _count: { _all: true },
  });

  const clients = await prisma.client.findMany({
    where: { id: { in: grouped.map((row) => row.clientId) } },
    select: { id: true, companyName: true },
  });

  const names = new Map(clients.map((client) => [client.id, client.companyName]));

  return grouped
    .map((row) => ({
      label: names.get(row.clientId) ?? "Unknown client",
      value: row._count._all,
    }))
    .sort((a, b) => b.value - a.value);
}

export async function getEmployeeStatusChart(): Promise<ChartPoint[]> {
  const grouped = await prisma.employee.groupBy({
    by: ["status"],
    where: { deletedAt: null },
    _count: { _all: true },
  });

  const labels: Record<string, string> = {
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    SUSPENDED: "Suspended",
    RESIGNED: "Resigned",
    TERMINATED: "Terminated",
    RETIRED: "Retired",
  };

  return grouped.map((row) => ({
    label: labels[row.status] ?? row.status,
    value: row._count._all,
  }));
}

export async function getRevenueChart(): Promise<
  { label: string; invoiced: number; collected: number }[]
> {
  const months = recentMonthKeys(6, await requestNow());
  const from = new Date(`${months[0]}-01T00:00:00.000Z`);

  const [invoices, payments] = await Promise.all([
    prisma.invoice.findMany({
      where: { issueDate: { gte: from }, deletedAt: null },
      select: { issueDate: true, totalAmount: true, paidAmount: true },
    }),
    prisma.payment.findMany({
      where: { paymentDate: { gte: from } },
      select: { paymentDate: true, amount: true },
    }),
  ]);

  const invoiced = new Map(months.map((month) => [month, 0]));
  const collected = new Map(months.map((month) => [month, 0]));

  for (const invoice of invoices) {
    const key = monthKey(invoice.issueDate);
    if (invoiced.has(key)) {
      invoiced.set(key, (invoiced.get(key) ?? 0) + Number(invoice.totalAmount));
    }
  }
  for (const payment of payments) {
    const key = monthKey(payment.paymentDate);
    if (collected.has(key)) {
      collected.set(key, (collected.get(key) ?? 0) + Number(payment.amount));
    }
  }
  return months.map((month) => ({
    label: new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
      new Date(`${month}-01T00:00:00.000Z`),
    ),
    invoiced: Math.round(invoiced.get(month) ?? 0),
    collected: Math.round(collected.get(month) ?? 0),
  }));
}

export async function getExpiringContracts(days = 45) {
  const now = startOfDay(await requestNow());
  const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  return prisma.contract.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      endDate: { gte: now, lte: until },
    },
    orderBy: { endDate: "asc" },
    take: 8,
    include: {
      client: { select: { companyName: true } },
      location: { select: { name: true } },
    },
  });
}

export async function getRecentApplications(take = 6) {
  return prisma.application.findMany({
    where: { deletedAt: null },
    orderBy: { submittedAt: "desc" },
    take,
    select: {
      id: true,
      applicationNumber: true,
      fullName: true,
      appliedDesignation: true,
      status: true,
      submittedAt: true,
      source: true,
    },
  });
}

export async function getRecentActivity(take = 8) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take,
    include: { actor: { select: { name: true, email: true } } },
  });
}

export async function getOperationalAlerts() {
  const now = await requestNow();
  const today = startOfDay(now);

  const [absentToday, unfilledLocations, overdueInvoices, expiringContracts, pendingCorrections] =
    await Promise.all([
      prisma.attendance.count({
        where: { date: today, status: { in: ["ABSENT", "HALF_DAY"] } },
      }),
      prisma.clientLocation.findMany({
        where: { deletedAt: null, status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          requiredGuards: true,
          client: { select: { companyName: true } },
          _count: { select: { assignments: { where: { status: "ACTIVE" } } } },
        },
      }),
      prisma.invoice.count({
        where: { status: { in: ["OVERDUE"] }, deletedAt: null },
      }),
      prisma.contract.count({
        where: {
          status: "ACTIVE",
          deletedAt: null,
          endDate: {
            gte: today,
            lte: new Date(today.getTime() + 45 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      prisma.attendanceCorrection.count({
        where: { status: { in: ["REQUESTED", "PENDING_APPROVAL"] } },
      }),
    ]);

  const understaffed = unfilledLocations.filter(
    (location) => location.requiredGuards > location._count.assignments,
  );

  return {
    absentToday,
    understaffedLocations: understaffed.slice(0, 5).map((location) => ({
      id: location.id,
      name: location.name,
      client: location.client.companyName,
      required: location.requiredGuards,
      deployed: location._count.assignments,
    })),
    understaffedCount: understaffed.length,
    overdueInvoices,
    expiringContracts,
    pendingCorrections,
    generatedAt: now.toISOString(),
  };
}
