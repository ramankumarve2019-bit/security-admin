import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const modules = [
  "dashboard",
  "employees",
  "applications",
  "clients",
  "locations",
  "contracts",
  "assignments",
  "shifts",
  "rosters",
  "attendance",
  "attendance-corrections",
  "leaves",
  "payroll",
  "invoices",
  "payments",
  "incidents",
  "announcements",
  "messages",
  "notifications",
  "reports",
  "users",
  "settings",
] as const;

const permissionKeys = [
  "*",
  ...modules.flatMap((module) =>
    ["read", "create", "update", "delete", "approve"].map(
      (action) => `${module}.${action}`,
    ),
  ),
];

const rolePermissions: Record<string, string[]> = {
  "Super Admin": ["*"],
  Admin: permissionKeys.filter((key) => key !== "*"),
  "HR Manager": [
    "dashboard.read",
    "employees.read", "employees.create", "employees.update",
    "applications.read", "applications.update", "applications.approve",
    "attendance.read", "attendance-corrections.read", "attendance-corrections.approve",
    "leaves.read", "leaves.update", "leaves.approve",
    "reports.read",
  ],
  "Recruitment Executive": [
    "dashboard.read",
    "applications.read", "applications.create", "applications.update", "applications.approve",
    "employees.read", "employees.create",
    "reports.read",
  ],
  "Operations Manager": [
    "dashboard.read",
    "employees.read",
    "clients.read", "clients.create", "clients.update",
    "locations.read", "locations.create", "locations.update",
    "contracts.read", "contracts.create", "contracts.update",
    "assignments.read", "assignments.create", "assignments.update",
    "shifts.read", "shifts.create", "shifts.update",
    "rosters.read", "rosters.create", "rosters.update",
    "attendance.read", "attendance-corrections.read", "attendance-corrections.approve",
    "incidents.read", "incidents.update",
    "messages.read", "messages.create",
    "notifications.read", "notifications.create",
  ],
  "Site Supervisor": [
    "dashboard.read",
    "employees.read",
    "locations.read",
    "assignments.read",
    "rosters.read",
    "attendance.read", "attendance.create", "attendance.update",
    "attendance-corrections.read", "attendance-corrections.create",
    "leaves.read",
    "incidents.read", "incidents.create", "incidents.update",
    "messages.read", "messages.create",
  ],
  "Accounts Manager": [
    "dashboard.read",
    "employees.read",
    "payroll.read", "payroll.create", "payroll.update", "payroll.approve",
    "invoices.read", "invoices.create", "invoices.update",
    "payments.read", "payments.create", "payments.update",
    "reports.read",
  ],
};

async function main() {
  for (const key of permissionKeys) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, description: key === "*" ? "Full system access" : `Permission: ${key}` },
      update: {},
    });
  }

  for (const [roleName, permissions] of Object.entries(rolePermissions)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      create: { name: roleName, description: `${roleName} system role` },
      update: { description: `${roleName} system role` },
    });

    for (const permissionKey of permissions) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { key: permissionKey },
      });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
  }

  await prisma.companyProfile.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Security Provider Company",
    },
    update: {},
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
