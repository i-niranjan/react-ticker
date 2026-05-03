import type { TimeValue, HourFormat, Period } from "../types";

export const DEFAULT_VALUE: TimeValue = { hours: 0, minutes: 0 };

/**
 * Convert a 24h hours value to 12h display hours (1–12).
 * Midnight (0) and noon (12) both display as 12.
 */
export function to12Hour(hours24: number): number {
  const h = hours24 % 12;
  return h === 0 ? 12 : h;
}

/**
 * Convert 12h hours + period back to 24h canonical form (0–23).
 */
export function to24Hour(hours12: number, period: Period): number {
  if (period === "AM") {
    return hours12 === 12 ? 0 : hours12;
  } else {
    return hours12 === 12 ? 12 : hours12 + 12;
  }
}

/**
 * Derive the AM/PM period from a 24h hours value.
 */
export function getPeriod(hours24: number): Period {
  return hours24 < 12 ? "AM" : "PM";
}

// ─── Formatting ───────────────────────────────────────────────────────────────

/**
 * Pad a number to 2 digits.
 */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Format a TimeValue into a display string.
 *
 * 12h: "08:30 AM" | "08:30:45 AM"
 * 24h: "20:30"    | "20:30:45"
 */
export function formatTime(
  value: TimeValue,
  hourFormat: HourFormat = 12,
): string {
  const showSeconds = value.seconds !== undefined;
  if (hourFormat === 12) {
    const h = to12Hour(value.hours);
    const period = getPeriod(value.hours);
    const base = `${pad(h)}:${pad(value.minutes)}`;
    return showSeconds
      ? `${base}:${pad(value.seconds!)} ${period}`
      : `${base} ${period}`;
  } else {
    const base = `${pad(value.hours)}:${pad(value.minutes)}`;
    return showSeconds ? `${base}:${pad(value.seconds!)}` : base;
  }
}

/**
 * Parse a "HH:MM" or "HH:MM:SS" string (24h) into a TimeValue.
 * Returns null if the string is invalid.
 */
export function parseTimeString(str: string): TimeValue | null {
  const parts = str.trim().split(":").map(Number);

  if (parts.length < 2 || parts.length > 3) return null;
  if (parts.some(isNaN)) return null;

  const [hours, minutes, seconds] = parts as [number, number, number?];
  if (hours < 0 || hours > 23) return null;
  if (minutes < 0 || minutes > 59) return null;
  if (seconds !== undefined && (seconds < 0 || seconds > 59)) return null;
  return { hours, minutes, ...(seconds !== undefined ? { seconds } : {}) };
}

// ─── Comparison ───────────────────────────────────────────────────────────────

/**
 * Convert TimeValue to total seconds for easy comparison.
 */
export function toTotalSeconds(value: TimeValue): number {
  return value.hours * 3600 + value.minutes * 60 + (value.seconds ?? 0);
}

/**
 * Returns true if a <= b.
 */
export function timeLE(a: TimeValue, b: TimeValue): boolean {
  return toTotalSeconds(a) <= toTotalSeconds(b);
}

/**
 * Returns true if a >= b.
 */
export function timeGE(a: TimeValue, b: TimeValue): boolean {
  return toTotalSeconds(a) >= toTotalSeconds(b);
}

/**
 * Returns true if value is within [min, max] (inclusive).
 */
export function isInRange(
  value: TimeValue,
  min?: TimeValue,
  max?: TimeValue,
): boolean {
  if (min && !timeGE(value, min)) return false;
  if (max && !timeLE(value, max)) return false;
  return true;
}

// ─── Clamping & stepping ──────────────────────────────────────────────────────

/**
 * Clamp a number between min and max (inclusive).
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Wrap a number within [0, max]. Used for drum-roll looping.
 */
export function wrap(value: number, max: number): number {
  return ((value % max) + max) % max;
}

/**
 * Snap minutes to the nearest step boundary.
 * e.g. step=15, value=17 → 15
 */
export function snapToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/**
 * Get all valid minute values for a given step.
 * e.g. step=15 → [0, 15, 30, 45]
 */
export function getMinuteOptions(step: number): number[] {
  const options: number[] = [];
  for (let m = 0; m < 60; m += step) options.push(m);
  return options;
}

/**
 * Get all valid hour values for a given format and step.
 */
export function getHourOptions(format: HourFormat, step: number): number[] {
  const options: number[] = [];
  const max = format === 24 ? 24 : 12;
  const start = format === 24 ? 0 : 1;
  for (let h = start; h < (format === 24 ? max : max + 1); h += step) {
    options.push(h);
  }
  return options;
}

// ─── Increment / decrement helpers ────────────────────────────────────────────

export interface IncrementOptions {
  hourFormat: HourFormat;
  minuteStep: number;
  hourStep: number;
  showSeconds: boolean;
}

/**
 * Increment hours by hourStep, wrapping correctly for 12h/24h.
 */
export function incrementHours(
  current: TimeValue,
  opts: IncrementOptions,
): TimeValue {
  const max = opts.hourFormat === 24 ? 24 : 12;
  const next = (current.hours + opts.hourStep) % max;
  // In 12h, 0 is invalid display — it wraps from 11 back to 12→0 in 24h terms
  // We always store 24h internally, so just wrap 0→24
  return {
    ...current,
    hours:
      opts.hourFormat === 24 ? next : wrap(current.hours + opts.hourStep, 24),
  };
}

export function decrementHours(
  current: TimeValue,
  opts: IncrementOptions,
): TimeValue {
  const max = opts.hourFormat === 24 ? 24 : 12;
  return { ...current, hours: wrap(current.hours - opts.hourStep, max) };
}

export function incrementMinutes(
  current: TimeValue,
  opts: IncrementOptions,
): TimeValue {
  const options = getMinuteOptions(opts.minuteStep);

  if (options.length === 0) {
    throw new Error("Minute options cannot be empty");
  }

  const idx = options.findIndex((m) => m >= current.minutes);
  const next = options[(idx + 1) % options.length] ?? options[0]!;
  // If we wrapped minutes, increment hours too
  const wrappedHour = next < current.minutes;
  const hours = wrappedHour ? wrap(current.hours + 1, 24) : current.hours;
  return { ...current, hours, minutes: next };
}

export function decrementMinutes(
  current: TimeValue,
  opts: IncrementOptions,
): TimeValue {
  const options = getMinuteOptions(opts.minuteStep);
  if (options.length === 0) {
    throw new Error("Minute options cannot be empty");
  }
  const idx = options.findIndex((m) => m >= current.minutes);
  const prevIdx = (idx - 1 + options.length) % options.length;
  const next = options[prevIdx]!;
  const wrappedHour = next > current.minutes;
  const hours = wrappedHour ? wrap(current.hours - 1, 24) : current.hours;
  return { ...current, hours, minutes: next };
}

export function incrementSeconds(current: TimeValue): TimeValue {
  const secs = current.seconds ?? 0;
  const next = (secs + 1) % 60;
  const wrappedMin = next < secs;
  const minutes = wrappedMin ? (current.minutes + 1) % 60 : current.minutes;
  const wrappedHour = wrappedMin && minutes < current.minutes;
  const hours = wrappedHour ? wrap(current.hours + 1, 24) : current.hours;
  return { ...current, hours, minutes, seconds: next };
}

export function decrementSeconds(current: TimeValue): TimeValue {
  const secs = current.seconds ?? 0;
  const next = wrap(secs - 1, 60);
  const wrappedMin = next > secs;
  const minutes = wrappedMin ? wrap(current.minutes - 1, 60) : current.minutes;
  const wrappedHour = wrappedMin && minutes > current.minutes;
  const hours = wrappedHour ? wrap(current.hours - 1, 24) : current.hours;
  return { ...current, hours, minutes, seconds: next };
}

/**
 * Toggle AM ↔ PM by shifting hours by 12.
 */
export function togglePeriod(current: TimeValue): TimeValue {
  return { ...current, hours: (current.hours + 12) % 24 };
}
