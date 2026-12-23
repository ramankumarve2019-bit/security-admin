import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { checkGeofence } from "@/lib/geo";
import { shiftWindow, workedMinutes } from "@/lib/shifts";
import { getSupervisedLocationIds } from "@/lib/rbac";

const schema = z.object({ attendanceId: z.string().uuid(), latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(), accuracyMeters: z.number().min(0).max(10000).optional(), source: z.enum(["GPS", "MANUAL", "OFFLINE_SYNC"]).default("GPS"), occurredAt: z.string().datetime().optional(), notes: z.string().trim().max(1000).optional() });

export const POST = apiRoute({ permission: ["attendance.create", "attendance.update"], body: schema, audit: { action: "ATTENDANCE_CHECK_OUT", entityType: "Attendance", summary: "Recorded employee check-out" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  const happenedAt = input.occurredAt ? new Date(input.occurredAt) : new Date();
  if (happenedAt.getTime() > Date.now() + 5 * 60_000 || happenedAt.getTime() < Date.now() - 3 * 86_400_000) throw ApiError.badRequest("Check-out time must be within the last three days and not in the future");
  if (input.source === "MANUAL" && !input.notes?.trim()) throw ApiError.badRequest("A reason is required for manual attendance");
  return prisma.$transaction(async (tx) => {
    const attendance = await tx.attendance.findUnique({ where: { id: input.attendanceId }, include: { shift: true, location: true } });
    if (!attendance?.checkIn) throw ApiError.notFound("Open attendance check-in not found");
    const supervisedLocations = await getSupervisedLocationIds(user.id);
    if (supervisedLocations && (!attendance.locationId || !supervisedLocations.includes(attendance.locationId))) throw ApiError.forbidden("You can only update attendance at locations assigned to you");
    if (attendance.checkOut) {
      if (Math.abs(attendance.checkOut.getTime() - happenedAt.getTime()) <= 2_000) return attendance;
      throw ApiError.conflict("A check-out already exists for this attendance record");
    }
    if (happenedAt <= attendance.checkIn) throw ApiError.badRequest("Check-out must be later than check-in");
    if (input.source === "GPS" && (input.latitude == null || input.longitude == null)) throw ApiError.badRequest("GPS coordinates are required for GPS attendance");
    const fence = checkGeofence({ latitude: input.latitude, longitude: input.longitude, siteLatitude: attendance.location?.latitude == null ? null : Number(attendance.location.latitude), siteLongitude: attendance.location?.longitude == null ? null : Number(attendance.location.longitude), radiusMeters: attendance.location?.geofenceRadiusMeters });
    const minutes = workedMinutes(attendance.checkIn, happenedAt);
    const window = attendance.shift ? shiftWindow(attendance.shift, attendance.date) : null;
    const early = window && happenedAt < new Date(window.end.getTime() - attendance.shift!.earlyGraceMinutes * 60_000);
    const overtimeMinutes = window && happenedAt > window.end ? Math.floor((happenedAt.getTime() - window.end.getTime()) / 60_000) : 0;
    const status = minutes < (attendance.shift ? Number(attendance.shift.durationHours) * 30 : 240) ? "HALF_DAY" : early ? "EARLY_DEPARTURE" : attendance.status;
    return tx.attendance.update({ where: { id: attendance.id }, data: { checkOut: happenedAt, workedMinutes: minutes, overtimeMinutes, earlyDepartureMinutes: early && window ? Math.floor((window.end.getTime() - happenedAt.getTime()) / 60_000) : 0, status, latitude: input.latitude ?? undefined, longitude: input.longitude ?? undefined, accuracyMeters: input.accuracyMeters, distanceFromSiteMeters: fence.distanceMeters, withinGeofence: attendance.withinGeofence && fence.withinGeofence, locationMismatch: attendance.locationMismatch || !fence.withinGeofence, notes: input.notes ?? attendance.notes, recordedById: user.id } });
  }, { isolationLevel: "Serializable" });
});
