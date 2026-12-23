import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ companyName: z.string().trim().min(2).max(180), businessCategory: z.string().trim().min(2).max(100), contactPersonName: z.string().trim().min(2).max(150), contactNumber: z.string().trim().min(7).max(20), email: z.string().email().optional().or(z.literal("")), gstNumber: z.string().trim().max(30).optional(), billingAddress: z.string().trim().max(500).optional(), businessAddress: z.string().trim().max(500).optional(), city: z.string().trim().max(100).optional(), state: z.string().trim().max(100).optional(), pinCode: z.string().trim().max(12).optional(), status: z.enum(["ACTIVE", "INACTIVE", "PROSPECT"]).default("ACTIVE"), notes: z.string().trim().max(2000).optional() });

export const GET = apiRoute({ permission: "clients.read" }, async () => prisma.client.findMany({ where: { deletedAt: null }, orderBy: { companyName: "asc" }, include: { _count: { select: { locations: true, contracts: true, assignments: true, invoices: true } } } }));

export const POST = apiRoute({ permission: "clients.create", body: schema, audit: { action: "CLIENT_CREATED", entityType: "Client", summary: "Created a client company" } }, async ({ body }) => {
  const data = body as z.infer<typeof schema>;
  const code = `CL-${Date.now().toString(36).toUpperCase()}`;
  return prisma.client.create({ data: { ...data, email: data.email || null, code } });
});
