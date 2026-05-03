import type { HourFormat } from "../types";

/**
 * Detect the user's preferred hour format from their locale.
 * Falls back to 12h if the Intl API is unavailable.
 *
 * Strategy: format a known time (13:00) and check if the output
 * contains "1 PM" (12h) or "13" (24h).
 */
export function detectHourFormat(): HourFormat {
  try {
    const date = new Date(2000, 0, 1, 13, 0, 0);
    const formatted = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
    }).format(date);
    // 24h locales produce "13", 12h locales produce "1 PM" or "1 p.m." etc.
    return /13/.test(formatted) ? 24 : 12;
  } catch {
    return 12;
  }
}

/**
 * Format a TimeValue using the browser's locale for display hints.
 * Useful for placeholder text.
 */
export function getLocalePlaceholder(hourFormat: HourFormat): string {
  return hourFormat === 12 ? "hh:mm AM" : "hh:mm";
}
