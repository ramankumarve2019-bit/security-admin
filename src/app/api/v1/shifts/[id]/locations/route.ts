import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const schema = z.object({ locationId: z.string().uuid(), slotCount: z.number().int().min(1).max(500) });
export const POST = apiRoute({ permission: "shifts.update", body: schema }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  if (!await prisma.shift.findFirst({ where: { id, deletedAt: null }, select: { id: true } })) throw ApiError.notFound("Shift not found");
  if (!await prisma.clientLocation.findFirst({ where: { id: input.locationId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Location not found");
  return prisma.locationShift.upsert({ where: { locationId_shiftId: { locationId: input.locationId, shiftId: id } }, create: { locationId: input.locationId, shiftId: id, slotCount: input.slotCount }, update: { slotCount: input.slotCount } });
});

export const DELETE = apiRoute({ permission: "shifts.update" }, async ({ params, query }) => {
  const { id } = params as { id: string };
  const locationId = query.get("locationId");
  if (!locationId) throw ApiError.badRequest("locationId is required");
  await prisma.locationShift.deleteMany({ where: { shiftId: id, locationId } });
  return { removed: true };
});
