import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";

const schema = z.object({ locationId: z.string().uuid().optional(), shiftId: z.string().uuid().nullable().optional(), supervisorId: z.string().uuid().nullable().optional(), designation: z.string().trim().min(2).max(100).optional(), startDate: z.string().date().optional(), endDate: z.string().date().nullable().optional(), status: z.enum(["SCHEDULED", "ACTIVE", "RELIEVED", "REPLACED", "TRANSFERRED", "EXPIRED"]).optional(), relieveReason: z.string().trim().max(1000).optional(), notes: z.string().trim().max(2000).optional() });

export const PATCH = apiRoute({ permission: "assignments.update", body: schema, audit: { action: "ASSIGNMENT_UPDATED", entityType: "Assignment", summary: "Updated an employee assignment" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  const current = await prisma.assignment.findFirst({ where: { id, deletedAt: null }, select: { id: true, employeeId: true, clientId: true, startDate: true, endDate: true } });
  if (!current) throw ApiError.notFound("Assignment not found");
  const startDate = input.startDate ? parseDate(input.startDate) : current.startDate;
  const endDate = input.endDate === undefined ? current.endDate : input.endDate ? parseDate(input.endDate) : null;
  if (endDate && endDate < startDate) throw ApiError.badRequest("Assignment end date must be on or after its start date");
  if (input.locationId && !await prisma.clientLocation.findFirst({ where: { id: input.locationId, clientId: current.clientId, deletedAt: null } })) throw ApiError.badRequest("Location must belong to the assignment client");
  if (input.status === "ACTIVE" || input.status === "SCHEDULED" || input.locationId || input.startDate || input.endDate !== undefined) {
    const overlap = await prisma.assignment.findFirst({ where: { id: { not: id }, employeeId: current.employeeId, deletedAt: null, status: { in: ["ACTIVE", "SCHEDULED"] }, startDate: { lte: endDate ?? new Date("9999-12-31T00:00:00Z") }, OR: [{ endDate: null }, { endDate: { gte: startDate } }] }, select: { id: true } });
    if (overlap) throw ApiError.conflict("This employee already has an overlapping active or scheduled assignment");
  }
  return prisma.assignment.update({ where: { id }, data: { ...input, startDate, endDate, ...(input.status === "RELIEVED" ? { relievedAt: new Date() } : {}) } });
});
