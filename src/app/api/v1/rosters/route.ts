import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate, dateStringSchema } from "@/lib/validators";

const entrySchema = z.object({ date: dateStringSchema, employeeId: z.string().uuid().optional(), shiftId: z.string().uuid().optional(), status: z.enum(["ASSIGNED", "VACANT", "LEAVE", "RELIEVED", "REPLACED"]).default("ASSIGNED"), remarks: z.string().trim().max(500).optional() });
const schema = z.object({ name: z.string().trim().min(2).max(120), rosterType: z.enum(["DAILY", "WEEKLY", "MONTHLY"]), locationId: z.string().uuid(), shiftId: z.string().uuid().optional(), startDate: dateStringSchema, endDate: dateStringSchema, notes: z.string().trim().max(2000).optional(), entries: z.array(entrySchema).min(1).max(2000) });

export const GET = apiRoute({ permission: "rosters.read" }, async ({ query }) => {
  const locationId = query.get("locationId") || undefined;
  const from = query.get("from");
  const to = query.get("to");
  return prisma.dutyRoster.findMany({ where: { ...(locationId ? { locationId } : {}), ...(from || to ? { startDate: { ...(from ? { gte: parseDate(from) } : {}), ...(to ? { lte: parseDate(to) } : {}) } } : {}) }, orderBy: { startDate: "desc" }, include: { location: { include: { client: { select: { companyName: true } } } }, shift: true, entries: { orderBy: [{ date: "asc" }, { createdAt: "asc" }], include: { employee: { select: { id: true, employeeCode: true, fullName: true } }, shift: true } } } });
});

export const POST = apiRoute({ permission: "rosters.create", body: schema, audit: { action: "ROSTER_CREATED", entityType: "DutyRoster", summary: "Created a duty roster" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  if (input.endDate < input.startDate) throw ApiError.badRequest("Roster end date must be on or after its start date");
  const location = await prisma.clientLocation.findFirst({ where: { id: input.locationId, status: "ACTIVE", deletedAt: null }, select: { id: true } });
  if (!location) throw ApiError.badRequest("Select an active client location");
  if (input.entries.some((entry) => entry.date < input.startDate || entry.date > input.endDate)) throw ApiError.badRequest("Every roster entry date must be within the roster date range");
  const employees = [...new Set(input.entries.flatMap((entry) => entry.employeeId ? [entry.employeeId] : []))];
  const assignments = await prisma.assignment.findMany({ where: { employeeId: { in: employees }, locationId: input.locationId, deletedAt: null, status: { in: ["ACTIVE", "SCHEDULED"] } }, select: { employeeId: true, startDate: true, endDate: true } });
  for (const entry of input.entries) if (entry.employeeId && !assignments.some((a) => a.employeeId === entry.employeeId && a.startDate <= parseDate(entry.date) && (!a.endDate || a.endDate >= parseDate(entry.date)))) throw ApiError.badRequest(`Employee ${entry.employeeId} has no active assignment at this location on ${entry.date}`);
  return prisma.dutyRoster.create({ data: { name: input.name, rosterType: input.rosterType, locationId: input.locationId, shiftId: input.shiftId, startDate: parseDate(input.startDate), endDate: parseDate(input.endDate), notes: input.notes, createdById: user.id, entries: { create: input.entries.map((entry) => ({ ...entry, date: parseDate(entry.date), status: entry.employeeId ? entry.status : "VACANT" })) } }, include: { entries: true } });
});
