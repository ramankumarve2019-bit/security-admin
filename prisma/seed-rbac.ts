import { PrismaClient } from "@prisma/client";
import { seedRbac } from "./seed-rbac-data";

const prisma = new PrismaClient();

seedRbac(prisma)
  .then(async () => {
    const [roles, permissions, assignments] = await Promise.all([
      prisma.role.count(),
      prisma.permission.count(),
      prisma.rolePermission.count(),
    ]);
    console.log("RBAC seed complete:", { roles, permissions, rolePermissions: assignments });
  })
  .catch((error: unknown) => {
    console.error("RBAC seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
