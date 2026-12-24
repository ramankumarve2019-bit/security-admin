import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { hasPermission } from "@/lib/rbac";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";
import { getEmployeeClientNames } from "@/lib/employee-client-link";

const querySchema = z.object({ type: z.enum(["employees", "recruitment", "clients", "deployment", "attendance", "leaves", "payroll", "billing", "payments", "incidents"]), from: z.string().date().optional(), to: z.string().date().optional(), clientId: z.string().uuid().optional(), locationId: z.string().uuid().optional() });
function csvCell(value: unknown) {
  let text = value == null ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+@\-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export const GET = apiRoute({ permission: "reports.export", query: querySchema }, async ({ queryParams, permissions }) => {
  const q = queryParams as z.infer<typeof querySchema>;
  const needed: Record<typeof q.type, string> = { employees: "employees.read", recruitment: "applications.read", clients: "clients.read", deployment: "assignments.read", attendance: "attendance.read", leaves: "leaves.read", payroll: "payroll.read", billing: "invoices.read", payments: "payments.read", incidents: "incidents.read" };
  if (!hasPermission(permissions, needed[q.type])) throw ApiError.forbidden("You do not have permission to export this report");
  if (q.from && q.to && q.to < q.from) throw ApiError.badRequest("The end date must be on or after the start date");
  const from = q.from ? parseDate(q.from) : undefined;
  const to = q.to ? parseDate(q.to) : undefined;
  const window = from || to ? { gte: from, lte: to } : undefined;
  let headers: string[];
  let rows: unknown[][];
  switch (q.type) {
    case "employees": {
      headers = ["Employee ID", "Name", "Designation", "Client company", "Mobile", "Email", "Status", "Joining date"];
      const data = await prisma.employee.findMany({ where: { deletedAt: null, ...(window ? { joiningDate: window } : {}) }, take: 10000, orderBy: { joiningDate: "desc" } });
      const clientNames = await getEmployeeClientNames(data.map(employee => employee.id));
      rows = data.map((x) => [x.employeeCode, x.fullName, x.designation, clientNames.get(x.id), x.mobileNumber, x.email, x.status, x.joiningDate]); break;
    }
    case "recruitment": {
      headers = ["Application number", "Name", "Designation", "Mobile", "Source", "Status", "Submitted"];
      const data = await prisma.application.findMany({ where: { deletedAt: null, ...(window ? { submittedAt: window } : {}) }, take: 10000, orderBy: { submittedAt: "desc" } });
      rows = data.map((x) => [x.applicationNumber, x.fullName, x.appliedDesignation, x.mobileNumber, x.source, x.status, x.submittedAt]); break;
    }
    case "clients": {
      headers = ["Code", "Company", "Category", "Contact", "Phone", "Email", "Status"];
      const data = await prisma.client.findMany({ where: { deletedAt: null }, take: 10000, orderBy: { companyName: "asc" } });
      rows = data.map((x) => [x.code, x.companyName, x.businessCategory, x.contactPersonName, x.contactNumber, x.email, x.status]); break;
    }
    case "deployment": {
      headers = ["Employee ID", "Employee", "Client", "Location", "Designation", "Shift", "Status", "Start", "End"];
      const data = await prisma.assignment.findMany({ where: { deletedAt: null, ...(q.clientId ? { clientId: q.clientId } : {}), ...(q.locationId ? { locationId: q.locationId } : {}), ...(from || to ? { startDate: window } : {}) }, take: 10000, include: { employee: true, client: true, location: true, shift: true }, orderBy: { startDate: "desc" } });
      rows = data.map((x) => [x.employee.employeeCode, x.employee.fullName, x.client.companyName, x.location.name, x.designation, x.shift?.name, x.status, x.startDate, x.endDate]); break;
    }
    case "attendance": {
      headers = ["Date", "Employee ID", "Employee", "Client", "Location", "Shift", "Status", "Check in", "Check out", "Worked minutes", "Overtime minutes"];
      const data = await prisma.attendance.findMany({ where: { ...(window ? { date: window } : {}), ...(q.locationId ? { locationId: q.locationId } : {}), ...(q.clientId ? { location: { clientId: q.clientId } } : {}) }, take: 10000, include: { employee: true, location: { include: { client: true } }, shift: true }, orderBy: { date: "desc" } });
      rows = data.map((x) => [x.date, x.employee.employeeCode, x.employee.fullName, x.location?.client.companyName, x.location?.name, x.shift?.name, x.status, x.checkIn, x.checkOut, x.workedMinutes, x.overtimeMinutes]); break;
    }
    case "leaves": {
      headers = ["Employee ID", "Employee", "Leave type", "From", "To", "Days", "Emergency", "Status", "Reason"];
      const data = await prisma.leaveRequest.findMany({ where: { ...(window ? { fromDate: window } : {}) }, take: 10000, include: { employee: true, leaveType: true }, orderBy: { fromDate: "desc" } });
      rows = data.map((x) => [x.employee.employeeCode, x.employee.fullName, x.leaveType.name, x.fromDate, x.toDate, x.days, x.isEmergency, x.status, x.reason]); break;
    }
    case "payroll": {
      headers = ["Employee ID", "Employee", "Month", "Period start", "Period end", "Basic", "Allowance", "Overtime", "Bonus", "Deductions", "Net pay", "Status"];
      const data = await prisma.payroll.findMany({ where: { ...(window ? { month: window } : {}) }, take: 10000, include: { employee: true }, orderBy: { month: "desc" } });
      rows = data.map((x) => [x.employee.employeeCode, x.employee.fullName, x.month, x.periodStart, x.periodEnd, x.basicAmount, x.allowanceAmount, x.overtimeAmount, x.bonusAmount, x.deductionAmount, x.netPay, x.status]); break;
    }
    case "billing": {
      headers = ["Invoice number", "Client", "Issue date", "Due date", "Subtotal", "Tax", "Total", "Paid", "Status"];
      const data = await prisma.invoice.findMany({ where: { deletedAt: null, ...(q.clientId ? { clientId: q.clientId } : {}), ...(window ? { issueDate: window } : {}) }, take: 10000, include: { client: true }, orderBy: { issueDate: "desc" } });
      rows = data.map((x) => [x.invoiceNumber, x.client.companyName, x.issueDate, x.dueDate, x.subtotal, x.taxAmount, x.totalAmount, x.paidAmount, x.status]); break;
    }
    case "payments": {
      headers = ["Reference", "Client", "Invoice", "Date", "Amount", "Method", "Status"];
      const data = await prisma.payment.findMany({ where: { ...(q.clientId ? { clientId: q.clientId } : {}), ...(window ? { paymentDate: window } : {}) }, take: 10000, include: { client: true, invoice: true }, orderBy: { paymentDate: "desc" } });
      rows = data.map((x) => [x.receiptNumber, x.client.companyName, x.invoice?.invoiceNumber, x.paymentDate, x.amount, x.method, x.status]); break;
    }
    case "incidents": {
      headers = ["Incident number", "Title", "Client", "Location", "Severity", "Status", "Occurred at"];
      const data = await prisma.incident.findMany({ where: { deletedAt: null, ...(q.clientId ? { clientId: q.clientId } : {}), ...(q.locationId ? { locationId: q.locationId } : {}), ...(window ? { occurredAt: window } : {}) }, take: 10000, include: { client: true, location: true }, orderBy: { occurredAt: "desc" } });
      rows = data.map((x) => [x.referenceNumber, x.title, x.client?.companyName, x.location?.name, x.severity, x.status, x.occurredAt]); break;
    }
  }
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${q.type}-report.csv"`, "Cache-Control": "private, no-store" } });
});
