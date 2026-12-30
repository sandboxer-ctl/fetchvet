const LB_PER_KG = 2.2046226218;
const MAX_INPUT = 1e9;

function positiveFinite(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= MAX_INPUT ? parsed : null;
}

function doseInMg(weight, weightUnit, dose, doseUnit) {
  const amount = positiveFinite(dose);
  if (amount === null) return null;
  switch (doseUnit) {
    case "mg": return amount;
    case "mcg": return amount / 1000;
    case "mg/kg":
    case "mcg/kg": {
      const patientWeight = positiveFinite(weight);
      if (patientWeight === null || (weightUnit !== "kg" && weightUnit !== "lb")) return null;
      const kg = weightUnit === "lb" ? patientWeight / LB_PER_KG : patientWeight;
      const total = amount * kg / (doseUnit === "mcg/kg" ? 1000 : 1);
      return Number.isFinite(total) && total > 0 ? total : null;
    }
    default: return null;
  }
}

function formatQuantity(value) {
  if (!Number.isFinite(value) || value <= 0) return "";
  const rounded = Number(value.toPrecision(7)).toString();
  if (!/[eE]/.test(rounded)) return rounded;
  const [coefficient, exponentText] = rounded.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const negative = coefficient.startsWith("-");
  const unsigned = negative ? coefficient.slice(1) : coefficient;
  const [whole, fraction = ""] = unsigned.split(".");
  const digits = whole + fraction;
  const decimalPosition = whole.length + exponent;
  const expanded = decimalPosition <= 0
    ? "0." + "0".repeat(-decimalPosition) + digits
    : decimalPosition >= digits.length
      ? digits + "0".repeat(decimalPosition - digits.length)
      : digits.slice(0, decimalPosition) + "." + digits.slice(decimalPosition);
  return (negative ? "-" : "") + expanded;
}

/**
 * Calculates a mathematical total dose in mg from clinician-entered values.
 * This does not assess whether the prescribed dose is clinically appropriate.
 */
export function calculateMedicationTotalMg(weight, weightUnit, dose, doseUnit) {
  const total = doseInMg(weight, weightUnit, dose, doseUnit);
  return total === null ? "" : formatQuantity(total);
}

/**
 * Calculates a mathematical volume in mL from clinician-entered dose and concentration.
 * Accepted concentration forms are e.g. "10 mg/mL" and "250 mcg/mL".
 */
export function calculateMedicationQuantity(weight, weightUnit, dose, doseUnit, concentration) {
  if (typeof concentration !== "string") return "";
  const match = concentration.trim().match(/^((?:\d+(?:\.\d*)?)|(?:\.\d+))\s*(mg|mcg)\s*\/\s*m[lL]$/i);
  if (!match) return "";
  const concentrationAmount = positiveFinite(match[1]);
  if (concentrationAmount === null) return "";
  const concentrationMgPerMl = concentrationAmount * (match[2].toLowerCase() === "mcg" ? 0.001 : 1);
  const totalMg = doseInMg(weight, weightUnit, dose, doseUnit);
  if (totalMg === null || !Number.isFinite(concentrationMgPerMl) || concentrationMgPerMl <= 0) return "";
  return formatQuantity(totalMg / concentrationMgPerMl);
}
