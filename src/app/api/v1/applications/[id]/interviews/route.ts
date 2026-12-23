import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const createSchema = z.object({ scheduledAt: z.string().datetime(), mode: z.enum(["ONSITE", "ONLINE", "PHONE"]).default("ONSITE"), venue: z.string().trim().max(300).optional(), interviewerId: z.string().uuid().optional(), remarks: z.string().trim().max(2000).optional() });

export const GET = apiRoute({ permission: "applications.read" }, async ({ params }) => {
  const { id } = params as { id: string };
  const exists = await prisma.application.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!exists) throw ApiError.notFound("Application not found");
  return prisma.interview.findMany({ where: { applicationId: id }, orderBy: { scheduledAt: "desc" }, include: { interviewer: { select: { id: true, name: true, email: true } } } });
});

export const POST = apiRoute({ permission: "applications.update", body: createSchema, audit: { action: "INTERVIEW_SCHEDULED", entityType: "Interview", summary: "Scheduled an applicant interview" } }, async ({ params, body, user }) => {
  const { id } = params as { id: string };
  const application = await prisma.application.findFirst({ where: { id, deletedAt: null }, select: { id: true, status: true } });
  if (!application) throw ApiError.notFound("Application not found");
  if (["APPROVED", "REJECTED", "JOINED"].includes(application.status)) throw ApiError.conflict("Interviews cannot be scheduled for a closed application");
  const input = body as z.infer<typeof createSchema>;
  const interview = await prisma.interview.create({ data: { applicationId: id, scheduledAt: new Date(input.scheduledAt), mode: input.mode, venue: input.venue, interviewerId: input.interviewerId, createdById: user.id, remarks: input.remarks } });
  await prisma.application.update({ where: { id }, data: { status: "INTERVIEW_SCHEDULED", reviewedById: user.id, reviewedAt: new Date() } });
  return interview;
});

