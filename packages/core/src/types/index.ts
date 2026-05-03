export type Period = "AM" | "PM";

export interface TimeValue {
  hours: number;
  minutes: number;
  seconds?: number;
}

export type SegmentType = "hours" | "minutes" | "seconds" | "period";

export interface Segment {
  type: SegmentType;
  value: number | Period;
  displayValue: string;
  min: number;
  max: number;
}

export type HourFormat = 12 | 24;

export interface TimePickerConfig {
  value?: TimeValue;

  defaultValue?: TimeValue;

  onChange?: (value: TimeValue) => void;

  hourFormat?: HourFormat;

  minuteStep?: number;

  hourStep?: number;

  showSeconds?: boolean;

  minTime?: TimeValue;

  maxTime?: TimeValue;

  disabled?: boolean;

  readOnly?: boolean;
}

export interface UseTimePickerReturn {
  value: TimeValue;

  segments: Segment[];

  increment: (type: SegmentType) => void;

  decrement: (type: SegmentType) => void;

  set: (type: SegmentType, value: number | Period) => void;

  formatted: string;

  isValid: boolean;

  isTimeDisabled: (value: TimeValue) => boolean;
}
