import type { KopData } from "./koperasi";

/** Historical payouts retain the original dummy loan amounts, not their remaining balances. */
export function distributionHistory(data: KopData) {
  const dummyIds = new Set(data.members.filter((member) => member.is_dummy).map((member) => member.id));
  const totals = new Map<number, number>();
  for (const loan of data.loans) {
    if (!dummyIds.has(loan.member_id) || !loan.loan_date) continue;
    const year = Number(loan.loan_date.slice(0, 4));
    if (year < 2023 || year > 2025) continue;
    totals.set(year, (totals.get(year) ?? 0) + Number(loan.amount));
  }
  return [...totals].map(([year, total]) => ({ year, total })).sort((a, b) => b.year - a.year);
}