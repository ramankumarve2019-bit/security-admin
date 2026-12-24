import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ complainantName: z.string().trim().min(2).max(150), complainantContact: z.string().trim().max(100).optional(), category: z.enum(["SERVICE_QUALITY", "MISCONDUCT", "BILLING", "SAFETY", "ATTENDANCE", "OTHER"]).default("OTHER"), description: z.string().trim().min(5).max(5000), clientId: z.string().uuid().optional().or(z.literal("")), locationId: z.string().uuid().optional().or(z.literal("")) });
export const POST = apiRoute({ permission: "complaints.create", body: schema, audit: { action: "COMPLAINT_CREATED", entityType: "Complaint", summary: "Recorded a client complaint" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  if (input.locationId && !await prisma.clientLocation.findFirst({ where: { id: input.locationId, ...(input.clientId ? { clientId: input.clientId } : {}), deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Select a valid location for the selected client");
  return prisma.complaint.create({ data: { referenceNumber: `CMP-${Date.now().toString(36).toUpperCase()}`, complainantName: input.complainantName, complainantContact: input.complainantContact || null, category: input.category, description: input.description, clientId: input.clientId || null, locationId: input.locationId || null } });
});
