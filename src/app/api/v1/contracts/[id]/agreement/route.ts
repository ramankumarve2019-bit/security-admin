import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserPermissionSet, hasPermission } from "@/lib/rbac";
import { readStoredFile, removeStoredFile, saveFile } from "@/lib/storage";
import { fail } from "@/lib/api/response";
import { RATE_LIMITS, rateLimit } from "@/lib/api/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const rate = rateLimit(`GET:${request.headers.get("x-real-ip") ?? "unknown"}:${new URL(request.url).pathname}`, RATE_LIMITS.read);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", "Too many requests. Please try again in a moment.");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return fail(401, "UNAUTHENTICATED", "Authentication required");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "contracts.read")) return fail(403, "FORBIDDEN", "You do not have permission to view contracts");
  const { id } = await context.params;
  const contract = await prisma.contract.findFirst({ where: { id, deletedAt: null }, select: { agreementFileId: true, clientId: true } });
  if (!contract?.agreementFileId) return fail(404, "NOT_FOUND", "No agreement is attached to this contract");
  const file = await prisma.fileUpload.findFirst({ where: { id: contract.agreementFileId, clientId: contract.clientId, category: "CLIENT_AGREEMENT", deletedAt: null }, select: { storageKey: true, originalName: true, mimeType: true } });
  if (!file) return fail(404, "NOT_FOUND", "Contract agreement not found");
  const blob = await readStoredFile(file.storageKey);
  const download = new URL(request.url).searchParams.get("download") === "1";
  await writeAuditLog({ actorId: session.user.id, action: download ? "CONTRACT_AGREEMENT_DOWNLOADED" : "CONTRACT_AGREEMENT_VIEWED", entityType: "Contract", entityId: id, summary: download ? "Downloaded a contract agreement" : "Viewed a contract agreement" });
  const safeName = file.originalName.replace(/[\r\n"\\]/g, "_");
  return new Response(new Uint8Array(blob), { headers: {
    "Content-Type": file.mimeType,
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const rate = rateLimit(`POST:${request.headers.get("x-real-ip") ?? "unknown"}:${new URL(request.url).pathname}`, RATE_LIMITS.upload);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", "Too many requests. Please try again in a moment.");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return fail(401, "UNAUTHENTICATED", "Authentication required");
  if (!hasPermission(await getUserPermissionSet(session.user.id), "contracts.update")) return fail(403, "FORBIDDEN", "You do not have permission to update contracts");
  const { id } = await context.params;
  const contract = await prisma.contract.findFirst({ where: { id, deletedAt: null }, select: { id: true, clientId: true, agreementFileId: true } });
  if (!contract) return fail(404, "NOT_FOUND", "Contract not found");
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail(400, "VALIDATION_ERROR", "Choose a PDF or image agreement to upload");
  const stored = await saveFile(file, { category: "CLIENT_AGREEMENT", clientId: contract.clientId, uploadedById: session.user.id });
  try {
    await prisma.contract.update({ where: { id }, data: { agreementFileId: stored.id } });
    if (contract.agreementFileId) await removeStoredFile(contract.agreementFileId).catch(() => undefined);
    await writeAuditLog({ actorId: session.user.id, action: "CONTRACT_AGREEMENT_UPLOADED", entityType: "Contract", entityId: id, summary: "Uploaded a contract agreement" });
    return Response.json({ data: { id: stored.id, originalName: stored.originalName } }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    await removeStoredFile(stored.id).catch(() => undefined);
    throw error;
  }
}
