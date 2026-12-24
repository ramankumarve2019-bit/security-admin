import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ name: z.string().trim().min(2).max(100).optional(), description: z.string().trim().max(500).optional(), permissionIds: z.array(z.string().uuid()).max(300).optional(), status: z.enum(["ACTIVE", "INACTIVE"]).optional() }).refine(value => Object.keys(value).length > 0, "Provide role details or a permission list");

export const PATCH = apiRoute({ permission: "roles.update", body: schema, audit: { action: "ROLE_UPDATED", entityType: "Role", summary: "Updated a role and its permissions" } }, async ({ params, body, permissions }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  const role = await prisma.role.findFirst({ where: { id, deletedAt: null }, select: { id: true, isSystem: true } });
  if (!role) throw ApiError.notFound("Role not found");
  if (role.isSystem && (input.name || input.status === "INACTIVE")) throw ApiError.forbidden("Built-in role names and status cannot be changed");
  if (input.permissionIds) {
    const ids = [...new Set(input.permissionIds)];
    const records = await prisma.permission.findMany({ where: { id: { in: ids }, status: "ACTIVE" }, select: { id: true, key: true } });
    if (records.length !== ids.length) throw ApiError.badRequest("One or more selected permissions are unavailable");
    if (!permissions.has("*")) {
      const outsideAccess = records.find(item => item.key === "*" || !permissions.has(item.key));
      if (outsideAccess) throw ApiError.forbidden("You can only grant permissions you already have");
    }
  }
  return prisma.$transaction(async tx => {
    await tx.role.update({ where: { id }, data: { ...(input.name ? { name: input.name } : {}), ...(input.description !== undefined ? { description: input.description || null } : {}), ...(input.status ? { status: input.status, deletedAt: input.status === "ACTIVE" ? null : new Date() } : {}) } });
    if (input.permissionIds) {
      const ids = [...new Set(input.permissionIds)];
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (ids.length) await tx.rolePermission.createMany({ data: ids.map(permissionId => ({ roleId: id, permissionId })) });
    }
    return tx.role.findUnique({ where: { id }, include: { permissions: { include: { permission: true } } } });
  });
});

export const DELETE = apiRoute({ permission: "roles.delete", audit: { action: "ROLE_DELETED", entityType: "Role", summary: "Deleted a role and its assignments" } }, async ({ params }) => {
  const { id } = params as { id: string };
  const role = await prisma.role.findFirst({ where: { id, deletedAt: null }, select: { id: true, name: true } });
  if (!role) throw ApiError.notFound("Role not found");
  if (role.name === "Admin") throw ApiError.forbidden("The Admin role cannot be deleted");
  return prisma.role.delete({ where: { id } });
});
