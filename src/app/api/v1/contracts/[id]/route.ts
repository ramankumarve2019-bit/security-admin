import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";
import { apiRoute } from "@/lib/api/handler";
import { parseDate } from "@/lib/validators";

const schema = z.object({ contractNumber: z.string().trim().min(2).max(40).optional(), clientId: z.string().uuid().optional(), locationId: z.string().uuid().nullable().optional(), title: z.string().trim().min(2).max(180).optional(), serviceType: z.enum(["ARMED_GUARD", "UNARMED_GUARD", "SECURITY_OFFICER", "SECURITY_SUPERVISOR", "ARMED_SUPERVISOR", "ESCORT", "EVENT_SECURITY", "GATE_MANAGEMENT", "CUSTOM"]).optional(), startDate: z.string().date().optional(), endDate: z.string().date().optional(), requiredGuards: z.number().int().min(0).optional(), shiftsPerDay: z.number().int().min(1).max(6).optional(), serviceRatePerGuard: z.number().min(0).optional(), billingFrequency: z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "ONE_TIME"]).optional(), paymentTerms: z.enum(["IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60"]).optional(), status: z.enum(["DRAFT", "PENDING_APPROVAL", "ACTIVE", "EXPIRED", "TERMINATED"]).optional(), renewalReminderDays: z.number().int().min(1).max(180).optional(), autoRenew: z.boolean().optional(), notes: z.string().trim().max(3000).nullable().optional() }).refine(value => Object.keys(value).length > 0, "Provide contract details to update");

export const PATCH = apiRoute({ permission: "contracts.update", body: schema, audit: { action: "CONTRACT_UPDATED", entityType: "Contract", summary: "Updated a client contract" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const input = body as z.infer<typeof schema>;
  const current = await prisma.contract.findFirst({ where: { id, deletedAt: null }, select: { id: true, clientId: true, locationId: true, startDate: true, endDate: true } });
  if (!current) throw ApiError.notFound("Contract not found");
  const clientId = input.clientId ?? current.clientId;
  const locationId = input.locationId === undefined ? current.locationId : input.locationId;
  const startDate = input.startDate ? parseDate(input.startDate) : current.startDate;
  const endDate = input.endDate ? parseDate(input.endDate) : current.endDate;
  if (endDate < startDate) throw ApiError.badRequest("Contract end date must be on or after its start date");
  if (input.clientId && !await prisma.client.findFirst({ where: { id: clientId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Selected client does not exist");
  if (locationId && !await prisma.clientLocation.findFirst({ where: { id: locationId, clientId, deletedAt: null }, select: { id: true } })) throw ApiError.badRequest("Location must belong to the selected client");
  return prisma.contract.update({ where: { id }, data: { ...input, clientId, locationId, startDate, endDate } });
});

export const DELETE = apiRoute({ permission: "contracts.delete", audit: { action: "CONTRACT_DELETED", entityType: "Contract", summary: "Archived a client contract" } }, async ({ params }) => {
  const { id } = params as { id: string };
  const contract = await prisma.contract.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!contract) throw ApiError.notFound("Contract not found");
  return prisma.contract.update({ where: { id }, data: { deletedAt: new Date(), status: "TERMINATED" }, select: { id: true, deletedAt: true } });
});
