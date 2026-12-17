// Delivery-date rules, shared by the order form (date picker + validation),
// the order function and mirrored in place_order() in supabase/schema.sql.
// All dates are "YYYY-MM-DD" calendar days in Toronto time, wherever the customer is.

export const DELIVERY_TIME_ZONE = "America/Toronto";
/** Earliest delivery: this many days after today (Toronto time). */
export const MIN_LEAD_DAYS = 1;
/** Latest delivery: this many days after today (Toronto time). */
export const MAX_LEAD_DAYS = 30;

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in Toronto as YYYY-MM-DD. */
export function torontoToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DELIVERY_TIME_ZONE }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** True for a real calendar date in YYYY-MM-DD form (rejects e.g. 2030-02-31). */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** The range of dates a customer can choose, inclusive. */
export function deliveryWindow(now: Date = new Date()): { earliest: string; latest: string } {
  const today = torontoToday(now);
  return { earliest: addDays(today, MIN_LEAD_DAYS), latest: addDays(today, MAX_LEAD_DAYS) };
}

export function isInDeliveryWindow(isoDate: string, now: Date = new Date()): boolean {
  const { earliest, latest } = deliveryWindow(now);
  return isoDate >= earliest && isoDate <= latest;
}

export const DELIVERY_WINDOW_MESSAGE = "Please choose a delivery date between tomorrow and the next 30 days.";
