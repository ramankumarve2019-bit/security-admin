import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ name: z.string().trim().min(2).max(100), description: z.string().trim().max(500).optional() });

export const POST = apiRoute({ permission: "roles.create", body: schema, audit: { action: "ROLE_CREATED", entityType: "Role", summary: "Created a back-office role" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  return prisma.role.create({ data: { name: input.name, description: input.description || null, isSystem: false } });
});
