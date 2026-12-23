import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";
import { ApiError } from "@/lib/api/response";

const schema = z.object({ clientId: z.string().uuid(), name: z.string().trim().min(2).max(150), code: z.string().trim().min(2).max(30), address: z.string().trim().min(3).max(500), city: z.string().trim().max(100).optional(), state: z.string().trim().max(100).optional(), pinCode: z.string().trim().max(12).optional(), latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(), contactPersonName: z.string().trim().max(150).optional(), contactNumber: z.string().trim().max(20).optional(), requiredGuards: z.number().int().min(0).default(0), assignedSupervisorId: z.string().uuid().optional(), siteInstructions: z.string().trim().max(3000).optional(), geofenceRadiusMeters: z.number().int().min(10).max(10000).default(100) });

export const GET = apiRoute({ permission: "locations.read" }, async () => prisma.clientLocation.findMany({ where: { deletedAt: null }, orderBy: [{ client: { companyName: "asc" } }, { name: "asc" }], include: { client: { select: { id: true, companyName: true } }, supervisor: { select: { id: true, fullName: true, employeeCode: true } }, _count: { select: { assignments: { where: { status: "ACTIVE", deletedAt: null } } } } } }));

export const POST = apiRoute({ permission: "locations.create", body: schema, audit: { action: "LOCATION_CREATED", entityType: "ClientLocation", summary: "Created a client service location" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  const client = await prisma.client.findFirst({ where: { id: input.clientId, deletedAt: null }, select: { id: true } });
  if (!client) throw ApiError.badRequest("Client does not exist");
  return prisma.clientLocation.create({ data: input });
});
