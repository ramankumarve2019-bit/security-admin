import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ title: z.string().trim().min(3).max(180), body: z.string().trim().min(3).max(10000), audience: z.enum(["ALL", "ROLES", "LOCATIONS", "EMPLOYEES", "CLIENTS"]).default("ALL"), priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"), expiresAt: z.string().datetime().optional() });
export const POST = apiRoute({ permission: "announcements.create", body: schema, audit: { action: "ANNOUNCEMENT_CREATED", entityType: "Announcement", summary: "Published an announcement" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  if (input.audience !== "ALL") throw ApiError.badRequest("This form currently supports announcements for everyone");
  return prisma.announcement.create({ data: { title: input.title, body: input.body, audience: "ALL", priority: input.priority, expiresAt: input.expiresAt ? new Date(input.expiresAt) : null, createdById: user.id } });
});
