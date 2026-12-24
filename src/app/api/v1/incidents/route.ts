import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ title: z.string().trim().min(3).max(180), description: z.string().trim().min(5).max(5000), severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"), occurredAt: z.string().datetime(), clientId: z.string().uuid().optional().or(z.literal("")), locationId: z.string().uuid().optional().or(z.literal("")) });
export const POST = apiRoute({ permission: "incidents.create", body: schema, audit: { action: "INCIDENT_CREATED", entityType: "Incident", summary: "Recorded an incident" } }, async ({ body, user }) => {
  const input = body as z.infer<typeof schema>;
  if (input.locationId && !await prisma.clientLocation.findFirst({ where: { id: input.locationId, ...(input.clientId ? { clientId: input.clientId } : {}), deletedAt: null }, select: { id: true, clientId: true } })) throw ApiError.badRequest("Select a valid location for the selected client");
  const clientId = input.clientId || null;
  const locationId = input.locationId || null;
  if (clientId && !await prisma.client.findFirst({ where: { id: clientId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected client does not exist");
  return prisma.incident.create({ data: { referenceNumber: `INC-${Date.now().toString(36).toUpperCase()}`, title: input.title, description: input.description, severity: input.severity, occurredAt: new Date(input.occurredAt), clientId, locationId, reportedById: user.id } });
});
