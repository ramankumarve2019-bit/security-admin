import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";

const schema = z.object({ employeeId: z.string().uuid(), leaveTypeId: z.string().uuid(), fromDate: z.string().date(), toDate: z.string().date(), reason: z.string().trim().min(3).max(1000), isEmergency: z.boolean().default(false), replacementEmployeeId: z.string().uuid().optional() });
export const GET = apiRoute({ permission: "leaves.read" }, async ({ query }) => prisma.leaveRequest.findMany({ where: { ...(query.get("employeeId") ? { employeeId: query.get("employeeId")! } : {}), ...(query.get("status") ? { status: query.get("status") as "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" } : {}) }, orderBy: { createdAt: "desc" }, include: { employee: { select: { id: true, employeeCode: true, fullName: true } }, leaveType: true, replacement: { select: { id: true, employeeCode: true, fullName: true } } } }));
export const POST = apiRoute({ permission: "leaves.create", body: schema, audit: { action: "LEAVE_REQUESTED", entityType: "LeaveRequest", summary: "Submitted a leave request" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  if (input.toDate < input.fromDate) throw ApiError.badRequest("Leave end date must be on or after its start date");
  const employee = await prisma.employee.findFirst({ where: { id: input.employeeId, status: "ACTIVE", deletedAt: null }, select: { id: true } });
  const type = await prisma.leaveType.findFirst({ where: { id: input.leaveTypeId, status: "ACTIVE", deletedAt: null } });
  if (!employee || !type) throw ApiError.badRequest("Select an active employee and leave type");
  if (type.requiresDocument && !input.isEmergency) throw ApiError.badRequest("This leave type requires supporting documentation");
  if (input.replacementEmployeeId && !await prisma.employee.findFirst({ where: { id: input.replacementEmployeeId, status: "ACTIVE", deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Replacement employee is not active");
  const from = parseDate(input.fromDate);
  const to = parseDate(input.toDate);
  const conflict = await prisma.leaveRequest.findFirst({ where: { employeeId: input.employeeId, status: { in: ["PENDING", "APPROVED"] }, fromDate: { lte: to }, toDate: { gte: from } }, select: { id: true } });
  if (conflict) throw ApiError.conflict("This employee already has an overlapping leave request");
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  return prisma.leaveRequest.create({ data: { employeeId: input.employeeId, leaveTypeId: input.leaveTypeId, fromDate: from, toDate: to, days, reason: input.reason, isEmergency: input.isEmergency, replacementEmployeeId: input.replacementEmployeeId, status: "PENDING" } });
});
