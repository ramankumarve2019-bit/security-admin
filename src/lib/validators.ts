import { z } from "zod";

export const uuidSchema = z.string().uuid("Must be a valid identifier");

export const optionalUuid = z.union([z.literal(""), z.string().uuid()]).optional();

/** `YYYY-MM-DD` calendar date. */
export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date in YYYY-MM-DD format")
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

export const optionalDateString = z.union([z.literal(""), dateStringSchema]).optional();

export const dateTimeStringSchema = z
  .string()
  .datetime({ offset: true, message: "Must be an ISO 8601 timestamp" });

export const phoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number is too short")
  .max(20, "Phone number is too long")
  .regex(/^[+]?[\d\s()-]+$/, "Phone number contains invalid characters");

export const optionalPhoneSchema = z.union([z.literal(""), phoneSchema]).optional();

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .max(254)
  .optional()
  .or(z.literal(""));

export const pinCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "PIN code must be 6 digits")
  .optional()
  .or(z.literal(""));

export const nonEmptyText = (label: string, max = 200) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const optionalText = (max = 200) =>
  z.union([z.literal(""), z.string().trim().max(max)]).optional();

export const decimalSchema = z.coerce
  .number()
  .finite("Must be a number")
  .min(0, "Cannot be negative");

export const latitudeSchema = z.coerce
  .number()
  .min(-90)
  .max(90)
  .optional()
  .or(z.literal("").transform(() => undefined));

export const longitudeSchema = z.coerce
  .number()
  .min(-180)
  .max(180)
  .optional()
  .or(z.literal("").transform(() => undefined));

export const timeStringSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be a time in HH:mm format");

export const idListSchema = z.array(z.string().uuid()).max(200);

/** Standard list query schema shared by every collection endpoint. */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
  search: z.string().trim().max(120).optional(),
  sort: z.string().trim().max(60).optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const idParamSchema = z.object({ id: uuidSchema });

/** Converts a validated date string into a UTC-midnight Date. */
export function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Converts a Date into a `YYYY-MM-DD` string. */
export function formatDateParam(value: Date): string {
  return value.toISOString().slice(0, 10);
}
