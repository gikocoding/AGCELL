/**
 * IMEI 5-Step Luhn Algorithm (ISO/IEC 7812-1 mod-10).
 * 1. Take first 14 digits.
 * 2. Multiply digits at EVEN positions (2,4,6,8,10,12,14) by 2.
 * 3. If product > 9, sum its digits (16 → 1+6=7).
 * 4. Sum all reduced products + ODD-position digits (1,3,5,7,9,11,13).
 * 5. Check digit 15 = (10 - (sum mod 10)) mod 10.
 */

interface ImeiAnalysis {
  digits: string;
  first14: string;
  ready: boolean;
  expectedCheck: number | null;
  actualCheck: number | null;
  valid: boolean;
}

export function analyzeImeiLuhn(rawInput: string): ImeiAnalysis {
  const digits = String(rawInput || '').replace(/\D/g, '');
  const first14 = digits.slice(0, 14);

  if (first14.length < 14) {
    return {
      digits,
      first14,
      ready: false,
      expectedCheck: null,
      actualCheck: digits.length >= 15 ? parseInt(digits[14], 10) : null,
      valid: false,
    };
  }

  let oddSum = 0;
  let evenSum = 0;

  for (let i = 0; i < 14; i++) {
    const pos = i + 1;
    const d = parseInt(first14[i], 10);
    if (pos % 2 === 1) {
      oddSum += d;
    } else {
      const product = d * 2;
      const reduced =
        product > 9
          ? Math.floor(product / 10) + (product % 10)
          : product;
      evenSum += reduced;
    }
  }

  const totalSum = oddSum + evenSum;
  const expectedCheck = (10 - (totalSum % 10)) % 10;
  const actualCheck = digits.length >= 15 ? parseInt(digits[14], 10) : null;

  return {
    digits,
    first14,
    ready: true,
    expectedCheck,
    actualCheck,
    valid: digits.length === 15 && actualCheck === expectedCheck,
  };
}

/** Appends Luhn check digit to 14-digit input, returns valid 15-digit IMEI. */
export function makeValidImei(first14: string): string {
  const clean14 = String(first14 || '')
    .replace(/\D/g, '')
    .padEnd(14, '0')
    .slice(0, 14);
  const { expectedCheck } = analyzeImeiLuhn(clean14);
  return `${clean14}${expectedCheck}`;
}
