import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ key: z.string().trim().min(3).max(120).regex(/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/).optional(), module: z.string().trim().min(2).max(60).regex(/^[a-z][a-z0-9-]*$/).optional(), action: z.string().trim().min(2).max(40).regex(/^[a-z][a-z0-9-]*$/).optional(), description: z.string().trim().max(300).optional(), status: z.enum(["ACTIVE", "INACTIVE"]).optional() });

export const PATCH = apiRoute({ permission: "permissions.update", body: schema, audit: { action: "PERMISSION_UPDATED", entityType: "Permission", summary: "Updated a permission" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  const current = await prisma.permission.findUnique({ where: { id }, select: { id: true, key: true, module: true, action: true } });
  if (!current) throw ApiError.notFound("Permission not found");
  const module = input.module ?? current.module;
  const action = input.action ?? current.action;
  const key = input.key ?? `${module}.${action}`;
  if (key !== `${module}.${action}`) throw ApiError.badRequest("Permission key must match module.action");
  return prisma.permission.update({ where: { id }, data: { module, action, key, ...(input.description !== undefined ? { description: input.description || null } : {}), ...(input.status ? { status: input.status } : {}) } });
});

export const DELETE = apiRoute({ permission: "permissions.delete", audit: { action: "PERMISSION_DELETED", entityType: "Permission", summary: "Deactivated a permission" } }, async ({ params }) => {
  const { id } = params as { id: string };
  const current = await prisma.permission.findUnique({ where: { id }, select: { id: true, key: true } });
  if (!current) throw ApiError.notFound("Permission not found");
  if (current.key === "*") throw ApiError.forbidden("The full-access permission cannot be deleted");
  return prisma.permission.update({ where: { id }, data: { status: "INACTIVE" } });
});
