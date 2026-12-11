// Calendar dates and SSR fallbacks are rendered in US Eastern time so static
// HTML is deterministic across builds. Visitor-facing update timestamps swap to
// the user's local time zone on the client via formatLocalDateTime().
// Kept free of hooks so server components can use it too.
export const TIME_ZONE = "America/New_York";

// "Jul 4, 2026": a numeric "7/4/2026" reads as 7 April outside the US.
export function formatDate(value: string | number | Date) {
  return new Date(value).toLocaleDateString("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * A snapshot's calendar day ("2026-10-08") in the same format as formatDate().
 * Parsed as midnight UTC, the day would show as the evening before in US
 * Eastern time, so it is read at noon, where both zones agree.
 */
export function formatDay(day: string) {
  return formatDate(`${day}T12:00:00Z`);
}

/** A month key ("2017-06") as "Jun 2017": formatDate()'s style, without the day. */
export function formatMonth(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
  });
}

function formatDateTimeInZone(value: string | number | Date, timeZone?: string) {
  return new Date(value).toLocaleString("en-US", {
    ...(timeZone ? { timeZone } : {}),
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  });
}

/** 24-hour date and time in the fixed reference zone (used in static HTML). */
export function formatDateTime(value: string | number | Date) {
  return formatDateTimeInZone(value, TIME_ZONE);
}

/** 24-hour date and time in the visitor's local time zone (client-side only). */
export function formatLocalDateTime(value: string | number | Date) {
  return formatDateTimeInZone(value);
}

const compactFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** 7,712 → "7.7K", for counts that only need to be read at a glance. */
export function compactNumber(value: number) {
  return compactFormat.format(value);
}

/**
 * How long ago a date was, in the short form the lists use: "today",
 * "yesterday", "3 days ago", "2 wk ago", "1 mo ago", "2 yr ago". Pair it with
 * the exact formatDate() value (in a <time title>) wherever it is shown.
 */
export function relativeTime(value: string | number | Date, now: number = Date.now()) {
  const days = Math.max(0, Math.floor((now - new Date(value).getTime()) / (1000 * 3600 * 24)));

  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} yr ago`;
}
