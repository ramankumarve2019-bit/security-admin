import { z } from "zod";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().min(8).max(128), roleIds: z.array(z.string().uuid()).min(1).max(20) });

export const POST = apiRoute({ permission: "users.create", body: schema, audit: { action: "BACK_OFFICE_USER_CREATED", entityType: "User", summary: "Created a back-office user" } }, async ({ body, permissions, request }) => {
  const input = body as z.infer<typeof schema>;
  const roleIds = [...new Set(input.roleIds)];
  const roles = await prisma.role.findMany({ where: { id: { in: roleIds }, status: "ACTIVE", deletedAt: null }, include: { permissions: { include: { permission: { select: { key: true } } } } } });
  if (roles.length !== roleIds.length) throw ApiError.badRequest("One or more selected roles are unavailable");
  if (!permissions.has("*")) {
    const requestedKeys = roles.flatMap(role => role.permissions.map(item => item.permission.key));
    const outsideAccess = requestedKeys.find(key => key !== "*" && !permissions.has(key));
    if (outsideAccess || requestedKeys.includes("*") && !permissions.has("*")) throw ApiError.forbidden("You can only assign roles whose permissions you already have");
  }
  const email = input.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) throw ApiError.conflict("A back-office user with this email already exists");

  const signUp = await auth.api.signUpEmail({ body: { name: input.name, email, password: input.password }, headers: request.headers, asResponse: true });
  const result = await signUp.clone().json().catch(() => null) as { user?: { id?: string }; message?: string } | null;
  if (!signUp.ok || !result?.user?.id) throw ApiError.badRequest(result?.message ?? "Could not create the back-office account");
  const userId = result.user.id;
  try {
    await prisma.$transaction(roleIds.map(roleId => prisma.userRole.create({ data: { userId, roleId } })));
  } catch (error) {
    await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    throw error;
  }
  return prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, status: true, createdAt: true } });
});
