import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";
import { getSupervisedLocationIds } from "@/lib/rbac";

const schema = z.object({ employeeId: z.string().uuid(), clientId: z.string().uuid(), locationId: z.string().uuid(), contractId: z.string().uuid().optional(), designation: z.string().trim().min(2).max(100), shiftId: z.string().uuid().optional(), startDate: z.string().date(), endDate: z.string().date().optional(), supervisorId: z.string().uuid().optional(), status: z.enum(["SCHEDULED", "ACTIVE"]).default("ACTIVE"), notes: z.string().trim().max(2000).optional() });

export const GET = apiRoute({ permission: "assignments.read" }, async ({ user }) => {
  const supervisedLocations = await getSupervisedLocationIds(user.id);
  return prisma.assignment.findMany({ where: { deletedAt: null, ...(supervisedLocations ? { locationId: { in: supervisedLocations } } : {}) }, orderBy: { startDate: "desc" }, include: { employee: { select: { id: true, employeeCode: true, fullName: true, status: true } }, client: { select: { id: true, companyName: true } }, location: { select: { id: true, name: true } }, shift: { select: { id: true, name: true } }, supervisor: { select: { id: true, fullName: true } } } });
});

export const POST = apiRoute({ permission: "assignments.create", body: schema, audit: { action: "ASSIGNMENT_CREATED", entityType: "Assignment", summary: "Assigned an employee to a client location" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  if (input.endDate && input.endDate < input.startDate) throw ApiError.badRequest("Assignment end date must be on or after its start date");
  const employee = await prisma.employee.findFirst({ where: { id: input.employeeId, status: "ACTIVE", deletedAt: null }, select: { id: true } });
  const location = await prisma.clientLocation.findFirst({ where: { id: input.locationId, clientId: input.clientId, status: "ACTIVE", deletedAt: null }, select: { id: true } });
  if (!employee || !location) throw ApiError.badRequest("Select an active employee and a location belonging to the selected client");
  const start = parseDate(input.startDate);
  const end = input.endDate ? parseDate(input.endDate) : null;
  const { startDate, endDate, ...data } = input;
  return prisma.$transaction(async (tx) => {
    const overlap = await tx.assignment.findFirst({ where: { employeeId: input.employeeId, deletedAt: null, status: { in: ["ACTIVE", "SCHEDULED"] }, startDate: { lte: end ?? new Date("9999-12-31T00:00:00Z") }, OR: [{ endDate: null }, { endDate: { gte: start } }] }, select: { id: true } });
    if (overlap) throw ApiError.conflict("This employee already has an overlapping active or scheduled assignment");
    return tx.assignment.create({ data: { ...data, startDate: start, endDate: end }, include: { employee: true, client: true, location: true, shift: true } });
  }, { isolationLevel: "Serializable" });
});
