"use client";

import { DataTable, type DataTableColumn, type DataTableFilter } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { Eye } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type FinanceSection = "payroll" | "billing" | "payments";
type FinanceRow = Record<string, string | number | null>;

const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
const date = (value: string | null) => value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value)) : "—";

export function AdminFinanceTable({ kind, rows, total, page, pageSize, params, statuses, searchPlaceholder, emptyTitle, emptyDescription }: {
  kind: FinanceSection;
  rows: FinanceRow[];
  total: number;
  page: number;
  pageSize: number;
  params: Record<string, string>;
  statuses: string[];
  searchPlaceholder: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const [selected, setSelected] = useState<FinanceRow | null>(null);
  const filters: DataTableFilter[] = [{ key: "status", label: "All statuses", options: statuses.map(status => ({ value: status, label: status.replaceAll("_", " ") })) }];
  const columns: DataTableColumn<FinanceRow>[] = kind === "payroll" ? [
    { key: "employee", header: "Employee", sortable: false, render: row => <div><p className="font-medium text-slate-900">{row.employeeName}</p><p className="text-xs text-slate-500">{row.employeeCode}</p></div> },
    { key: "month", header: "Payroll month", sortValue: row => String(row.month), render: row => date(String(row.month)) },
    { key: "attendance", header: "Attendance", sortable: false, render: row => `${row.presentDays} / ${row.workingDays} days` },
    { key: "netPay", header: "Net pay", align: "right", sortValue: row => Number(row.netPay), render: row => money(Number(row.netPay)) },
    { key: "status", header: "Status", sortable: false, render: row => <StatusBadge status={String(row.status)} /> },
    { key: "paidAt", header: "Paid on", render: row => date(row.paidAt ? String(row.paidAt) : null) },
  ] : kind === "billing" ? [
    { key: "invoiceNumber", header: "Invoice", className: "min-w-[18rem]", sortValue: row => String(row.invoiceNumber), render: row => <div><p className="font-medium text-slate-900">{row.invoiceNumber}</p><p className="text-xs text-slate-500">{row.contractTitle || "Service invoice"}</p></div> },
    { key: "client", header: "Client", sortValue: row => String(row.client), render: row => row.client },
    { key: "period", header: "Billing period", sortable: false, render: row => <span className="whitespace-nowrap">{date(String(row.periodStart))} – {date(String(row.periodEnd))}</span> },
    { key: "dueDate", header: "Due date", render: row => date(String(row.dueDate)) },
    { key: "totalAmount", header: "Total", align: "right", sortValue: row => Number(row.totalAmount), render: row => money(Number(row.totalAmount)) },
    { key: "balance", header: "Balance", align: "right", sortValue: row => Number(row.balance), render: row => money(Number(row.balance)) },
    { key: "status", header: "Status", sortable: false, render: row => <StatusBadge status={String(row.status)} /> },
  ] : [
    { key: "receiptNumber", header: "Receipt", sortValue: row => String(row.receiptNumber), render: row => <div><p className="font-medium text-slate-900">{row.receiptNumber}</p><p className="text-xs text-slate-500">Invoice {row.invoiceNumber}</p></div> },
    { key: "client", header: "Client", sortValue: row => String(row.client) },
    { key: "paymentDate", header: "Payment date", render: row => date(String(row.paymentDate)) },
    { key: "method", header: "Method", sortable: false, render: row => String(row.method).replaceAll("_", " ") },
    { key: "reference", header: "Reference", render: row => row.reference || "—" },
    { key: "amount", header: "Amount", align: "right", sortValue: row => Number(row.amount), render: row => money(Number(row.amount)) },
    { key: "status", header: "Status", sortable: false, render: row => <StatusBadge status={String(row.status)} /> },
  ];

  columns.push({ key: "details", header: "Details", sortable: false, render: row => <Button type="button" size="icon-sm" variant="ghost" aria-label={`View ${kind} details`} title="View details" onClick={() => setSelected(row)}><Eye className="size-4" /></Button> });
  return <><DataTable columns={columns} rows={rows} total={total} page={page} pageSize={pageSize} params={params} searchPlaceholder={searchPlaceholder} filters={filters} emptyTitle={emptyTitle} emptyDescription={emptyDescription} rowKey={row => String(row.id)} />
    <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>{kind === "payroll" ? "Payroll details" : kind === "billing" ? "Invoice details" : "Payment details"}</DialogTitle><DialogDescription>Full record breakdown.</DialogDescription></DialogHeader>{selected && <div className="grid max-h-[65vh] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
      {kind === "payroll" && <><FinanceDetail label="Employee" value={`${selected.employeeName} (${selected.employeeCode})`} /><FinanceDetail label="Payroll month" value={date(String(selected.month))} /><FinanceDetail label="Period" value={`${date(String(selected.periodStart))} – ${date(String(selected.periodEnd))}`} /><FinanceDetail label="Status" value={String(selected.status)} /><FinanceDetail label="Working days" value={String(selected.workingDays)} /><FinanceDetail label="Present days" value={String(selected.presentDays)} /><FinanceDetail label="Absent days" value={String(selected.absentDays)} /><FinanceDetail label="Leave days" value={String(selected.leaveDays)} /><FinanceDetail label="Loss of pay days" value={String(selected.lopDays)} /><FinanceDetail label="Overtime hours" value={String(selected.overtimeHours)} /><FinanceDetail label="Basic amount" value={money(Number(selected.basicAmount))} /><FinanceDetail label="Allowance amount" value={money(Number(selected.allowanceAmount))} /><FinanceDetail label="Overtime amount" value={money(Number(selected.overtimeAmount))} /><FinanceDetail label="Bonus" value={money(Number(selected.bonusAmount))} /><FinanceDetail label="Deductions" value={money(Number(selected.deductionAmount))} /><FinanceDetail label="Advance deduction" value={money(Number(selected.advanceDeduction))} /><FinanceDetail label="Net pay" value={money(Number(selected.netPay))} /><FinanceDetail label="Paid on" value={selected.paidAt ? date(String(selected.paidAt)) : "Not paid"} /><FinanceDetail label="Payment reference" value={String(selected.paymentReference ?? "—")} /><div className="sm:col-span-2"><FinanceDetail label="Notes" value={String(selected.notes ?? "No notes provided.")} /></div></>}
      {kind === "billing" && <><FinanceDetail label="Invoice" value={String(selected.invoiceNumber)} /><FinanceDetail label="Client" value={String(selected.client)} /><FinanceDetail label="Contract" value={String(selected.contractTitle ?? "Service invoice")} /><FinanceDetail label="Status" value={String(selected.status)} /><FinanceDetail label="Billing period" value={`${date(String(selected.periodStart))} – ${date(String(selected.periodEnd))}`} /><FinanceDetail label="Issue date" value={date(String(selected.issueDate))} /><FinanceDetail label="Due date" value={date(String(selected.dueDate))} /><FinanceDetail label="Subtotal" value={money(Number(selected.subtotal))} /><FinanceDetail label="Tax rate" value={`${selected.taxPercent}%`} /><FinanceDetail label="Tax amount" value={money(Number(selected.taxAmount))} /><FinanceDetail label="Discount" value={money(Number(selected.discountAmount))} /><FinanceDetail label="Invoice total" value={money(Number(selected.totalAmount))} /><FinanceDetail label="Amount paid" value={money(Number(selected.paidAmount))} /><FinanceDetail label="Balance" value={money(Number(selected.balance))} /><div className="sm:col-span-2"><FinanceDetail label="Notes" value={String(selected.notes ?? "No notes provided.")} /></div></>}
      {kind === "payments" && <><FinanceDetail label="Receipt" value={String(selected.receiptNumber)} /><FinanceDetail label="Invoice" value={String(selected.invoiceNumber)} /><FinanceDetail label="Client" value={String(selected.client)} /><FinanceDetail label="Status" value={String(selected.status)} /><FinanceDetail label="Payment date" value={date(String(selected.paymentDate))} /><FinanceDetail label="Method" value={String(selected.method).replaceAll("_", " ")} /><FinanceDetail label="Amount" value={money(Number(selected.amount))} /><FinanceDetail label="Reference" value={String(selected.reference ?? "—")} /><div className="sm:col-span-2"><FinanceDetail label="Notes" value={String(selected.notes ?? "No notes provided.")} /></div></>}
    </div>}</DialogContent></Dialog>
  </>;
}

function FinanceDetail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value}</p></div>;
}
