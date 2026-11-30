import { describe, expect, it } from "vitest";
import { computeKas, memberTotals, summarizeLoan, type KopData } from "@/lib/koperasi";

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

describe("sisa saldo anggota", () => {
  const data: KopData = {
    members: [],
    savings: [{ id: "s", member_id: "M1", year: 2026, month: 1, paid_date: null, wajib: 500000, tabungan: 1000000, deposit: 100000, method: null, note: null }],
    deposits: [{ id: "d", member_id: "M1", year: 2026, paid_date: null, amount: 200000, status: null, method: null }],
    loans: [loan],
    payments: [pay(500000, 15000, "2026-08-06")],
    history: [],
  };

  it("mengurangi simpanan dan deposit tahunan dengan sisa pokok pinjaman aktif, bukan bunga", () => {
    expect(memberTotals("M1", data).saldoTersisa).toBe(800000);
  });
  it("bertambah setelah pembayaran pokok dan tidak memotong pinjaman lunas", () => {
    expect(memberTotals("M1", { ...data, payments: [pay(1500000, 15000, "2026-08-06")] }).saldoTersisa).toBe(1800000);
  });
  it("menggabungkan seluruh pinjaman aktif", () => {
    expect(memberTotals("M1", { ...data, loans: [...data.loans, { ...loan, id: "L2", amount: 300000 }] }).saldoTersisa).toBe(500000);
  });
  it("menampilkan saldo negatif jika sisa pinjaman melebihi simpanan", () => {
    expect(memberTotals("M1", { ...data, savings: [], deposits: [] }).saldoTersisa).toBe(-1000000);
  });
  it("tidak memasukkan simpanan atau pinjaman anggota lain", () => {
    expect(memberTotals("M2", data).saldoTersisa).toBe(0);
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
