import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ code: z.string().trim().min(2).max(20), name: z.string().trim().min(2).max(100), isPaid: z.boolean().default(true), maxDaysPerYear: z.number().positive().optional(), requiresDocument: z.boolean().default(false), description: z.string().trim().max(500).optional() });
export const GET = apiRoute({ permission: "leaves.read" }, async () => prisma.leaveType.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }));
export const POST = apiRoute({ permission: "leaves.create", body: schema, audit: { action: "LEAVE_TYPE_CREATED", entityType: "LeaveType", summary: "Created a leave type" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  return prisma.leaveType.create({ data: { ...input, maxDaysPerYear: input.maxDaysPerYear } });
});
