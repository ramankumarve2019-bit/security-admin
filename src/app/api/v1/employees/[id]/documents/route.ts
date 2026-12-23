import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { removeStoredFile, saveFile } from "@/lib/storage";
import { fail } from "@/lib/api/response";
import { RATE_LIMITS, rateLimit } from "@/lib/api/rate-limit";
import { writeAuditLog } from "@/lib/audit";

const documentTypes = ["IDENTITY_PROOF", "ADDRESS_PROOF", "POLICE_VERIFICATION", "TRAINING_CERTIFICATE", "MEDICAL_FITNESS", "EXPERIENCE_CERTIFICATE", "OTHER"] as const;

async function permitted(request: Request, permission: string) {
  const rate = rateLimit(`${request.method}:${request.headers.get("x-real-ip") ?? "unknown"}:${new URL(request.url).pathname}`, request.method === "POST" ? RATE_LIMITS.upload : RATE_LIMITS.read);
  if (!rate.allowed) return { response: fail(429, "RATE_LIMITED", "Too many requests. Please try again in a moment.") };
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return { response: fail(401, "UNAUTHENTICATED", "Authentication required") };
  const permissions = await getUserPermissionSet(session.user.id);
  if (!hasPermission(permissions, permission)) return { response: fail(403, "FORBIDDEN", "You do not have permission to perform this action") };
  return { userId: session.user.id };
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await permitted(request, "employees.read");
  if ("response" in access) return access.response;
  const { id } = await context.params;
  const employee = await prisma.employee.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!employee) return fail(404, "NOT_FOUND", "Employee not found");
  const documents = await prisma.employeeDocument.findMany({
    where: { employeeId: id, deletedAt: null }, orderBy: { createdAt: "desc" },
    select: { id: true, documentType: true, status: true, issuedOn: true, expiresOn: true, notes: true, createdAt: true,
      file: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } } },
  });
  return Response.json({ data: documents });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await permitted(request, "employees.update");
  if ("response" in access) return access.response;
  const { id } = await context.params;
  const employee = await prisma.employee.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!employee) return fail(404, "NOT_FOUND", "Employee not found");
  const form = await request.formData();
  const file = form.get("file");
  const type = form.get("documentType");
  if (!(file instanceof File) || typeof type !== "string" || !documentTypes.includes(type as (typeof documentTypes)[number])) {
    return fail(400, "VALIDATION_ERROR", "A file and valid document type are required");
  }
  const stored = await saveFile(file, { category: "EMPLOYEE_DOCUMENT", employeeId: id, uploadedById: access.userId });
  try {
    const doc = await prisma.employeeDocument.create({
    data: { employeeId: id, documentType: type as (typeof documentTypes)[number], fileId: stored.id },
    select: { id: true, documentType: true, status: true, createdAt: true,
      file: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } } },
    });
    await writeAuditLog({ actorId: access.userId, action: "EMPLOYEE_DOCUMENT_UPLOADED", entityType: "EmployeeDocument", entityId: doc.id, summary: "Uploaded a private employee document" });
    return Response.json({ data: doc }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    await removeStoredFile(stored.id).catch(() => undefined);
    throw error;
  }
}
