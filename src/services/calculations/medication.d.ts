export type WeightUnit = "kg" | "lb";
export type DoseUnit = "mg/kg" | "mcg/kg" | "mg" | "mcg";
/** Mathematical conversion only; does not validate clinical appropriateness. */
export function calculateMedicationTotalMg(weight: string, weightUnit: WeightUnit, dose: string, doseUnit: string): string;
/** Mathematical conversion only; does not validate clinical appropriateness. */
export function calculateMedicationQuantity(weight: string, weightUnit: WeightUnit, dose: string, doseUnit: string, concentration: string): string;
