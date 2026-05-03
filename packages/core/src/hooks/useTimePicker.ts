import { useState, useCallback, useMemo } from "react";
import type {
  TimeValue,
  TimePickerConfig,
  UseTimePickerReturn,
  Segment,
  SegmentType,
  Period,
} from "../types";
import {
  DEFAULT_VALUE,
  formatTime,
  to12Hour,
  to24Hour,
  getPeriod,
  pad,
  isInRange,
  incrementHours,
  decrementHours,
  incrementMinutes,
  decrementMinutes,
  incrementSeconds,
  decrementSeconds,
  togglePeriod,
  snapToStep,
  clamp,
} from "../utils/time";

export function useTimePicker(
  config: TimePickerConfig = {},
): UseTimePickerReturn {
  const {
    value: controlledValue,
    defaultValue,
    onChange,
    hourFormat = 12,
    minuteStep = 1,
    hourStep = 1,
    showSeconds = false,
    minTime,
    maxTime,
    disabled = false,
    readOnly = false,
  } = config;

  // ─── Internal state (uncontrolled mode) ─────────────────────────────────────

  const [internalValue, setInternalValue] = useState<TimeValue>(
    defaultValue ?? DEFAULT_VALUE,
  );

  // Controlled mode takes precedence
  const value: TimeValue = controlledValue ?? internalValue;

  // ─── Commit helper ──────────────────────────────────────────────────────────

  const commit = useCallback(
    (next: TimeValue) => {
      if (disabled || readOnly) return;
      if (!controlledValue) {
        setInternalValue(next);
      }
      onChange?.(next);
    },
    [disabled, readOnly, controlledValue, onChange],
  );

  // ─── Segment actions ────────────────────────────────────────────────────────

  const opts = useMemo(
    () => ({ hourFormat, minuteStep, hourStep, showSeconds }),
    [hourFormat, minuteStep, hourStep, showSeconds],
  );

  const increment = useCallback(
    (type: SegmentType) => {
      switch (type) {
        case "hours":
          return commit(incrementHours(value, opts));
        case "minutes":
          return commit(incrementMinutes(value, opts));
        case "seconds":
          return commit(incrementSeconds(value));
        case "period":
          return commit(togglePeriod(value));
      }
    },
    [value, opts, commit],
  );

  const decrement = useCallback(
    (type: SegmentType) => {
      switch (type) {
        case "hours":
          return commit(decrementHours(value, opts));
        case "minutes":
          return commit(decrementMinutes(value, opts));
        case "seconds":
          return commit(decrementSeconds(value));
        case "period":
          return commit(togglePeriod(value));
      }
    },
    [value, opts, commit],
  );

  const set = useCallback(
    (type: SegmentType, raw: number | Period) => {
      switch (type) {
        case "hours": {
          const h = raw as number;
          if (hourFormat === 12) {
            const period = getPeriod(value.hours);
            commit({ ...value, hours: to24Hour(clamp(h, 1, 12), period) });
          } else {
            commit({ ...value, hours: clamp(h, 0, 23) });
          }
          break;
        }
        case "minutes":
          commit({
            ...value,
            minutes: snapToStep(clamp(raw as number, 0, 59), minuteStep),
          });
          break;
        case "seconds":
          commit({ ...value, seconds: clamp(raw as number, 0, 59) });
          break;
        case "period":
          if (getPeriod(value.hours) !== (raw as Period)) {
            commit(togglePeriod(value));
          }
          break;
      }
    },
    [value, hourFormat, minuteStep, commit],
  );

  // ─── Build segments ─────────────────────────────────────────────────────────

  const segments: Segment[] = useMemo(() => {
    const segs: Segment[] = [];

    if (hourFormat === 12) {
      const h12 = to12Hour(value.hours);
      segs.push({
        type: "hours",
        value: h12,
        displayValue: pad(h12),
        min: 1,
        max: 12,
      });
    } else {
      segs.push({
        type: "hours",
        value: value.hours,
        displayValue: pad(value.hours),
        min: 0,
        max: 23,
      });
    }

    segs.push({
      type: "minutes",
      value: value.minutes,
      displayValue: pad(value.minutes),
      min: 0,
      max: 59,
    });

    if (showSeconds) {
      segs.push({
        type: "seconds",
        value: value.seconds ?? 0,
        displayValue: pad(value.seconds ?? 0),
        min: 0,
        max: 59,
      });
    }

    if (hourFormat === 12) {
      const period = getPeriod(value.hours);
      segs.push({
        type: "period",
        value: period,
        displayValue: period,
        min: 0,
        max: 1,
      });
    }

    return segs;
  }, [value, hourFormat, showSeconds]);

  // ─── Derived values ─────────────────────────────────────────────────────────

  const formatted = useMemo(
    () => formatTime(value, hourFormat),
    [value, hourFormat],
  );

  const isValid = useMemo(
    () => isInRange(value, minTime, maxTime),
    [value, minTime, maxTime],
  );

  const isTimeDisabled = useCallback(
    (v: TimeValue) => !isInRange(v, minTime, maxTime),
    [minTime, maxTime],
  );

  return {
    value,
    segments,
    increment,
    decrement,
    set,
    formatted,
    isValid,
    isTimeDisabled,
  };
}
