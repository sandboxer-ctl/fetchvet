const MS_PER_DAY = 86_400_000;

/** Accept only one-time or q followed by a positive whole number and hr/min. */
export function isValidTreatmentFrequency(value) {
  return /^(?:Once|q[1-9]\d*(?:h|hr|hrs|hours?))$/i.test(String(value ?? "").trim());
}

export function formatPhone(value) {
  const digits = String(value ?? "").replace(/\D/g, "").slice(0, 10);
  if (digits.length > 6) return digits.slice(0, 3) + "-" + digits.slice(3, 6) + "-" + digits.slice(6);
  if (digits.length > 3) return digits.slice(0, 3) + "-" + digits.slice(3);
  return digits;
}

export function convertWeightValue(value, from, to) {
  if (typeof value !== "string" || value.trim() === "" || from === to) return value;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  const converted = from === "kg" && to === "lb"
    ? amount * 2.2046226218
    : from === "lb" && to === "kg"
      ? amount / 2.2046226218
      : amount;
  return (Math.round(converted * 100) / 100).toString();
}

/**
 * Returns a display age from a calendar date, using the supplied reference
 * date for deterministic tests. Date-only arithmetic is done in UTC to avoid
 * daylight-saving transitions changing the calculated day count.
 */
export function ageFromDob(dob, referenceDate = new Date()) {
  if (typeof dob !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return "";
  const [year, month, day] = dob.split("-").map(Number);
  const birthUtc = Date.UTC(year, month - 1, day);
  const parsedBirth = new Date(birthUtc);
  if (
    !year || !month || !day ||
    parsedBirth.getUTCFullYear() !== year ||
    parsedBirth.getUTCMonth() !== month - 1 ||
    parsedBirth.getUTCDate() !== day
  ) return "";

  const todayYear = referenceDate.getFullYear();
  const todayMonth = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();
  const todayUtc = Date.UTC(todayYear, todayMonth, todayDay);
  const days = Math.floor((todayUtc - birthUtc) / MS_PER_DAY);
  if (days < 0) return "";
  if (days < 14) return days + (days === 1 ? " day" : " days");

  let months = (todayYear - year) * 12 + (todayMonth - (month - 1));
  const lastDayOfCurrentMonth = new Date(todayYear, todayMonth + 1, 0).getDate();
  const monthEndAnniversary = todayDay === lastDayOfCurrentMonth && day > lastDayOfCurrentMonth;
  if (todayDay < day && !monthEndAnniversary) months -= 1;
  months = Math.max(0, months);
  if (days < 56 && !monthEndAnniversary) {
    const weeks = Math.floor(days / 7);
    return weeks + (weeks === 1 ? " week" : " weeks");
  }
  if (months < 24) return months + (months === 1 ? " month" : " months");

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  return years + (years === 1 ? " year" : " years") +
    (remainingMonths ? " " + remainingMonths + (remainingMonths === 1 ? " month" : " months") : "");
}

/** Converts a 12-hour clock label to an hour in 0–23; invalid labels return NaN. */
export function hourFromTime(value) {
  if (typeof value !== "string") return Number.NaN;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return Number.NaN;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return Number.NaN;
  const base = (hour % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return (base + (minute >= 30 ? 1 : 0)) % 24;
}

/** Treatment/recheck scheduling is hour-only. Invalid input is never guessed. */
export function roundClockTime(value) {
  if (typeof value !== "string") return value;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(.*)$/);
  if (!match) return value;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return value;
  const rounded = (hour + (minute >= 30 ? 1 : 0)) % 24;
  return String(rounded).padStart(2, "0") + ":00" + match[3];
}

/** Resolve one hourly cell without allowing stale administrations or terminal order states to leak across the day. */
export function resolveOccurrenceStatus({ hasAdministration = false, statusOverride = "", entryStatus = "Scheduled", isFirstOccurrence = false, minutesUntilDue = Infinity } = {}) {
  if (hasAdministration) return "Completed";
  if (statusOverride) return statusOverride;
  if (isFirstOccurrence && ["Completed", "Held", "Skipped", "Not completed", "Discontinued"].includes(entryStatus)) return entryStatus;
  if (minutesUntilDue < 0) return "Overdue";
  if (minutesUntilDue <= 60) return "Due";
  return "Scheduled";
}

/** Normalizes embedded clinical clock times to hour-only documentation. */
export function roundClockTimes(value) {
  if (typeof value !== "string") return value;
  return value.replace(/\b(\d{1,2}):(\d{2})(\s*(?:AM|PM))?\b/gi, (whole, hourText, minuteText, suffix = "") => {
    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (minute < 0 || minute > 59 || hour < 0 || hour > (suffix.trim() ? 12 : 23)) return whole;
    let rounded = hour + (minute >= 30 ? 1 : 0);
    if (suffix.trim()) {
      if (rounded > 12) rounded = 1;
      return String(rounded) + suffix;
    }
    return String(rounded % 24).padStart(2, "0") + ":00";
  });
}

/** Treatment/recheck scheduling is hour-only. Invalid input is never guessed. */
export function scheduledTime(hour, period) {
  if (typeof hour !== "string" || !/^(0?[1-9]|1[0-2])$/.test(hour)) return "";
  if (period !== "AM" && period !== "PM") return "";
  return Number(hour) + ":00 " + period;
}

/** Returns the visible 24-hour timeline offsets for a one-time or recurring order. */
export function scheduledOccurrences(time, frequency = "Once", timelineStartHour = 0) {
  const startHour = hourFromTime(time);
  if (!Number.isInteger(startHour) || !Number.isInteger(timelineStartHour) || timelineStartHour < 0 || timelineStartHour > 23) return [];
  const offset = (startHour - timelineStartHour + 24) % 24;
  if (!frequency || /^(?:once|one[- ]time)$/i.test(String(frequency).trim())) return [offset];
  const match = String(frequency).trim().match(/^q\s*(\d+)\s*(?:h|hr|hrs|hours?)?$/i);
  if (!match) return [offset];
  const interval = Number(match[1]);
  if (!Number.isInteger(interval) || interval < 1 || interval > 168) return [offset];
  const occurrences = [];
  for (let elapsed = offset; elapsed < 24; elapsed += interval) occurrences.push(elapsed);
  return occurrences;
}

/** Normalizes embedded clinical clock times to hour-only documentation. */
