import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tables = await prisma.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' ORDER BY table_name;
  `;
  console.log("TABLES:", tables.map((t) => t.table_name).join(", ") || "(none)");

  const counts = await prisma.$queryRaw<{ table_name: string; n: bigint }[]>`
    SELECT relname AS table_name, n_live_tup AS n FROM pg_stat_user_tables
    WHERE schemaname = 'public' AND n_live_tup > 0 ORDER BY relname;
  `;
  console.log("NON_EMPTY:", counts.map((c) => `${c.table_name}=${c.n}`).join(", ") || "(none)");

  const users = await prisma.user.count().catch(() => -1);
  console.log("USER_ROWS:", users);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
