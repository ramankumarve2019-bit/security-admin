import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";
import { hasPermission } from "@/lib/rbac";

const schema = z.object({ companyName: z.string().trim().min(2).max(180).optional(), businessCategory: z.string().trim().min(2).max(100).optional(), contactPersonName: z.string().trim().min(2).max(150).optional(), contactNumber: z.string().trim().min(7).max(20).optional(), email: z.string().email().optional().or(z.literal("")), gstNumber: z.string().trim().max(30).optional(), billingAddress: z.string().trim().max(500).optional(), businessAddress: z.string().trim().max(500).optional(), city: z.string().trim().max(100).optional(), state: z.string().trim().max(100).optional(), pinCode: z.string().trim().max(12).optional(), status: z.enum(["ACTIVE", "INACTIVE", "PROSPECT"]).optional(), notes: z.string().trim().max(2000).optional() });

export const GET = apiRoute({ permission: "clients.read" }, async ({ params, permissions }) => {
  const { id } = params as { id: string };
  const client = await prisma.client.findFirst({ where: { id, deletedAt: null }, include: { contacts: true, locations: { where: { deletedAt: null } }, contracts: { where: { deletedAt: null }, orderBy: { endDate: "asc" } }, assignments: { where: { deletedAt: null, status: "ACTIVE" }, include: { employee: { select: { id: true, employeeCode: true, fullName: true, designation: true } }, location: true, shift: true } } } });
  if (!client) throw ApiError.notFound("Client not found");
  const [invoices, payments] = await Promise.all([
    hasPermission(permissions, "invoices.read") ? prisma.invoice.findMany({ where: { clientId: id, deletedAt: null }, orderBy: { issueDate: "desc" }, take: 20 }) : Promise.resolve(undefined),
    hasPermission(permissions, "payments.read") ? prisma.payment.findMany({ where: { clientId: id }, orderBy: { paymentDate: "desc" }, take: 20 }) : Promise.resolve(undefined),
  ]);
  return { ...client, ...(invoices ? { invoices } : {}), ...(payments ? { payments } : {}) };
});

export const PATCH = apiRoute({ permission: "clients.update", body: schema, audit: { action: "CLIENT_UPDATED", entityType: "Client", summary: "Updated a client company" } }, async ({ params, body }) => {
  const { id } = params as { id: string };
  const data = body as z.infer<typeof schema>;
  const exists = await prisma.client.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!exists) throw ApiError.notFound("Client not found");
  return prisma.client.update({ where: { id }, data: { ...data, ...(data.email !== undefined ? { email: data.email || null } : {}) } });
});

export const DELETE = apiRoute({ permission: "clients.update", audit: { action: "CLIENT_DELETED", entityType: "Client", summary: "Archived a client company" } }, async ({ params }) => {
  const { id } = params as { id: string };
  const client = await prisma.client.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!client) throw ApiError.notFound("Client not found");
  return prisma.client.update({ where: { id }, data: { deletedAt: new Date(), status: "INACTIVE" }, select: { id: true, deletedAt: true } });
});
