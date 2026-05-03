import type { SegmentType } from "../types";

export type KeyAction =
  | { type: "INCREMENT" }
  | { type: "DECREMENT" }
  | { type: "DIGIT"; digit: number }
  | { type: "TOGGLE_PERIOD" } // 'a' or 'p' in 12h mode
  | { type: "NEXT_SEGMENT" }
  | { type: "PREV_SEGMENT" }
  | { type: "NONE" };

/**
 * Map a keyboard event on a segment to a semantic action.
 * Consumers call this and act on the result — no direct DOM coupling.
 */
export function getKeyAction(
  e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">,
  segmentType: SegmentType,
): KeyAction {
  // Never intercept modifier key combos (copy/paste/undo etc.)
  if (e.ctrlKey || e.metaKey || e.altKey) return { type: "NONE" };

  switch (e.key) {
    case "ArrowUp":
      return { type: "INCREMENT" };
    case "ArrowDown":
      return { type: "DECREMENT" };
    case "ArrowRight":
    case "Tab":
      return { type: "NEXT_SEGMENT" };
    case "ArrowLeft":
      return { type: "PREV_SEGMENT" };

    case "a":
    case "A":
      return segmentType === "period"
        ? { type: "TOGGLE_PERIOD" }
        : { type: "NONE" };
    case "p":
    case "P":
      return segmentType === "period"
        ? { type: "TOGGLE_PERIOD" }
        : { type: "NONE" };

    default: {
      if (e.key.length === 1 && e.key >= "0" && e.key <= "9") {
        return { type: "DIGIT", digit: parseInt(e.key, 10) };
      }
      return { type: "NONE" };
    }
  }
}

/**
 * Given accumulated digit input and a segment, decide if we should
 * commit the value or wait for another digit.
 *
 * Examples:
 *   hours 12h:  first digit '1' → wait (could be 10, 11, 12)
 *               first digit '2' → commit (max is 12, so 2 is final)
 *   minutes:    first digit '5' → wait (could be 50–59)
 *               first digit '6' → commit as 6 (invalid step, clamp)
 */
export function shouldCommitDigit(
  accumulated: string,
  segmentType: SegmentType,
  hourFormat: 12 | 24,
): boolean {
  const num = parseInt(accumulated, 10);
  if (accumulated.length >= 2) return true;

  switch (segmentType) {
    case "hours": {
      const max = hourFormat === 24 ? 23 : 12;
      // If the single digit can't possibly be the start of a valid 2-digit number, commit
      const maxFirstDigit = Math.floor(max / 10);
      return num > maxFirstDigit;
    }
    case "minutes":
    case "seconds":
      // Minutes/seconds max is 59 — first digit > 5 can't start a valid 2-digit value
      return num > 5;
    case "period":
      return true;
    default:
      return true;
  }
}

/**
 * Clamp a digit-entered value to the valid range for a segment.
 */
export function clampDigitInput(
  value: number,
  segmentType: SegmentType,
  hourFormat: 12 | 24,
): number {
  switch (segmentType) {
    case "hours":
      return hourFormat === 24
        ? Math.min(value, 23)
        : Math.min(Math.max(value, 1), 12);
    case "minutes":
    case "seconds":
      return Math.min(value, 59);
    default:
      return value;
  }
}
