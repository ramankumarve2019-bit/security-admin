import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { readStoredFile } from "@/lib/storage";
import { fail } from "@/lib/api/response";
import { RATE_LIMITS, rateLimit } from "@/lib/api/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function GET(request: Request, context: { params: Promise<{ id: string; documentId: string }> }) {
  const rate = rateLimit(`GET:${request.headers.get("x-real-ip") ?? "unknown"}:${new URL(request.url).pathname}`, RATE_LIMITS.read);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", "Too many requests. Please try again in a moment.");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return fail(401, "UNAUTHENTICATED", "Authentication required");
  const permissions = await getUserPermissionSet(session.user.id);
  if (!hasPermission(permissions, "employees.read")) return fail(403, "FORBIDDEN", "You do not have permission to perform this action");
  const { id, documentId } = await context.params;
  const document = await prisma.employeeDocument.findFirst({
    where: { id: documentId, employeeId: id, deletedAt: null, employee: { deletedAt: null }, file: { deletedAt: null } },
    select: { file: { select: { storageKey: true, originalName: true, mimeType: true } } },
  });
  if (!document) return fail(404, "NOT_FOUND", "Document not found");
  const blob = await readStoredFile(document.file.storageKey);
  await writeAuditLog({ actorId: session.user.id, action: "EMPLOYEE_DOCUMENT_DOWNLOADED", entityType: "EmployeeDocument", entityId: documentId, summary: "Downloaded a private employee document" });
  const safeName = document.file.originalName.replace(/[\r\n"\\]/g, "_");
  return new Response(new Uint8Array(blob), { headers: {
    "Content-Type": document.file.mimeType,
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
