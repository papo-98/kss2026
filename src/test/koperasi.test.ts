import { describe, expect, it } from "vitest";
import { computeKas, summarizeLoan, type KopData } from "@/lib/koperasi";

const loan = { id: "L1", member_id: "M1", amount: 1500000, tenor_months: 6, loan_date: "2026-07-12", start_date: null, end_date: null, note: null };
const pay = (pokok: number, bunga: number, d: string) => ({ id: d, loan_id: "L1", member_id: "M1", pay_date: d, pokok, bunga, denda: 0, method: null, note: null });

describe("pinjaman", () => {
  it("sisa pinjaman = nominal dikurangi pokok yang dibayar", () => {
    const s = summarizeLoan(loan, [pay(250000, 15000, "2026-08-06"), pay(250000, 15000, "2026-09-10")]);
    expect(s.remaining).toBe(1000000);
    expect(s.totalBunga).toBe(30000);
    expect(s.active).toBe(true);
  });
  it("lunas saat seluruh pokok terbayar", () => {
    expect(summarizeLoan(loan, [pay(1500000, 0, "2026-08-06")]).active).toBe(false);
  });
});

describe("kas", () => {
  it("saldo = simpanan + angsuran + bunga − pinjaman keluar, berjalan antar tahun", () => {
    const data: KopData = {
      members: [],
      savings: [{ id: "s", member_id: "M1", year: 2025, month: 1, paid_date: null, wajib: 25000, tabungan: 0, deposit: 0, method: null, note: null }],
      deposits: [],
      loans: [loan],
      payments: [pay(250000, 15000, "2026-08-06")],
      history: [],
    };
    const k = computeKas(data, 2026);
    expect(k.opening).toBe(25000);
    expect(k.rows[6]?.saldo).toBe(25000 - 1500000);
    expect(k.closing).toBe(25000 - 1500000 + 265000);
  });
});
