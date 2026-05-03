import { useState, useCallback, useRef } from "react";
import type { SegmentType } from "../types";
import {
  getKeyAction,
  shouldCommitDigit,
  clampDigitInput,
} from "../utils/keyboard";
import type { HourFormat } from "../types";

export interface UseTimeSegmentOptions {
  type: SegmentType;
  hourFormat: HourFormat;
  onIncrement: () => void;
  onDecrement: () => void;
  onSet: (value: number) => void;
  onTogglePeriod: () => void;
  onNextSegment: () => void;
  onPrevSegment: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export interface UseTimeSegmentReturn {
  /** Props to spread onto the segment element */
  segmentProps: {
    role: string;
    tabIndex: number;
    "aria-label": string;
    onKeyDown: (e: React.KeyboardEvent) => void;
    onFocus: () => void;
    onBlur: () => void;
  };
  isFocused: boolean;
  /** Buffered digit string while the user is mid-type e.g. "1" before "12" */
  pendingInput: string;
}

/**
 * Manages keyboard interaction and digit buffering for a single time segment
 * (hours, minutes, seconds, or period).
 */
export function useTimeSegment({
  type,
  hourFormat,
  onIncrement,
  onDecrement,
  onSet,
  onTogglePeriod,
  onNextSegment,
  onPrevSegment,
  disabled = false,
  readOnly = false,
}: UseTimeSegmentOptions): UseTimeSegmentReturn {
  const [isFocused, setIsFocused] = useState(false);
  const [pendingInput, setPendingInput] = useState("");
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPending = useCallback(() => {
    setPendingInput("");
    if (commitTimer.current) clearTimeout(commitTimer.current);
  }, []);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled || readOnly) return;

      const action = getKeyAction(e, type);

      if (action.type === "NONE") return;
      e.preventDefault();

      switch (action.type) {
        case "INCREMENT":
          clearPending();
          onIncrement();
          break;
        case "DECREMENT":
          clearPending();
          onDecrement();
          break;
        case "TOGGLE_PERIOD":
          onTogglePeriod();
          break;
        case "NEXT_SEGMENT":
          clearPending();
          onNextSegment();
          break;
        case "PREV_SEGMENT":
          clearPending();
          onPrevSegment();
          break;
        case "DIGIT": {
          if (type === "period") break;
          const next = pendingInput + String(action.digit);
          const value = parseInt(next, 10);

          if (shouldCommitDigit(next, type, hourFormat)) {
            const clamped = clampDigitInput(value, type, hourFormat);
            onSet(clamped);
            clearPending();
            // Move to next segment automatically after committing
            onNextSegment();
          } else {
            setPendingInput(next);
            // Auto-commit after 1s of no further input
            if (commitTimer.current) clearTimeout(commitTimer.current);
            commitTimer.current = setTimeout(() => {
              const clamped = clampDigitInput(
                parseInt(next, 10),
                type,
                hourFormat,
              );
              onSet(clamped);
              setPendingInput("");
            }, 1000);
          }
          break;
        }
      }
    },
    [
      disabled,
      readOnly,
      type,
      hourFormat,
      pendingInput,
      onIncrement,
      onDecrement,
      onSet,
      onTogglePeriod,
      onNextSegment,
      onPrevSegment,
      clearPending,
    ],
  );

  const ariaLabelMap: Record<SegmentType, string> = {
    hours: "Hours",
    minutes: "Minutes",
    seconds: "Seconds",
    period: "AM or PM",
  };

  return {
    segmentProps: {
      role: "spinbutton",
      tabIndex: disabled ? -1 : 0,
      "aria-label": ariaLabelMap[type],
      onKeyDown,
      onFocus: () => setIsFocused(true),
      onBlur: () => {
        setIsFocused(false);
        clearPending();
      },
    },
    isFocused,
    pendingInput,
  };
}
