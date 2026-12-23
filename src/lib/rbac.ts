import { prisma } from "@/lib/prisma";

export async function getUserPermissions(userId: string): Promise<Set<string>> {
  const rows = await prisma.permission.findMany({
    where: {
      status: "ACTIVE",
      roles: {
        some: {
          role: {
            status: "ACTIVE",
            userRoles: {
              some: { userId },
            },
          },
        },
      },
    },
    select: { key: true },
  });

  return new Set(rows.map((permission) => permission.key));
}

export async function userHasPermission(
  userId: string,
  permission: string,
): Promise<boolean> {
  const permissions = await getUserPermissions(userId);
  return permissions.has("*") || permissions.has(permission);
}
