import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api/handler";

const schema = z.object({ key: z.string().trim().min(3).max(120).regex(/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/), module: z.string().trim().min(2).max(60).regex(/^[a-z][a-z0-9-]*$/), action: z.string().trim().min(2).max(40).regex(/^[a-z][a-z0-9-]*$/), description: z.string().trim().max(300).optional() }).refine(value => value.key === `${value.module}.${value.action}`, "Permission key must match module.action");

export const POST = apiRoute({ permission: "permissions.create", body: schema, audit: { action: "PERMISSION_CREATED", entityType: "Permission", summary: "Created a permission" } }, async ({ body }) => {
  const input = body as z.infer<typeof schema>;
  return prisma.permission.create({ data: { ...input, description: input.description || null } });
});
