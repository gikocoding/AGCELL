/**
 * Exact 5-Step IMEI Luhn Algorithm:
 * 1. Prepare first 14 digits.
 * 2. Multiply digits at EVEN positions (2, 4, 6, 8, 10, 12, 14 from left) by 2.
 * 3. If product > 9, sum its two digits (e.g., 16 -> 1 + 6 = 7).
 * 4. Sum all step-3 results with digits at ODD positions (1, 3, 5, 7, 9, 11, 13).
 * 5. Digit 15 = (10 - (Total mod 10)) mod 10.
 */
export function analyzeImeiLuhn(rawInput) {
  const digits = String(rawInput || '').replace(/\D/g, '');
  const first14 = digits.slice(0, 14);
  if (first14.length < 14) {
    return {
      digits, first14, ready: false, oddDigits: [], evenSteps: [],
      oddSum: 0, evenSum: 0, totalSum: 0, expectedCheck: null,
      actualCheck: digits.length >= 15 ? parseInt(digits[14], 10) : null, valid: false,
    };
  }
  const oddDigits = [];
  const evenSteps = [];
  let oddSum = 0;
  let evenSum = 0;
  for (let i = 0; i < 14; i++) {
    const pos = i + 1;
    const d = parseInt(first14[i], 10);
    if (pos % 2 === 1) {
      oddDigits.push({ pos, digit: d });
      oddSum += d;
    } else {
      const product = d * 2;
      const reduced = product > 9 ? Math.floor(product / 10) + (product % 10) : product;
      evenSteps.push({ pos, digit: d, product, reduced, splitText: product > 9 ? `${Math.floor(product / 10)} + ${product % 10} = ${reduced}` : `${product}` });
      evenSum += reduced;
    }
  }
  const totalSum = oddSum + evenSum;
  const expectedCheck = (10 - (totalSum % 10)) % 10;
  const actualCheck = digits.length >= 15 ? parseInt(digits[14], 10) : null;
  return {
    digits, first14, ready: true, oddDigits, evenSteps, oddSum, evenSum, totalSum,
    expectedCheck, actualCheck, valid: digits.length === 15 && actualCheck === expectedCheck,
  };
}

export function makeValidImei(first14) {
  const clean14 = String(first14 || '').replace(/\D/g, '').padEnd(14, '0').slice(0, 14);
  return `${clean14}${analyzeImeiLuhn(clean14).expectedCheck}`;
}
