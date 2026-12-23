import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { workedMinutes } from "@/lib/shifts";

const schema = z.object({ action: z.enum(["APPROVED", "REJECTED"]), remarks: z.string().trim().max(1000).optional() });
export const PATCH = apiRoute({ permission: "attendance-corrections.approve", body: schema, audit: { action: "ATTENDANCE_CORRECTION_REVIEWED", entityType: "AttendanceCorrection", summary: "Reviewed an attendance correction" } }, async ({ params, body, user }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  return prisma.$transaction(async (tx) => {
    const correction = await tx.attendanceCorrection.findUnique({ where: { id }, include: { attendance: true } });
    if (!correction) throw ApiError.notFound("Correction request not found");
    if (!["REQUESTED", "PENDING_APPROVAL"].includes(correction.status)) throw ApiError.conflict("This correction has already been reviewed");
    if (input.action === "APPROVED") {
      if (!correction.attendance) throw ApiError.conflict("The original attendance record no longer exists");
      const checkIn = correction.requestedCheckIn;
      const checkOut = correction.requestedCheckOut;
      if (checkIn && checkOut && checkOut <= checkIn) throw ApiError.badRequest("Corrected check-out must be later than check-in");
      await tx.attendance.update({ where: { id: correction.attendance.id }, data: { checkIn, checkOut, status: correction.requestedStatus, workedMinutes: workedMinutes(checkIn, checkOut), recordedById: user.id } });
    }
    const updated = await tx.attendanceCorrection.update({ where: { id }, data: { status: input.action, reviewedById: user.id, reviewedAt: new Date(), reviewRemarks: input.remarks } });
    await tx.attendanceApproval.create({ data: { correctionId: id, action: input.action, actorId: user.id, remarks: input.remarks } });
    return updated;
  }, { isolationLevel: "Serializable" });
});
