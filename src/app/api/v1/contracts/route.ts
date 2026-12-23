import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { parseDate } from "@/lib/validators";

const schema = z.object({ contractNumber: z.string().trim().min(2).max(40), clientId: z.string().uuid(), locationId: z.string().uuid().optional(), title: z.string().trim().min(2).max(180), serviceType: z.enum(["ARMED_GUARD", "UNARMED_GUARD", "SECURITY_OFFICER", "SECURITY_SUPERVISOR", "ARMED_SUPERVISOR", "ESCORT", "EVENT_SECURITY", "GATE_MANAGEMENT", "CUSTOM"]), startDate: z.string().date(), endDate: z.string().date(), requiredGuards: z.number().int().min(0), shiftsPerDay: z.number().int().min(1).max(6).default(1), serviceRatePerGuard: z.number().min(0), billingFrequency: z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "ONE_TIME"]).default("MONTHLY"), paymentTerms: z.enum(["IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60"]).default("NET_30"), status: z.enum(["DRAFT", "PENDING_APPROVAL", "ACTIVE"]).default("DRAFT"), renewalReminderDays: z.number().int().min(1).max(180).default(30), autoRenew: z.boolean().default(false), notes: z.string().trim().max(3000).optional(), shifts: z.array(z.object({ shiftId: z.string().uuid(), slotCount: z.number().int().min(1) })).default([]) });

export const GET = apiRoute({ permission: "contracts.read" }, async () => prisma.contract.findMany({ where: { deletedAt: null }, orderBy: { endDate: "asc" }, include: { client: { select: { id: true, companyName: true } }, location: { select: { id: true, name: true } }, shifts: { include: { shift: { select: { id: true, name: true, startTime: true, endTime: true } } } } } }));

export const POST = apiRoute({ permission: "contracts.create", body: schema, audit: { action: "CONTRACT_CREATED", entityType: "Contract", summary: "Created a client service contract" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  if (input.endDate < input.startDate) throw ApiError.badRequest("Contract end date must be on or after its start date");
  const client = await prisma.client.findFirst({ where: { id: input.clientId, deletedAt: null }, select: { id: true } });
  if (!client) throw ApiError.badRequest("Client does not exist");
  if (input.locationId && !await prisma.clientLocation.findFirst({ where: { id: input.locationId, clientId: input.clientId, deletedAt: null } })) throw ApiError.badRequest("Location must belong to the selected client");
  const { shifts, startDate, endDate, ...data } = input;
  return prisma.contract.create({ data: { ...data, startDate: parseDate(startDate), endDate: parseDate(endDate), shifts: { create: shifts } }, include: { shifts: true } });
});
