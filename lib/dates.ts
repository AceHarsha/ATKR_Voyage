const LOCAL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export function isValidLocalDate(value: string): boolean {
  if (!LOCAL_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || typeof timeZone !== 'string') return false;
  try {
    Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getLocalDateString(
  date: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getLocalTimeDisplay(
  date: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortLocalDate(localDate: string): string {
  if (!isValidLocalDate(localDate)) return localDate;
  const [y, m, d] = localDate.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  }).format(utc);
}

export function addDaysToLocalDate(localDate: string, days: number): string {
  if (!isValidLocalDate(localDate)) {
    throw new Error(`Invalid local date: ${localDate}`);
  }
  const [y, m, d] = localDate.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffLocalDates(startDate: string, endDate: string): number {
  const [y1, m1, d1] = startDate.split('-').map(Number);
  const [y2, m2, d2] = endDate.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

export function listLocalDatesInRange(startDate: string, endDate: string): string[] {
  if (startDate > endDate) return [];
  const totalDays = diffLocalDates(startDate, endDate);
  const result: string[] = [];
  for (let i = 0; i <= totalDays; i += 1) {
    result.push(addDaysToLocalDate(startDate, i));
  }
  return result;
}

/**
 * Returns 0 for Monday through 6 for Sunday.
 */
export function getWeekdayMondayFirst(localDate: string): number {
  if (!isValidLocalDate(localDate)) return 0;
  const [y, m, d] = localDate.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun .. 6 Sat
  return (utcDay + 6) % 7;
}

export function getMondayOfWeek(localDate: string): string {
  const offset = getWeekdayMondayFirst(localDate);
  return addDaysToLocalDate(localDate, -offset);
}

export function getWeekDates(localDate: string): string[] {
  const monday = getMondayOfWeek(localDate);
  return Array.from({ length: 7 }, (_, i) => addDaysToLocalDate(monday, i));
}

export function getMonthDays(year: number, month1Based: number): string[] {
  const firstDay = `${year}-${String(month1Based).padStart(2, '0')}-01`;
  const nextMonthUtc = new Date(Date.UTC(year, month1Based, 0));
  const daysInMonth = nextMonthUtc.getUTCDate();
  return Array.from({ length: daysInMonth }, (_, idx) =>
    addDaysToLocalDate(firstDay, idx)
  );
}

export interface CalendarCell {
  localDate: string;
  inCurrentMonth: boolean;
}

export function getMonthGridDates(year: number, month1Based: number): CalendarCell[] {
  const firstOfMonth = `${year}-${String(month1Based).padStart(2, '0')}-01`;
  const leading = getWeekdayMondayFirst(firstOfMonth);
  const monthDays = getMonthDays(year, month1Based);
  const cells: CalendarCell[] = [];

  for (let i = leading; i > 0; i -= 1) {
    cells.push({
      localDate: addDaysToLocalDate(firstOfMonth, -i),
      inCurrentMonth: false,
    });
  }

  for (const d of monthDays) {
    cells.push({ localDate: d, inCurrentMonth: true });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  const lastDay = monthDays[monthDays.length - 1];
  for (let i = 1; i <= trailing; i += 1) {
    cells.push({
      localDate: addDaysToLocalDate(lastDay, i),
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function getTimezonesList(): string[] {
  const common = [
    'Asia/Kolkata',
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Berlin',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
  ];
  try {
    if (typeof Intl !== 'undefined' && 'supportedValuesOf' in Intl) {
      const supported = (
        Intl as unknown as { supportedValuesOf: (k: string) => string[] }
      ).supportedValuesOf('timeZone');
      const set = new Set([DEFAULT_TIMEZONE, ...supported]);
      return Array.from(set);
    }
  } catch {
    // Fallback to common list
  }
  return common;
}
