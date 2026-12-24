import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ title: z.string().trim().min(2).max(180), body: z.string().trim().min(2).max(5000), type: z.enum(["APPLICATION_STATUS", "ASSIGNMENT", "DUTY_NOTIFICATION", "SHIFT_CHANGE", "ATTENDANCE_REMINDER", "LEAVE_STATUS", "INCIDENT", "ANNOUNCEMENT", "MESSAGE", "PAYROLL", "INVOICE", "CONTRACT", "EMERGENCY"]), priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"), userId: z.string().uuid().optional().or(z.literal("")), employeeId: z.string().uuid().optional().or(z.literal("")) }).refine(value => !(value.userId && value.employeeId), "Choose a user or an employee recipient");
export const POST = apiRoute({ permission: "notifications.create", body: schema, audit: { action: "NOTIFICATION_CREATED", entityType: "Notification", summary: "Created a notification" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  if (input.employeeId && !await prisma.employee.findFirst({ where: { id: input.employeeId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected employee does not exist");
  if (input.userId && !await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true } })) throw ApiError.badRequest("Selected user does not exist");
  return prisma.notification.create({ data: { title: input.title, body: input.body, type: input.type, priority: input.priority, employeeId: input.employeeId || null, userId: input.userId || null } });
});
