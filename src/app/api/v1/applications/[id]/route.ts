import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const updateSchema = z.object({
  status: z.enum(["UNDER_REVIEW", "DOCUMENTS_REQUIRED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "APPROVED", "REJECTED"]),
  rejectionReason: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const GET = apiRoute({ permission: "applications.read" }, async ({ params }) => {
  const { id } = params as { id: string };
  const application = await prisma.application.findFirst({
    where: { id, deletedAt: null },
    include: { documents: { include: { file: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } } } }, interviews: { orderBy: { scheduledAt: "desc" } }, convertedTo: { select: { id: true, employeeCode: true } } },
  });
  if (!application) throw ApiError.notFound("Application not found");
  return application;
});

export const PATCH = apiRoute({ permission: ["applications.update", "applications.approve"], body: updateSchema, audit: { action: "APPLICATION_UPDATED", entityType: "Application", summary: "Updated recruitment application" } }, async ({ params, body, user }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof updateSchema>;
  const existing = await prisma.application.findFirst({ where: { id, deletedAt: null }, select: { id: true, status: true } });
  if (!existing) throw ApiError.notFound("Application not found");
  if (existing.status === "JOINED") throw ApiError.conflict("Joined applications cannot be changed");
  if (input.status === "REJECTED" && !input.rejectionReason?.trim()) throw ApiError.badRequest("A rejection reason is required");
  return prisma.application.update({ where: { id }, data: { status: input.status, rejectionReason: input.status === "REJECTED" ? input.rejectionReason : null, notes: input.notes, reviewedById: user.id, reviewedAt: new Date() } });
});
