import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { getSupervisedLocationIds } from "@/lib/rbac";

const schema = z.object({ attendanceId: z.string().uuid(), requestedCheckIn: z.string().datetime().nullable().optional(), requestedCheckOut: z.string().datetime().nullable().optional(), requestedStatus: z.enum(["PRESENT", "ABSENT", "LATE", "EARLY_DEPARTURE", "HALF_DAY", "ON_LEAVE", "WEEKLY_OFF", "HOLIDAY"]), reason: z.string().trim().min(5).max(1000) });

export const GET = apiRoute({ permission: "attendance-corrections.read" }, async ({ query, user }) => {
  const supervisedLocations = await getSupervisedLocationIds(user.id);
  return prisma.attendanceCorrection.findMany({ where: { ...(query.get("status") ? { status: query.get("status") as "REQUESTED" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "CANCELLED" } : {}), ...(supervisedLocations ? { attendance: { locationId: { in: supervisedLocations } } } : {}) }, orderBy: { createdAt: "desc" }, include: { employee: { select: { id: true, employeeCode: true, fullName: true } }, attendance: true, approvals: { orderBy: { createdAt: "asc" } } } });
});

export const POST = apiRoute({ permission: "attendance-corrections.create", body: schema, audit: { action: "ATTENDANCE_CORRECTION_REQUESTED", entityType: "AttendanceCorrection", summary: "Requested an attendance correction" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  const attendance = await prisma.attendance.findUnique({ where: { id: input.attendanceId } });
  if (!attendance) throw ApiError.notFound("Attendance record not found");
  const supervisedLocations = await getSupervisedLocationIds(user.id);
  if (supervisedLocations && (!attendance.locationId || !supervisedLocations.includes(attendance.locationId))) throw ApiError.forbidden("You can only request corrections for locations assigned to you");
  const open = await prisma.attendanceCorrection.findFirst({ where: { attendanceId: attendance.id, status: { in: ["REQUESTED", "PENDING_APPROVAL"] } }, select: { id: true } });
  if (open) throw ApiError.conflict("An attendance correction is already awaiting review");
  const requestedIn = input.requestedCheckIn === undefined ? attendance.checkIn : input.requestedCheckIn ? new Date(input.requestedCheckIn) : null;
  const requestedOut = input.requestedCheckOut === undefined ? attendance.checkOut : input.requestedCheckOut ? new Date(input.requestedCheckOut) : null;
  if (requestedIn && requestedOut && requestedOut <= requestedIn) throw ApiError.badRequest("Corrected check-out must be later than check-in");
  return prisma.attendanceCorrection.create({ data: { attendanceId: attendance.id, employeeId: attendance.employeeId, requestedById: user.id, originalCheckIn: attendance.checkIn, originalCheckOut: attendance.checkOut, originalStatus: attendance.status, requestedCheckIn: requestedIn, requestedCheckOut: requestedOut, requestedStatus: input.requestedStatus, reason: input.reason, status: "PENDING_APPROVAL" } });
});
