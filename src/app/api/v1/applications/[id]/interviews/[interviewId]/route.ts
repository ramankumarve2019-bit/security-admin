import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const schema = z.object({ result: z.enum(["PENDING", "PASSED", "FAILED", "STRONG_HIRE", "NO_SHOW", "RESCHEDULED"]), score: z.number().min(0).max(100).optional(), remarks: z.string().trim().max(2000).optional() });

export const PATCH = apiRoute({ permission: "applications.update", body: schema, audit: { action: "INTERVIEW_RECORDED", entityType: "Interview", summary: "Recorded applicant interview result" } }, async ({ params, body }) => {
  const { id, interviewId } = params as { id: string; interviewId: string };
  const interview = await prisma.interview.findFirst({ where: { id: interviewId, applicationId: id } });
  if (!interview) throw ApiError.notFound("Interview not found");
  const input = body as z.infer<typeof schema>;
  return prisma.interview.update({ where: { id: interviewId }, data: { result: input.result, score: input.score, remarks: input.remarks, completedAt: input.result === "PENDING" ? null : new Date() } });
});
