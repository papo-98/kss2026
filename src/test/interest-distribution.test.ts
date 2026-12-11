import { describe, expect, it } from "vitest";
import { interestAllocations, INTEREST_DISTRIBUTION_DATE } from "@/lib/interest-distribution";

describe("Pembagian bunga 2026", () => {
  it("allocates 136143 to the first six members and 136142 to the seventh", () => {
    expect(interestAllocations(953000, 7)).toEqual([136143, 136143, 136143, 136143, 136143, 136143, 136142]);
  });
  it("preserves the exact 953000 total", () => {
    expect(interestAllocations(953000, 7).reduce((sum, amount) => sum + amount, 0)).toBe(953000);
  });
  it("uses December 31 2026", () => {
    expect(INTEREST_DISTRIBUTION_DATE).toBe("2026-12-31");
  });
});