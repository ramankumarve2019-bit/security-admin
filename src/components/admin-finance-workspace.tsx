import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { PageHeader, StatCard } from "@/components/page-header";
import { AdminFinanceTable } from "@/components/admin-finance-table";

type FinanceSection = "payroll" | "billing" | "payments";
type QueryParams = Record<string, string | string[] | undefined>;

const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
const one = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export async function AdminFinanceWorkspace({ section, searchParams }: { section: FinanceSection; searchParams: QueryParams }) {
  const params = Object.fromEntries(Object.entries(searchParams).flatMap(([key, value]) => {
    const first = one(value);
    return first === undefined ? [] : [[key, first]];
  }));
  const requestedPage = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 20;
  const search = params.search?.trim();
  const statuses = section === "payroll"
    ? ["DRAFT", "PROCESSED", "APPROVED", "PAID", "CANCELLED"]
    : section === "billing"
      ? ["DRAFT", "ISSUED", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"]
      : ["PENDING", "PARTIAL", "PAID", "FAILED", "REFUNDED"];
  const status = statuses.includes(params.status ?? "") ? params.status : undefined;

  if (section === "payroll") {
    const where = {
      ...(status ? { status: status as "DRAFT" | "PROCESSED" | "APPROVED" | "PAID" | "CANCELLED" } : {}),
      ...(search ? { employee: { is: { OR: [
        { fullName: { contains: search, mode: "insensitive" as const } },
        { employeeCode: { contains: search, mode: "insensitive" as const } },
      ] } } } : {}),
    };
    const [total, paidCount, aggregate] = await Promise.all([
      prisma.payroll.count({ where }),
      prisma.payroll.count({ where: { status: "PAID" } }),
      prisma.payroll.aggregate({ where, _sum: { netPay: true } }),
    ]);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
    const rows = await prisma.payroll.findMany({ where, orderBy: [{ month: "desc" }, { employee: { fullName: "asc" } }], skip: (page - 1) * pageSize, take: pageSize, include: { employee: { select: { fullName: true, employeeCode: true } } } });
    return <FinanceShell title="Payroll" description={`${total} payroll record${total === 1 ? "" : "s"} matching the current filters.`} stats={[{ label: "Matching records", value: total.toLocaleString() }, { label: "Paid records", value: paidCount.toLocaleString() }, { label: "Net pay total", value: money(Number(aggregate._sum.netPay ?? 0)) }]}>
      <AdminFinanceTable kind="payroll" rows={rows.map(row => ({ id: row.id, employeeName: row.employee.fullName, employeeCode: row.employee.employeeCode, month: row.month.toISOString(), periodStart: row.periodStart.toISOString(), periodEnd: row.periodEnd.toISOString(), workingDays: Number(row.workingDays), presentDays: Number(row.presentDays), absentDays: Number(row.absentDays), leaveDays: Number(row.leaveDays), lopDays: Number(row.lopDays), overtimeHours: Number(row.overtimeHours), basicAmount: Number(row.basicAmount), allowanceAmount: Number(row.allowanceAmount), overtimeAmount: Number(row.overtimeAmount), bonusAmount: Number(row.bonusAmount), deductionAmount: Number(row.deductionAmount), advanceDeduction: Number(row.advanceDeduction), netPay: Number(row.netPay), status: row.status, paidAt: row.paidAt?.toISOString() ?? null, paymentReference: row.paymentReference, notes: row.notes }))} total={total} page={page} pageSize={pageSize} params={params} statuses={statuses} searchPlaceholder="Search employee name or ID" emptyTitle="No payroll records found" emptyDescription="Payroll records will appear here once they are generated." />
    </FinanceShell>;
  }

  if (section === "billing") {
    const where = {
      deletedAt: null,
      ...(status ? { status: status as "DRAFT" | "ISSUED" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" | "CANCELLED" } : {}),
      ...(search ? { OR: [
        { invoiceNumber: { contains: search, mode: "insensitive" as const } },
        { client: { companyName: { contains: search, mode: "insensitive" as const } } },
      ] } : {}),
    };
    const [total, outstanding, aggregate] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.count({ where: { deletedAt: null, status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } } }),
      prisma.invoice.aggregate({ where, _sum: { totalAmount: true, paidAmount: true } }),
    ]);
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
    const rows = await prisma.invoice.findMany({ where, orderBy: [{ issueDate: "desc" }, { invoiceNumber: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { client: { select: { companyName: true } }, contract: { select: { title: true } } } });
    return <FinanceShell title="Client billing" description={`${total} invoice${total === 1 ? "" : "s"} matching the current filters.`} stats={[{ label: "Matching invoices", value: total.toLocaleString() }, { label: "Outstanding invoices", value: outstanding.toLocaleString() }, { label: "Invoice value", value: money(Number(aggregate._sum.totalAmount ?? 0)) }, { label: "Payments received", value: money(Number(aggregate._sum.paidAmount ?? 0)) }]}>
      <AdminFinanceTable kind="billing" rows={rows.map(row => ({ id: row.id, invoiceNumber: row.invoiceNumber, client: row.client.companyName, contractTitle: row.contract?.title ?? null, periodStart: row.periodStart.toISOString(), periodEnd: row.periodEnd.toISOString(), issueDate: row.issueDate.toISOString(), dueDate: row.dueDate.toISOString(), subtotal: Number(row.subtotal), taxPercent: Number(row.taxPercent), taxAmount: Number(row.taxAmount), discountAmount: Number(row.discountAmount), totalAmount: Number(row.totalAmount), paidAmount: Number(row.paidAmount), balance: Number(row.totalAmount) - Number(row.paidAmount), status: row.status, notes: row.notes }))} total={total} page={page} pageSize={pageSize} params={params} statuses={statuses} searchPlaceholder="Search invoice number or client" emptyTitle="No invoices found" emptyDescription="Invoices will appear here when created." />
    </FinanceShell>;
  }

  const where = {
    ...(status ? { status: status as "PENDING" | "PARTIAL" | "PAID" | "FAILED" | "REFUNDED" } : {}),
    ...(search ? { OR: [
      { receiptNumber: { contains: search, mode: "insensitive" as const } },
      { reference: { contains: search, mode: "insensitive" as const } },
      { client: { companyName: { contains: search, mode: "insensitive" as const } } },
      { invoice: { invoiceNumber: { contains: search, mode: "insensitive" as const } } },
    ] } : {}),
  };
  const [total, pending, aggregate] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "PARTIAL"] } } }),
    prisma.payment.aggregate({ where, _sum: { amount: true } }),
  ]);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const rows = await prisma.payment.findMany({ where, orderBy: [{ paymentDate: "desc" }, { receiptNumber: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { client: { select: { companyName: true } }, invoice: { select: { invoiceNumber: true } } } });
  return <FinanceShell title="Payments & invoices" description={`${total} payment${total === 1 ? "" : "s"} matching the current filters.`} stats={[{ label: "Matching payments", value: total.toLocaleString() }, { label: "Pending payments", value: pending.toLocaleString() }, { label: "Payment value", value: money(Number(aggregate._sum.amount ?? 0)) }]}>
    <AdminFinanceTable kind="payments" rows={rows.map(row => ({ id: row.id, receiptNumber: row.receiptNumber, invoiceNumber: row.invoice.invoiceNumber, client: row.client.companyName, paymentDate: row.paymentDate.toISOString(), method: row.method, reference: row.reference, amount: Number(row.amount), status: row.status, notes: row.notes }))} total={total} page={page} pageSize={pageSize} params={params} statuses={statuses} searchPlaceholder="Search receipt, invoice, or client" emptyTitle="No payments found" emptyDescription="Payments will appear here when recorded." />
  </FinanceShell>;
}

function FinanceShell({ title, description, stats, children }: { title: string; description: string; stats: { label: string; value: string }[]; children: ReactNode }) {
  return <div className="space-y-6 p-6"><PageHeader title={title} description={description} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(stat => <StatCard key={stat.label} label={stat.label} value={stat.value} />)}</div>{children}</div>;
}
