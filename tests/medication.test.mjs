import test from "node:test";
import assert from "node:assert/strict";
import { calculateMedicationTotalMg, calculateMedicationQuantity } from "../src/services/calculations/medication.js";

test("converts lb to kg for mg/kg calculations", () => {
  assert.equal(calculateMedicationTotalMg("22.046226218", "lb", "2", "mg/kg"), "20");
});

test("converts mcg/kg to total mg", () => {
  assert.equal(calculateMedicationTotalMg("10", "kg", "25", "mcg/kg"), "0.25");
});

test("supports direct mg and mcg doses without requiring a weight", () => {
  assert.equal(calculateMedicationTotalMg("", "kg", "12.5", "mg"), "12.5");
  assert.equal(calculateMedicationTotalMg("", "kg", "500", "mcg"), "0.5");
});

test("converts mg/mL and mcg/mL concentrations to volume", () => {
  assert.equal(calculateMedicationQuantity("10", "kg", "2", "mg/kg", "10 mg/mL"), "2");
  assert.equal(calculateMedicationQuantity("10", "kg", "100", "mcg/kg", "500 mcg/mL"), "2");
});

test("rejects missing, zero, negative, non-finite and unknown dose inputs", () => {
  for (const dose of ["", "0", "-1", "NaN", "Infinity", "1e100000"]) {
    assert.equal(calculateMedicationTotalMg("10", "kg", dose, "mg/kg"), "");
  }
  assert.equal(calculateMedicationTotalMg("10", "stone", "1", "mg/kg"), "");
  assert.equal(calculateMedicationTotalMg("10", "kg", "1", "units/kg"), "");
});

test("rejects invalid concentrations and impossible volume calculations", () => {
  for (const concentration of ["", "0 mg/mL", "-1 mg/mL", "10 mg per mL", "10 mg/L", "abc mg/mL"]) {
    assert.equal(calculateMedicationQuantity("10", "kg", "1", "mg/kg", concentration), "");
  }
  assert.equal(calculateMedicationQuantity("10", "kg", "1", "mg/kg", "10 mg/mL"), "1");
  assert.equal(calculateMedicationQuantity("0", "kg", "1", "mg/kg", "10 mg/mL"), "");
});

test("preserves useful precision without scientific notation or rounding tiny volumes to zero", () => {
  assert.equal(calculateMedicationTotalMg("1", "kg", "0.123456", "mg/kg"), "0.123456");
  assert.equal(calculateMedicationQuantity("1", "kg", "0.123456", "mg/kg", "1 mg/mL"), "0.123456");
  assert.equal(calculateMedicationQuantity("1", "kg", "0.0004", "mg/kg", "10 mg/mL"), "0.00004");
  assert.equal(calculateMedicationTotalMg("1", "kg", "0.00000001", "mg/kg"), "0.00000001");
});
