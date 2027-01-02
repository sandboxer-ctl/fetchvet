/** Validates Once or q followed by a positive whole number of hours only. */
export function isValidTreatmentFrequency(value: string): boolean;
export function formatPhone(value: string): string;
export function convertWeightValue(value: string, from: "kg" | "lb", to: "kg" | "lb"): string;
export function ageFromDob(dob: string, referenceDate?: Date): string;
/** Returns NaN when the clock label is malformed or outside the 12-hour clock. */
export function hourFromTime(value: string): number;
/** Returns an empty string for an invalid hour or period; valid schedules are on the hour. */
export function scheduledTime(hour: string, period: "AM" | "PM"): string;

/** Visible 24-hour timeline offsets for a one-time or q# recurring order. */
export function scheduledOccurrences(time: string, frequency?: string, timelineStartHour?: number): number[];

/** Rounds clock labels at minute 30 for hour-only clinical documentation. */
export function roundClockTime(value: string): string;
/** Rounds embedded 12-hour and 24-hour clock labels to the nearest hour. */
export function roundClockTimes(value: string): string;

/** Resolves a single hourly treatment cell using its administration and occurrence status. */
export function resolveOccurrenceStatus(options?: { hasAdministration?: boolean; statusOverride?: string; entryStatus?: string; isFirstOccurrence?: boolean; minutesUntilDue?: number }): string;
