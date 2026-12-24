import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const sessions = await prisma.session.findMany({ where: { expiresAt: { gt: new Date() } }, select: { token: true, userId: true } });
  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  const roles = await prisma.userRole.findMany({ select: { userId: true, role: { select: { name: true } } } });
  console.log(JSON.stringify({ sessions, users, roles }));
  await prisma.$disconnect();
}
main();
