import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getEmployeeClientNames(employeeIds: string[]) {
  if (employeeIds.length === 0) return new Map<string, string>();
  const rows = await prisma.$queryRaw<{ employeeId: string; companyName: string }[]>(Prisma.sql`
    SELECT employee."id" AS "employeeId", client."companyName" AS "companyName"
    FROM "Employee" AS employee
    INNER JOIN "Client" AS client ON client."id" = employee."clientId"
    WHERE employee."id" IN (${Prisma.join(employeeIds)})
  `);
  return new Map(rows.map(row => [row.employeeId, row.companyName]));
}
