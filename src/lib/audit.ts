import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export type AuditInput = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary?: string;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(input: AuditInput) {
  try {
    let ipAddress: string | undefined;
    let userAgent: string | undefined;

    try {
      const headerList = await headers();
      ipAddress =
        headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        headerList.get("x-real-ip") ??
        undefined;
      userAgent = headerList.get("user-agent") ?? undefined;
    } catch {
      // headers() is unavailable outside of a request scope (e.g. scripts).
    }

    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary ?? null,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
        metadata: (input.metadata ?? undefined) as never,
      },
    });
  } catch (error) {
    // Auditing must never break the business operation.
    console.error("Failed to write audit log", error);
  }
}
