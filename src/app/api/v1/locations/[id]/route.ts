import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ clientId: z.string().uuid().optional(), name: z.string().trim().min(2).max(150).optional(), code: z.string().trim().min(2).max(30).optional(), address: z.string().trim().min(3).max(500).optional(), city: z.string().trim().max(100).nullable().optional(), state: z.string().trim().max(100).nullable().optional(), pinCode: z.string().trim().max(12).nullable().optional(), latitude: z.number().min(-90).max(90).nullable().optional(), longitude: z.number().min(-180).max(180).nullable().optional(), contactPersonName: z.string().trim().max(150).nullable().optional(), contactNumber: z.string().trim().max(20).nullable().optional(), requiredGuards: z.number().int().min(0).optional(), assignedSupervisorId: z.string().uuid().nullable().optional(), siteInstructions: z.string().trim().max(3000).nullable().optional(), geofenceRadiusMeters: z.number().int().min(10).max(10000).optional(), status: z.enum(["ACTIVE", "INACTIVE"]).optional() }).refine(value => Object.keys(value).length > 0, "Provide location details to update");

export const PATCH = apiRoute({ permission: "locations.update", body: schema, audit: { action: "LOCATION_UPDATED", entityType: "ClientLocation", summary: "Updated a client location" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  const current = await prisma.clientLocation.findFirst({ where: { id, deletedAt: null }, select: { id: true, clientId: true } });
  if (!current) throw ApiError.notFound("Location not found");
  const clientId = input.clientId ?? current.clientId;
  if (input.clientId && !await prisma.client.findFirst({ where: { id: input.clientId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected client does not exist");
  if (input.assignedSupervisorId && !await prisma.employee.findFirst({ where: { id: input.assignedSupervisorId, status: "ACTIVE", deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected supervisor is not active");
  return prisma.clientLocation.update({ where: { id }, data: { ...input, clientId } });
});

export const DELETE = apiRoute({ permission: "locations.delete", audit: { action: "LOCATION_DELETED", entityType: "ClientLocation", summary: "Archived a client location" } }, async ({ params }) => {
  const { id } = params as { id: string };
  const location = await prisma.clientLocation.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!location) throw ApiError.notFound("Location not found");
  return prisma.clientLocation.update({ where: { id }, data: { deletedAt: new Date(), status: "INACTIVE" }, select: { id: true, deletedAt: true } });
});
