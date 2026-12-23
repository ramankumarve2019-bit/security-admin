import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { shiftDurationMinutes } from "@/lib/shifts";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const schema = z.object({ code: z.string().trim().min(2).max(30), name: z.string().trim().min(2).max(100), shiftType: z.enum(["MORNING", "EVENING", "NIGHT", "GENERAL", "CUSTOM"]).default("CUSTOM"), startTime: time, endTime: time, graceMinutes: z.number().int().min(0).max(120).default(10), lateAfterMinutes: z.number().int().min(0).max(240).default(15), earlyGraceMinutes: z.number().int().min(0).max(240).default(15), nightAllowanceAmount: z.number().min(0).default(0), weeklyOffDays: z.array(z.number().int().min(0).max(6)).max(7).default([]), notes: z.string().trim().max(1000).optional() });

export const GET = apiRoute(
  { permission: "shifts.read" },
  async () => prisma.shift.findMany({
    where: { deletedAt: null },
    orderBy: { startTime: "asc" },
    include: {
      locationShifts: {
        include: {
          location: { select: { id: true, name: true, client: { select: { companyName: true } } } },
        },
      },
    },
  }),
);

export const POST = apiRoute({ permission: "shifts.create", body: schema, audit: { action: "SHIFT_CREATED", entityType: "Shift", summary: "Created a duty shift" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  const minutes = shiftDurationMinutes(input);
  if (!minutes) throw ApiError.badRequest("Shift start and end times must differ");
  return prisma.shift.create({ data: { ...input, durationHours: minutes / 60, crossesMidnight: input.endTime <= input.startTime } });
});
