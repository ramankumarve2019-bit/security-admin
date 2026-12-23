export const COMPANY_TIMEZONE = "Asia/Kolkata";
export const COMPANY_CURRENCY = "INR";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: COMPANY_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: COMPANY_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: COMPANY_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

/** Calendar day (YYYY-MM-DD) of an instant in the company timezone. */
export function toDateKey(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: COMPANY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

/** Midnight (company timezone) of the given calendar day, as a UTC instant. */
export function startOfDay(date: Date | string): Date {
  const key = toDateKey(date);
  return new Date(`${key}T00:00:00.000Z`);
}

export function endOfDay(date: Date | string): Date {
  const key = toDateKey(date);
  return new Date(`${key}T23:59:59.999Z`);
}

/** Builds a UTC instant for a company-timezone wall-clock date/time. */
export function fromCompanyDateTime(
  dateKey: string,
  time: string,
): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  // IST is UTC+05:30 with no daylight saving.
  const utcMillis =
    Date.UTC(year!, month! - 1, day!, hour ?? 0, minute ?? 0) - 5.5 * 60 * 60 * 1000;
  return new Date(utcMillis);
}

export function addDays(date: Date | string, days: number): Date {
  const value = typeof date === "string" ? new Date(date) : new Date(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value;
}

export function diffDays(from: Date | string, to: Date | string): number {
  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/** Inclusive list of calendar days between two dates. */
export function eachDay(from: Date | string, to: Date | string): Date[] {
  const start = startOfDay(from);
  const end = startOfDay(to);
  const days: Date[] = [];
  for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
    days.push(cursor);
  }
  return days;
}

export function startOfMonth(date: Date | string): Date {
  const value = typeof date === "string" ? new Date(date) : new Date(date);
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), 1));
}

export function endOfMonth(date: Date | string): Date {
  const value = typeof date === "string" ? new Date(date) : new Date(date);
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0));
}

/** `YYYY-MM` key used to group monthly metrics. */
export function monthKey(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : new Date(date);
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return DATE_FORMATTER.format(value);
}

export function formatDateTime(
  date: Date | string | null | undefined,
): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return DATE_TIME_FORMATTER.format(value);
}

export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return TIME_FORMATTER.format(value);
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currency = COMPANY_CURRENCY,
): string {
  const value = Number(amount ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN").format(Number.isFinite(numeric) ? numeric : 0);
}

/** Last `count` month keys ending at the given date (oldest first). */
export function recentMonthKeys(count: number, from: Date): string[] {
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const cursor = new Date(
      Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - offset, 1),
    );
    keys.push(monthKey(cursor));
  }
  return keys;
}
