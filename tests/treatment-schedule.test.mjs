import test from "node:test";
import assert from "node:assert/strict";
import { scheduledOccurrences, resolveOccurrenceStatus } from "../src/services/clinicalFormatting.js";

test("one-time orders render only once", () => {
  assert.deepEqual(scheduledOccurrences("08:00 AM", "Once", 6), [2]);
});

test("q4h orders render repeated occurrences across the visible timeline", () => {
  assert.deepEqual(scheduledOccurrences("08:00 AM", "q4", 6), [2, 6, 10, 14, 18, 22]);
});

test("custom q3h and q24h frequencies are supported", () => {
  assert.deepEqual(scheduledOccurrences("09:00 PM", "q3h", 20), [1, 4, 7, 10, 13, 16, 19, 22]);
  assert.deepEqual(scheduledOccurrences("09:00 PM", "q24", 6), [15]);
});

test("invalid times and malformed frequencies do not create guessed schedules", () => {
  assert.deepEqual(scheduledOccurrences("25:00 AM", "q4", 0), []);
  assert.deepEqual(scheduledOccurrences("08:00 AM", "q0", 6), [2]);
  assert.deepEqual(scheduledOccurrences("08:00 AM", "nonsense", 6), [2]);
});


test("hourly occurrence status honors completed, held, skipped, and discontinued states", () => {
  assert.equal(resolveOccurrenceStatus({ hasAdministration: true, entryStatus: "Overdue", minutesUntilDue: -90 }), "Completed");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Held", isFirstOccurrence: true }), "Held");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Skipped", isFirstOccurrence: true }), "Skipped");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Not completed", isFirstOccurrence: true }), "Not completed");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Discontinued", isFirstOccurrence: true }), "Discontinued");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Completed", isFirstOccurrence: true }), "Completed");
});


test("an occurrence-specific status overrides only its matching hourly cell", () => {
  assert.equal(resolveOccurrenceStatus({ statusOverride: "Skipped", entryStatus: "Scheduled", isFirstOccurrence: false, minutesUntilDue: -30 }), "Skipped");
  assert.equal(resolveOccurrenceStatus({ entryStatus: "Scheduled", isFirstOccurrence: false, minutesUntilDue: -30 }), "Overdue");
});
