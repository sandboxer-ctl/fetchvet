import test from "node:test";
import assert from "node:assert/strict";
import {
  ageFromDob,
  convertWeightValue,
  formatPhone,
  hourFromTime,
  scheduledTime,
  roundClockTimes,
  isValidTreatmentFrequency
} from "../src/services/clinicalFormatting.js";

test("formats US owner phone numbers without inventing missing digits", () => {
  assert.equal(formatPhone("5555555555"), "555-555-5555");
  assert.equal(formatPhone("555"), "555");
  assert.equal(formatPhone(""), "");
});

test("converts weight units and preserves blank or malformed input", () => {
  assert.equal(convertWeightValue("10", "kg", "lb"), "22.05");
  assert.equal(convertWeightValue("22.05", "lb", "kg"), "10");
  assert.equal(convertWeightValue("", "kg", "lb"), "");
  assert.equal(convertWeightValue("not entered", "kg", "lb"), "not entered");
  assert.equal(convertWeightValue("10", "kg", "kg"), "10");
});

test("calculates age using calendar dates and handles month-end birthdays", () => {
  assert.equal(ageFromDob("2026-02-27", new Date(2026, 1, 28)), "1 day");
  assert.equal(ageFromDob("2026-02-14", new Date(2026, 1, 28)), "2 weeks");
  assert.equal(ageFromDob("2026-01-31", new Date(2026, 1, 28)), "1 month");
  assert.equal(ageFromDob("2024-12-29", new Date(2026, 11, 29)), "2 years");
  assert.equal(ageFromDob("2027-01-01", new Date(2026, 11, 29)), "");
  assert.equal(ageFromDob("2026-02-30", new Date(2026, 2, 1)), "");
  assert.equal(ageFromDob("", new Date(2026, 2, 1)), "");
});

test("parses valid 12-hour clock labels and rejects malformed values", () => {
  assert.equal(hourFromTime("12:00 AM"), 0);
  assert.equal(hourFromTime("8:00 AM"), 8);
  assert.equal(hourFromTime("8:20 PM"), 20);
  assert.equal(hourFromTime("8:29 PM"), 20);
  assert.equal(hourFromTime("8:30 PM"), 21);
  assert.equal(hourFromTime("9:20 AM"), 9);
  assert.equal(hourFromTime("9:30 AM"), 10);
  assert.equal(hourFromTime("11:30 PM"), 0);
  assert.equal(Number.isNaN(hourFromTime("13:00 PM")), true);
  assert.equal(Number.isNaN(hourFromTime("not a time")), true);
});

test("formats only valid hour-only treatment times", () => {
  assert.equal(scheduledTime("8", "PM"), "8:00 PM");
  assert.equal(scheduledTime("12", "AM"), "12:00 AM");
  assert.equal(scheduledTime("13", "PM"), "");
  assert.equal(scheduledTime("0", "AM"), "");
  assert.equal(scheduledTime("8", "evening"), "");
});

test("rounds documented times at minute 30 and removes minute precision", () => {
  assert.equal(roundClockTimes("Recheck CBC @ 8:12am"), "Recheck CBC @ 8am");
  assert.equal(roundClockTimes("Recheck CBC @ 8:30am"), "Recheck CBC @ 9am");
  assert.equal(roundClockTimes("Start: 09:20"), "Start: 09:00");
  assert.equal(roundClockTimes("Start: 09:30"), "Start: 10:00");
});


test("accepts only whole-number q-hour and q-minute treatment frequencies", () => {
  for (const value of ["Once", "q1hr", "q12hr", "q30min", "q120min"]) assert.equal(isValidTreatmentFrequency(value), true);
  for (const value of ["q1.5hr", "q0hr", "q30.5min", "q3h", "q3", "every 3 hours", "q-2min"]) assert.equal(isValidTreatmentFrequency(value), false);
});
