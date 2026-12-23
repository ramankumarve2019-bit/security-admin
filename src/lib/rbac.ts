import { prisma } from "@/lib/prisma";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

/**
 * Loads the permission keys granted to a user through the active roles.
 * The wildcard `*` short-circuits every check.
 */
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

/** Returns the permission set for a user, or an empty set when unknown. */
export async function getUserPermissionSet(userId: string) {
  try {
    return await getUserPermissions(userId);
  } catch (error) {
    console.error("Failed to resolve permissions", error);
    return new Set<string>();
  }
}

export function hasPermission(
  permissions: Set<string>,
  permission: string | string[] | undefined,
): boolean {
  if (!permission) return true;
  const required = Array.isArray(permission) ? permission : [permission];
  if (required.length === 0) return true;
  if (permissions.has("*")) return true;
  return required.some((key) => permissions.has(key));
}

export async function getUserRoles(userId: string): Promise<string[]> {
  const rows = await prisma.userRole.findMany({
    where: { userId, role: { status: "ACTIVE" } },
    select: { role: { select: { name: true } } },
  });
  return rows.map((row) => row.role.name);
}

/**
 * Resolve the locations a Site Supervisor may access. This uses an exact,
 * unique employee email match because the current User schema has no explicit
 * employee-account relation. An ambiguous or missing match grants no scope.
 * Returns null for roles with organization-wide operational access.
 */
export async function getSupervisedLocationIds(userId: string): Promise<string[] | null> {
  const roles = await getUserRoles(userId);
  if (!roles.includes("Site Supervisor") || roles.some((role) => ["Super Admin", "Admin", "Operations Manager"].includes(role))) return null;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return [];
  const employees = await prisma.employee.findMany({ where: { deletedAt: null, email: user.email }, select: { id: true }, take: 2 });
  if (employees.length !== 1) return [];
  const locations = await prisma.clientLocation.findMany({ where: { assignedSupervisorId: employees[0]!.id, deletedAt: null }, select: { id: true } });
  return locations.map((location) => location.id);
}
