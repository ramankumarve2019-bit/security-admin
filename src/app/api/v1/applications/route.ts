import { apiRoute } from "@/lib/api/handler";
import { prisma } from "@/lib/prisma";

export const GET = apiRoute({ permission: "applications.read" }, async () => {
  const [applications, counts, interviews] = await Promise.all([
    prisma.application.findMany({
      where: { deletedAt: null },
      orderBy: { submittedAt: "desc" },
      take: 500,
      select: {
        id: true, applicationNumber: true, fullName: true, mobileNumber: true,
        email: true, city: true, state: true, appliedDesignation: true,
        experienceYears: true, highestQualification: true, status: true, submittedAt: true,
        interviews: { orderBy: { scheduledAt: "desc" }, take: 1, select: { scheduledAt: true, mode: true, result: true } },
      },
    }),
    prisma.application.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.interview.findMany({
      where: { application: { deletedAt: null }, scheduledAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      orderBy: { scheduledAt: "asc" }, take: 50,
      select: { id: true, scheduledAt: true, mode: true, venue: true, result: true, application: { select: { id: true, fullName: true, applicationNumber: true, appliedDesignation: true } } },
    }),
  ]);
  return { applications, counts: Object.fromEntries(counts.map((item) => [item.status, item._count._all])), interviews };
});
