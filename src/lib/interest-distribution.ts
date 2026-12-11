/** Allocate whole rupiah in member-code order, preserving the exact total. */
export function interestAllocations(total: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

export const INTEREST_DISTRIBUTION_YEAR = 2026;
export const INTEREST_DISTRIBUTION_DATE = "2026-12-31";