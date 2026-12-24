import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prismaWithEmployeeClientLink: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prismaWithEmployeeClientLink ??
  new PrismaClient({
    log: [],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaWithEmployeeClientLink = prisma;
}
