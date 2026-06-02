import {
  startOfMonth,
  endOfMonth,
  getDaysInMonth,
  getDate,
  format,
  parseISO,
  subMonths,
  addMonths,
} from "date-fns";
import { toZonedTime } from "date-fns-tz";

// `month` is the YYYY-MM-01 date string stored in DB columns like
// budgets.month, monthly_plans.month.
export type MonthDateString = string;

export function nowInTz(timezone: string): Date {
  return toZonedTime(new Date(), timezone);
}

export function monthRange(date: Date): { start: Date; end: Date } {
  return { start: startOfMonth(date), end: endOfMonth(date) };
}

// Format a Date as YYYY-MM-01 — matches `date` columns whose day must be 1.
export function monthKey(date: Date): MonthDateString {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function currentMonthKey(timezone: string): MonthDateString {
  return monthKey(nowInTz(timezone));
}

export function parseMonth(month: MonthDateString): Date {
  return parseISO(month);
}

export function shiftMonth(
  month: MonthDateString,
  delta: number,
): MonthDateString {
  const d = parseISO(month);
  return monthKey(delta >= 0 ? addMonths(d, delta) : subMonths(d, -delta));
}

export function daysInMonthOf(date: Date): number {
  return getDaysInMonth(date);
}

export function dayOfMonth(date: Date): number {
  return getDate(date);
}

// "October 2026" — used in headers and history cards.
export function formatMonthLabel(month: MonthDateString): string {
  return format(parseISO(month), "LLLL yyyy");
}

// "Oct 26" — used in chart axes.
export function formatMonthShort(month: MonthDateString): string {
  return format(parseISO(month), "LLL yy");
}
