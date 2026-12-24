import type { PrismaClient } from "@prisma/client";
import {
  ALL_PERMISSION_KEYS,
  PERMISSION_MODULES,
  ROLE_PERMISSIONS,
  SYSTEM_ROLES,
} from "../src/lib/constants";

function splitKey(key: string) {
  if (key === "*") return { module: "*", action: "*" };
  const [module, action] = key.split(".");
  return { module: module ?? key, action: action ?? "read" };
}

export async function seedRbac(prisma: PrismaClient) {
  await prisma.permission.createMany({
    data: ALL_PERMISSION_KEYS.map((key) => {
      const { module, action } = splitKey(key);
      return {
        key,
        module,
        action,
        description:
          key === "*"
            ? "Full system access"
            : `${action} access for ${PERMISSION_MODULES[module as keyof typeof PERMISSION_MODULES] ?? module}`,
      };
    }),
    skipDuplicates: true,
  });

  for (const name of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { name },
      create: {
        name,
        isSystem: true,
        description: `${name} system role`,
      },
      update: { isSystem: true },
    });
  }

  const roles = await prisma.role.findMany({
    where: { name: { in: [...SYSTEM_ROLES] } },
  });
  const permissions = await prisma.permission.findMany({
    where: { key: { in: ALL_PERMISSION_KEYS } },
  });

  const roleIds = new Map(roles.map((role) => [role.name, role.id]));
  const permissionIds = new Map(permissions.map((permission) => [permission.key, permission.id]));

  for (const [roleName, keys] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleIds.get(roleName);
    if (!roleId) continue;

    // Seed the built-in defaults once. Preserve administrator-edited role
    // permissions on later seed runs so manual access changes remain durable.
    if (await prisma.rolePermission.count({ where: { roleId } }) > 0) continue;

    const wantedPermissionIds = keys
      .map((key) => permissionIds.get(key))
      .filter((id): id is string => id !== undefined);
    await prisma.rolePermission.createMany({
      data: wantedPermissionIds.map((permissionId) => ({ roleId, permissionId })),
      skipDuplicates: true,
    });
  }
}
