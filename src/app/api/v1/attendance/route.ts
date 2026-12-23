import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { listQuerySchema } from "@/lib/validators";
import { getSupervisedLocationIds } from "@/lib/rbac";

const querySchema = listQuerySchema.extend({ employeeId: z.string().uuid().optional(), locationId: z.string().uuid().optional(), clientId: z.string().uuid().optional(), status: z.enum(["PRESENT", "ABSENT", "LATE", "EARLY_DEPARTURE", "HALF_DAY", "ON_LEAVE", "WEEKLY_OFF", "HOLIDAY"]).optional(), from: z.string().date().optional(), to: z.string().date().optional() });

export const GET = apiRoute({ permission: "attendance.read", query: querySchema }, async ({ queryParams, user }) => {
  const q = queryParams as z.infer<typeof querySchema>;
  const supervisedLocations = await getSupervisedLocationIds(user.id);
  const locationFilters = [
    ...(q.locationId ? [{ locationId: q.locationId }] : []),
    ...(q.clientId ? [{ location: { clientId: q.clientId } }] : []),
    ...(supervisedLocations ? [{ locationId: { in: supervisedLocations } }] : []),
  ];
  const where = { ...(q.employeeId ? { employeeId: q.employeeId } : {}), ...(q.status ? { status: q.status } : {}), ...(q.from || q.to ? { date: { ...(q.from ? { gte: new Date(`${q.from}T00:00:00.000Z`) } : {}), ...(q.to ? { lte: new Date(`${q.to}T00:00:00.000Z`) } : {}) } } : {}), ...(locationFilters.length ? { AND: locationFilters } : {}) };
  const [total, items] = await prisma.$transaction([
    prisma.attendance.count({ where }),
    prisma.attendance.findMany({ where, skip: (q.page - 1) * q.pageSize, take: q.pageSize, orderBy: { date: q.order === "asc" ? "asc" : "desc" }, include: { employee: { select: { id: true, employeeCode: true, fullName: true } }, location: { select: { id: true, name: true, client: { select: { id: true, companyName: true } } } }, shift: { select: { id: true, name: true } } } }),
  ]);
  return { items, pagination: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.ceil(total / q.pageSize) } };
});
