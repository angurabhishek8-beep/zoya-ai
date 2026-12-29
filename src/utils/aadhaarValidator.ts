/**
 * UIDAI Aadhaar Number Validation & Age Verification Utilities
 * Implements the official Verhoeff Algorithm for 12-digit Indian Aadhaar numbers.
 */

// Multiplication table d for Verhoeff algorithm
const dTable = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Permutation table p for Verhoeff algorithm
const pTable = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/**
 * Validates a 12-digit Indian Aadhaar number using the official UIDAI Verhoeff algorithm.
 * UIDAI specification rules:
 * - Exactly 12 digits
 * - Cannot start with 0 or 1
 * - Must pass Verhoeff checksum calculation (mod 10 error-detecting code)
 */
export function validateAadhaarVerhoeff(aadhaar: string): boolean {
  if (!aadhaar) return false;
  const clean = aadhaar.replace(/[\s\-]/g, "");

  if (!/^\d{12}$/.test(clean)) {
    return false;
  }

  // UIDAI specification: Aadhaar numbers start with digits 2-9
  if (clean[0] === "0" || clean[0] === "1") {
    return false;
  }

  let c = 0;
  const digits = clean.split("").map(Number).reverse();

  for (let i = 0; i < digits.length; i++) {
    c = dTable[c][pTable[i % 8][digits[i]]];
  }

  return c === 0;
}

/**
 * Calculates current age from a Date of Birth string or Date object.
 */
export function calculateAge(dob: string | Date): number {
  if (!dob) return 0;
  const birthDate = typeof dob === "string" ? new Date(dob) : dob;
  if (isNaN(birthDate.getTime())) return 0;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return Math.max(0, age);
}

/**
 * Checks if the calculated age meets the required threshold (18+).
 */
export function isAge18Plus(dob: string | Date): boolean {
  return calculateAge(dob) >= 18;
}

/**
 * Masks an Aadhaar number to show only the last 4 digits for privacy & UIDAI compliance:
 * e.g. "XXXX XXXX 1234"
 */
export function maskAadhaar(aadhaar: string): string {
  const clean = aadhaar.replace(/[\s\-]/g, "");
  if (clean.length < 4) return "XXXX XXXX XXXX";
  const last4 = clean.slice(-4);
  return `XXXX XXXX ${last4}`;
}

/**
 * Formats user input with spaces every 4 digits: "1234 5678 9012"
 */
export function formatAadhaarInput(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 12);
  const parts: string[] = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(" ");
}
