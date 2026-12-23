import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const schema = z.object({ status: z.enum(["APPROVED", "REJECTED"]), reviewRemarks: z.string().trim().max(1000).optional() });
export const PATCH = apiRoute({ permission: "leaves.approve", body: schema, audit: { action: "LEAVE_REVIEWED", entityType: "LeaveRequest", summary: "Reviewed a leave request" } }, async ({ params, body, user }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  return prisma.$transaction(async (tx) => {
    const request = await tx.leaveRequest.findUnique({ where: { id }, include: { leaveType: true } });
    if (!request) throw ApiError.notFound("Leave request not found");
    if (request.status !== "PENDING") throw ApiError.conflict("This leave request has already been reviewed");
    if (input.status === "APPROVED" && request.leaveType.isPaid) {
      let cursor = new Date(request.fromDate);
      const end = new Date(request.toDate);
      const portions: Array<{ year: number; days: number }> = [];
      while (cursor <= end) {
        const year = cursor.getUTCFullYear();
        const yearEnd = new Date(Date.UTC(year, 11, 31));
        const segmentEnd = yearEnd < end ? yearEnd : end;
        portions.push({ year, days: Math.floor((segmentEnd.getTime() - cursor.getTime()) / 86_400_000) + 1 });
        cursor = new Date(Date.UTC(year + 1, 0, 1));
      }
      const balances = [];
      for (const portion of portions) {
        const balance = await tx.leaveBalance.findUnique({ where: { employeeId_leaveTypeId_year: { employeeId: request.employeeId, leaveTypeId: request.leaveTypeId, year: portion.year } } });
        if (!balance || Number(balance.entitled) + Number(balance.carriedForward) - Number(balance.used) < portion.days) throw ApiError.conflict(`Insufficient paid leave balance for ${portion.year}`);
        balances.push({ id: balance.id, days: portion.days });
      }
      for (const balance of balances) await tx.leaveBalance.update({ where: { id: balance.id }, data: { used: { increment: balance.days } } });
    }
    return tx.leaveRequest.update({ where: { id }, data: { status: input.status, reviewedById: user.id, reviewedAt: new Date(), reviewRemarks: input.reviewRemarks } });
  }, { isolationLevel: "Serializable" });
});
