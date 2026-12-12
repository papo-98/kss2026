import { describe, expect, it } from "vitest";
import { distributionHistory } from "@/lib/distribution-history";
import { realMembers, type KopData, type Loan } from "@/lib/koperasi";

const loan = (year: number, amount: number, memberId = `dummy-${year}`): Loan => ({ id: String(year), member_id: memberId, amount, loan_date: `${year}-12-30`, tenor_months: 1, start_date: null, end_date: null, note: null });
const data: KopData = {
  members: ["Sujana", "Loly", "Harta", "Reny", "Mahardika", "Dessy", "Papo"].map((name, i) => ({ id: `member-${i}`, code: i + 1, name, username: null, user_id: null, is_dummy: false })).concat([2023, 2024, 2025, 2026].map((year) => ({ id: `dummy-${year}`, code: year, name: "Pembagian Profit", username: null, user_id: null, is_dummy: true }))),
  loans: [loan(2023, 236000), loan(2024, 340500), loan(2025, 780000), loan(2026, 1654948), loan(2025, 1000000, "member-0")],
  savings: [], deposits: [], payments: [], history: [], distributions: [],
};
describe("Riwayat pembagian lama", () => {
  it("keeps seven real members and excludes every dummy", () => { expect(realMembers(data.members).map((m) => m.name)).toEqual(["Sujana", "Loly", "Harta", "Reny", "Mahardika", "Dessy", "Papo"]); });
  it("moves only original 2023–2025 dummy totals in descending year order", () => { expect(distributionHistory(data)).toEqual([{ year: 2025, total: 780000 }, { year: 2024, total: 340500 }, { year: 2023, total: 236000 }]); });
  it("does not change the underlying records", () => { const before = structuredClone(data); distributionHistory(data); expect(data).toEqual(before); });
});