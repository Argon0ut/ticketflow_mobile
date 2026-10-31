import type { ScanResult } from '@/api';

// Hands the latest scan result to the result screen without serialising the
// ticket into route params.
let last: ScanResult | null = null;

export function setLastResult(result: ScanResult) {
  last = result;
}

export function getLastResult() {
  return last;
}
