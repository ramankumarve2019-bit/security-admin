import { addDays, fromCompanyDateTime, startOfDay, toDateKey } from "@/lib/dates";

export type ShiftLike = {
  startTime: string;
  endTime: string;
  crossesMidnight?: boolean;
  durationHours?: unknown;
};

/** Parses an `HH:mm` string into minutes since midnight. */
export function parseTime(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function formatTimeFromMinutes(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/**
 * Duration of a shift in minutes. Overnight shifts (e.g. 22:00 → 06:00)
 * are measured across the calendar boundary.
 */
export function shiftDurationMinutes(shift: ShiftLike): number {
  const start = parseTime(shift.startTime);
  const end = parseTime(shift.endTime);
  const span = (end - start + 1440) % 1440;
  return span === 0 && start !== end ? 1440 : span;
}

export function isOvernightShift(shift: ShiftLike): boolean {
  return parseTime(shift.endTime) <= parseTime(shift.startTime);
}

/**
 * Resolves the duty date for a check-in.
 *
 * For a night shift starting at 22:00, a guard who checks in at 23:30 is on
 * duty for the calendar day the shift started, and a guard who checks in at
 * 02:00 (technically the next calendar day) still belongs to the previous
 * day's night shift.
 */
export function resolveDutyDate(
  shift: ShiftLike | null | undefined,
  checkIn: Date,
): Date {
  if (!shift) return startOfDay(checkIn);

  const startMinutes = parseTime(shift.startTime);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(checkIn);
  const checkMinutes = Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60
    + Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  const overnight = isOvernightShift(shift);

  if (overnight && checkMinutes < startMinutes) {
    return startOfDay(addDays(toDateKey(checkIn), -1));
  }

  return startOfDay(checkIn);
}

/**
 * Start and end instants of a shift for a given duty date.
 */
export function shiftWindow(
  shift: ShiftLike,
  dutyDate: Date,
): { start: Date; end: Date } {
  const key = toDateKey(dutyDate);
  const start = fromCompanyDateTime(key, shift.startTime);
  const end = fromCompanyDateTime(key, shift.endTime);
  if (end <= start) {
    return { start, end: new Date(end.getTime() + 24 * 60 * 60 * 1000) };
  }
  return { start, end };
}

/** Worked minutes between two instants, minus the unpaid break (if any). */
export function workedMinutes(
  checkIn: Date | null,
  checkOut: Date | null,
): number {
  if (!checkIn || !checkOut) return 0;
  const diff = checkOut.getTime() - checkIn.getTime();
  if (diff <= 0) return 0;
  return Math.floor(diff / 60000);
}

/** Total working days in a month (Monday–Saturday). */
export function workingDaysInMonth(month: Date): number {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  let working = 0;
  for (let day = 1; day <= days; day += 1) {
    const weekday = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
    if (weekday !== 0) working += 1;
  }
  return working;
}
