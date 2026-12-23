import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FileCategory, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/response";

const DEFAULT_UPLOAD_DIR = "storage/uploads";

/** Absolute path where private uploads are stored. */
export const UPLOAD_ROOT = path.resolve(
  process.cwd(),
  process.env.UPLOAD_DIR?.trim() || DEFAULT_UPLOAD_DIR,
);

export const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE ?? 5 * 1024 * 1024);

/**
 * Hard guard: private documents must never live inside `public/`, because
 * anything under `public/` is served without authentication.
 */
const publicRoot = path.resolve(process.cwd(), "public");
const pathFromPublic = path.relative(publicRoot, UPLOAD_ROOT);
if (pathFromPublic === "" || (!pathFromPublic.startsWith("..") && !path.isAbsolute(pathFromPublic))) {
  throw new Error(
    "UPLOAD_DIR must not point inside the public/ directory. Private documents are served through authenticated API routes only.",
  );
}

const MIME_ALLOW_LIST: Record<FileCategory, string[]> = {
  EMPLOYEE_PHOTO: ["image/jpeg", "image/png", "image/webp"],
  EMPLOYEE_DOCUMENT: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
  APPLICANT_DOCUMENT: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
  CLIENT_AGREEMENT: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
  INCIDENT_EVIDENCE: ["application/pdf", "image/jpeg", "image/png", "image/webp", "video/mp4"],
  ATTENDANCE_SELFIE: ["image/jpeg", "image/png", "image/webp"],
  INVOICE_PDF: ["application/pdf"],
  PAYSLIP_PDF: ["application/pdf"],
  OTHER: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

export const ALLOWED_MIME_TYPES = MIME_ALLOW_LIST;

function extensionFor(mimeType: string, originalName: string) {
  const fromName = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, "");
  if (fromName && fromName.length <= 6) return fromName;
  const map: Record<string, string> = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "video/mp4": ".mp4",
    "text/plain": ".txt",
  };
  return map[mimeType] ?? ".bin";
}

export type SaveFileInput = {
  category: FileCategory;
  uploadedById?: string | null;
  employeeId?: string | null;
  applicationId?: string | null;
  clientId?: string | null;
  incidentId?: string | null;
  payrollId?: string | null;
  invoiceId?: string | null;
};

export type StoredFile = {
  id: string;
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

/**
 * Validates and persists an uploaded file into private storage.
 */
export async function saveFile(
  file: File,
  input: SaveFileInput,
): Promise<StoredFile> {
  if (file.size <= 0) {
    throw ApiError.badRequest("The uploaded file is empty");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw ApiError.badRequest(
      `File exceeds the ${Math.floor(MAX_FILE_SIZE / (1024 * 1024))} MB upload limit`,
    );
  }

  const allowed = MIME_ALLOW_LIST[input.category] ?? MIME_ALLOW_LIST.OTHER;
  if (!allowed.includes(file.type)) {
    throw ApiError.badRequest(
      `Unsupported file type "${file.type || "unknown"}" for ${input.category.toLowerCase().replace(/_/g, " ")}`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const signatureMatches: Record<string, boolean> = {
    "application/pdf": buffer.subarray(0, 5).toString("ascii") === "%PDF-",
    "image/jpeg": buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
    "image/png": buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/webp": buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP",
    "video/mp4": buffer.subarray(4, 8).toString("ascii") === "ftyp",
    "application/msword": buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": buffer.subarray(0, 4).toString("ascii") === "PK\u0003\u0004",
    "text/plain": !buffer.includes(0),
  };
  if (!signatureMatches[file.type]) {
    throw ApiError.badRequest("The uploaded file content does not match its declared file type");
  }
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const storageKey = `${input.category.toLowerCase()}/${new Date()
    .toISOString()
    .slice(0, 10)}/${randomUUID()}${extensionFor(file.type, file.name)}`;

  const absolutePath = path.join(UPLOAD_ROOT, storageKey);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer);

  let record;
  try {
    record = await prisma.fileUpload.create({
    data: {
      category: input.category,
      visibility: "PRIVATE",
      storageKey,
      originalName: file.name || storageKey.split("/").pop()!,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      checksum,
      uploadedById: input.uploadedById ?? null,
      employeeId: input.employeeId ?? null,
      applicationId: input.applicationId ?? null,
      clientId: input.clientId ?? null,
      incidentId: input.incidentId ?? null,
      payrollId: input.payrollId ?? null,
      invoiceId: input.invoiceId ?? null,
    },
    });
  } catch (error) {
    await unlink(absolutePath).catch(() => undefined);
    throw error;
  }

  return {
    id: record.id,
    storageKey: record.storageKey,
    originalName: record.originalName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
  };
}

/** Reads a stored file from private storage. */
export async function readStoredFile(storageKey: string): Promise<Buffer> {
  const absolutePath = path.resolve(UPLOAD_ROOT, storageKey);
  const relativePath = path.relative(UPLOAD_ROOT, absolutePath);
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw ApiError.badRequest("Invalid file reference");
  }
  try {
    return await readFile(absolutePath);
  } catch {
    throw ApiError.notFound("The stored file could not be found");
  }
}

/** Removes a file from storage and soft-deletes its metadata row. */
export async function removeStoredFile(id: string): Promise<void> {
  const record = await prisma.fileUpload.findUnique({
    where: { id },
    select: { id: true, storageKey: true },
  });
  if (!record) return;

  const absolutePath = path.resolve(UPLOAD_ROOT, record.storageKey);
  const relativePath = path.relative(UPLOAD_ROOT, absolutePath);
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw ApiError.badRequest("Invalid file reference");
  }
  try {
    await unlink(absolutePath);
  } catch {
    // The blob may already be gone; the metadata row is still cleaned up.
  }

  await prisma.fileUpload.update({
    where: { id: record.id },
    data: { deletedAt: new Date() },
  });
}

export type FileUploadWhere = Prisma.FileUploadWhereInput;
