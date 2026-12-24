import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ subject: z.string().trim().min(2).max(180), body: z.string().trim().min(2).max(10000), channel: z.enum(["IN_APP", "EMAIL", "PUSH", "SMS"]).default("IN_APP"), recipientUserId: z.string().uuid().optional().or(z.literal("")), recipientEmployeeId: z.string().uuid().optional().or(z.literal("")) }).refine(value => !(value.recipientUserId && value.recipientEmployeeId), "Choose a user or an employee recipient");
export const POST = apiRoute({ permission: "messages.create", body: schema, audit: { action: "MESSAGE_CREATED", entityType: "Message", summary: "Sent a message" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  if (input.recipientEmployeeId && !await prisma.employee.findFirst({ where: { id: input.recipientEmployeeId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected employee does not exist");
  return prisma.message.create({ data: { senderUserId: user.id, subject: input.subject, body: input.body, channel: input.channel, status: "SENT", recipientUserId: input.recipientUserId || null, recipientEmployeeId: input.recipientEmployeeId || null } });
});
