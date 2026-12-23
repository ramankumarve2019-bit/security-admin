import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { checkGeofence } from "@/lib/geo";
import { resolveDutyDate, shiftWindow } from "@/lib/shifts";
import { startOfDay } from "@/lib/dates";
import { getSupervisedLocationIds } from "@/lib/rbac";

const schema = z.object({ employeeId: z.string().uuid(), assignmentId: z.string().uuid(), latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(), accuracyMeters: z.number().min(0).max(10000).optional(), source: z.enum(["GPS", "MANUAL", "OFFLINE_SYNC"]).default("GPS"), occurredAt: z.string().datetime().optional(), syncReference: z.string().trim().min(8).max(120).optional(), notes: z.string().trim().max(1000).optional() });

export const POST = apiRoute({ permission: ["attendance.create", "attendance.update"], body: schema, audit: { action: "ATTENDANCE_CHECK_IN", entityType: "Attendance", summary: "Recorded employee check-in" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  const happenedAt = input.occurredAt ? new Date(input.occurredAt) : new Date();
  if (happenedAt.getTime() > Date.now() + 5 * 60_000 || happenedAt.getTime() < Date.now() - 3 * 86_400_000) throw ApiError.badRequest("Check-in time must be within the last three days and not in the future");
  if (input.source === "MANUAL" && !input.notes?.trim()) throw ApiError.badRequest("A reason is required for manual attendance");
  const assignment = await prisma.assignment.findFirst({ where: { id: input.assignmentId, employeeId: input.employeeId, status: "ACTIVE", deletedAt: null, employee: { status: "ACTIVE", deletedAt: null }, location: { status: "ACTIVE", deletedAt: null } }, include: { shift: true, location: true } });
  if (!assignment) throw ApiError.badRequest("The employee has no active assignment for this location");
  const supervisedLocations = await getSupervisedLocationIds(user.id);
  if (supervisedLocations && !supervisedLocations.includes(assignment.locationId)) throw ApiError.forbidden("You can only record attendance at locations assigned to you");
  const dutyDate = resolveDutyDate(assignment.shift, happenedAt);
  if (assignment.startDate > dutyDate || (assignment.endDate && assignment.endDate < dutyDate)) throw ApiError.badRequest("The assignment is not active on this duty date");
  const fence = checkGeofence({ latitude: input.latitude, longitude: input.longitude, siteLatitude: assignment.location.latitude == null ? null : Number(assignment.location.latitude), siteLongitude: assignment.location.longitude == null ? null : Number(assignment.location.longitude), radiusMeters: assignment.location.geofenceRadiusMeters });
  if (input.source === "GPS" && (input.latitude == null || input.longitude == null)) throw ApiError.badRequest("GPS coordinates are required for GPS attendance");
  const window = assignment.shift ? shiftWindow(assignment.shift, dutyDate) : null;
  const lateMinutes = window && happenedAt > new Date(window.start.getTime() + assignment.shift!.lateAfterMinutes * 60_000) ? Math.floor((happenedAt.getTime() - window.start.getTime()) / 60_000) : 0;
  try {
    return await prisma.$transaction(async (tx) => {
      if (input.syncReference) {
        const duplicateSync = await tx.attendance.findUnique({ where: { syncReference: input.syncReference } });
        if (duplicateSync) return duplicateSync;
      }
      const existing = await tx.attendance.findFirst({ where: { employeeId: input.employeeId, date: startOfDay(dutyDate), shiftId: assignment.shiftId } });
      if (existing?.checkIn) throw ApiError.conflict("A check-in already exists for this employee and duty shift");
      const data = { employeeId: input.employeeId, assignmentId: assignment.id, locationId: assignment.locationId, shiftId: assignment.shiftId, date: startOfDay(dutyDate), checkIn: happenedAt, status: lateMinutes ? "LATE" as const : "PRESENT" as const, source: input.source, latitude: input.latitude, longitude: input.longitude, accuracyMeters: input.accuracyMeters, distanceFromSiteMeters: fence.distanceMeters, withinGeofence: fence.withinGeofence, locationMismatch: !fence.withinGeofence, lateMinutes, notes: input.notes, recordedById: user.id, syncReference: input.syncReference };
      return existing ? tx.attendance.update({ where: { id: existing.id }, data }) : tx.attendance.create({ data });
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") throw ApiError.conflict("A duplicate check-in was submitted");
    throw error;
  }
});
