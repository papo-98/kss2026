import { describe, expect, it } from "vitest";
import { monthlyLoanPayment, canManageLoan, loanRequestTemplate, loanRequestUrl, computeKas, cooperativeAvailableBalance, interestSharePerMember, interestRemaining, canManageInterestDistribution, isInterestDistributed, monthlyInterest, summarizeLoan, type KopData } from "@/lib/koperasi";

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

describe("saldo tersedia koperasi", () => {
  it("seluruh dana anggota dikurangi seluruh sisa pinjaman aktif", () => {
    expect(cooperativeAvailableBalance(1800000 + 2200000, 1000000 + 500000)).toBe(2500000);
  });
  it("bertambah ketika pokok pinjaman dibayar", () => {
    expect(cooperativeAvailableBalance(4000000, 1500000 - 250000)).toBe(2750000);
  });
  it("tidak memotong pinjaman yang sudah lunas", () => {
    expect(cooperativeAvailableBalance(4000000, summarizeLoan(loan, [pay(1500000, 15000, "2026-08-06")]).remaining)).toBe(4000000);
  });
  it("tidak menyembunyikan saldo negatif", () => {
    expect(cooperativeAvailableBalance(500000, 1500000)).toBe(-1000000);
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
      distributions: [],
    };
    const k = computeKas(data, 2026);
    expect(k.opening).toBe(25000);
    expect(k.rows[6]?.saldo).toBe(25000 - 1500000);
    expect(k.closing).toBe(25000 - 1500000 + 265000);
  });
});

describe("bunga", () => {
  it("1% per bulan dari nominal, tetap (tidak berjalan)", () => {
    expect(monthlyInterest(1500000)).toBe(15000);
  });
  it("pinjaman koreksi dummy 0%", () => {
    expect(monthlyInterest(780000, true)).toBe(0);
  });
  it("pendapatan bunga dibagi rata ke setiap anggota", () => {
    expect(interestSharePerMember(90000, 9)).toBe(10000);
  });
});

describe("pembagian bunga per tahun", () => {
  it("tahun sampai 2025 sudah dibagikan, 2026 belum", () => {
    expect(isInterestDistributed(2025)).toBe(true);
    expect(isInterestDistributed(2026)).toBe(false);
  });
});

describe("monthly flat payment and permissions", () => {
  it("1700000 for one month totals 1717000", () => {
    expect(monthlyLoanPayment({ amount: 1700000, tenor_months: 1 })).toEqual({ pokok: 1700000, bunga: 17000, total: 1717000 });
  });
  it("interest stays based on original principal after payments", () => {
    const summary = summarizeLoan(loan, [pay(250000, 15000, "2026-08-06")]);
    expect(monthlyLoanPayment(summary)).toEqual({ pokok: 250000, bunga: 15000, total: 265000 });
  });
  it("dummy correction has no monthly bill or interest", () => {
    expect(monthlyLoanPayment({ amount: 780000, tenor_months: 1 }, true).total).toBe(0);
  });
  it("members cannot manage loans", () => { expect(canManageLoan(false)).toBe(false); });
  it("admins can manage loans", () => { expect(canManageLoan(true)).toBe(true); });
  it("request uses only the supplied member account", () => {
    const request = loanRequestTemplate({ name: "Sujana", rekening: "BCA 6485011441" });
    expect(request).toContain("Rekening: BCA 6485011441");
    expect(request).not.toContain("6485011459");
  });
  it("request link opens WhatsApp with the template already encoded", () => {
    const url = loanRequestUrl({ name: "Sujana", rekening: "BCA 6485011441" });
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(url).toContain(encodeURIComponent("*Pinjaman*"));
    expect(decodeURIComponent(url.slice("https://wa.me/?text=".length))).toBe(
      "*Pinjaman*\nNama: Sujana\nTenor:\nNominal:\nRekening: BCA 6485011441",
    );
  });
  it("2026 profit split is 136143 rounded for seven members", () => {
    expect(Math.round(interestSharePerMember(953000, 7))).toBe(136143);
  });
  it("a completed 953000 distribution leaves no undistributed interest", () => {
    expect(interestRemaining(953000, 953000)).toBe(0);
  });
  it("only admins can manage an undistributed interest payout", () => {
    expect(canManageInterestDistribution(false, false)).toBe(false);
    expect(canManageInterestDistribution(true, false)).toBe(true);
    expect(canManageInterestDistribution(true, true)).toBe(false);
  });
});

describe("pembagian bunga pada kas", () => {
  it("records 953000 as a separate payout and leaves cash unchanged until distributed", () => {
    const distribution = { id: "D2026", year: 2026, total_amount: 953000, member_count: 7, share_amount: 136143, distribution_date: "2026-12-31", distributed_at: null, created_by: null, created_at: "2026-12-11T00:00:00Z" };
    const before: KopData = { members: [], savings: [{ id: "balance", member_id: "M1", year: 2026, month: 1, paid_date: null, wajib: 0, tabungan: 2969552, deposit: 0, method: null, note: null }], deposits: [], loans: [], payments: [], history: [], distributions: [distribution] };
    expect(computeKas(before, 2026).closing).toBe(2969552);
    expect(computeKas(before, 2026).rows[11]?.pembagianBunga).toBe(0);
    const after: KopData = { ...before, savings: [...before.savings, { id: "credit", member_id: "M1", year: 2026, month: 12, paid_date: null, wajib: 0, tabungan: 0, deposit: 953000, method: "Pembagian Bunga", note: null }], distributions: [{ ...distribution, distributed_at: "2026-12-31T00:00:00Z" }] };
    expect(computeKas(after, 2026).rows[11]?.pembagianBunga).toBe(953000);
    expect(computeKas(after, 2026).closing).toBe(2016552);
  });
  it("does not change cash before distribution and reduces it exactly once afterwards", () => {
    const base: KopData = {
      members: [],
      savings: [{ id: "cash", member_id: "M1", year: 2026, month: 1, paid_date: "2026-01-01", wajib: 25000, tabungan: 0, deposit: 0, method: null, note: null }],
      deposits: [], loans: [], payments: [], history: [], distributions: [],
    };
    expect(computeKas(base, 2026).closing).toBe(25000);
    const after: KopData = {
      ...base,
      savings: [...base.savings, { id: "credit", member_id: "M1", year: 2026, month: 12, paid_date: "2026-12-31", wajib: 0, tabungan: 0, deposit: 10000, method: "Pembagian Bunga", note: null }],
      distributions: [{ id: "D1", year: 2026, total_amount: 10000, member_count: 1, share_amount: 10000, distribution_date: "2026-12-31", distributed_at: "2026-12-31T10:00:00Z", created_by: null, created_at: "2026-12-31T10:00:00Z" }],
    };
    const kas = computeKas(after, 2026);
    expect(kas.rows[11]?.pembagianBunga).toBe(10000);
    expect(kas.rows[11]?.simpanan).toBe(0);
    expect(kas.closing).toBe(15000);
  });
});
