export type Member = { id: string; code: number; name: string; username: string | null; user_id: string | null; is_dummy?: boolean; rekening?: string | null };
export type Saving = { id: string; member_id: string; year: number; month: number; paid_date: string | null; wajib: number; tabungan: number; deposit: number; method: string | null; note: string | null };
export type AnnualDeposit = { id: string; member_id: string; year: number; paid_date: string | null; amount: number; status: string | null; method: string | null };
export type Loan = { id: string; member_id: string; amount: number; tenor_months: number; loan_date: string | null; start_date: string | null; end_date: string | null; note: string | null };
export type LoanPayment = { id: string; loan_id: string; member_id: string; pay_date: string | null; pokok: number; bunga: number; denda: number; method: string | null; note: string | null };
export type LoanHistory = { id: string; member_id: string; date: string; amount: number; bunga: number; denda: number; note: string | null };
export type InterestDistribution = { id: string; year: number; total_amount: number; member_count: number; share_amount: number; distribution_date: string; distributed_at: string | null; created_by: string | null; created_at: string };
export type InterestRecipientView = { memberId: string | null; code: number; name: string; label: string; initial: string; amount: number; received: boolean; isMe: boolean };
export type InterestDistributionPage = { year: number; totalInterest: number; memberCount: number; shareAmount: number; distributionDate: string; distributedAt: string | null; distributed: boolean; canManage: boolean; recipients: InterestRecipientView[] };

export type KopData = {
  members: Member[];
  savings: Saving[];
  deposits: AnnualDeposit[];
  loans: Loan[];
  payments: LoanPayment[];
  history: LoanHistory[];
  distributions: InterestDistribution[];
};

export const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
export const tanggal = (d: string | null) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";

export type LoanSummary = Loan & {
  payments: LoanPayment[];
  paidPokok: number;
  totalBunga: number;
  totalDenda: number;
  remaining: number;
  active: boolean;
  installment: number;
};

/** Sisa pinjaman = nominal − total pokok yang sudah dibayar; aktif selama sisa > 0. */
export function summarizeLoan(loan: Loan, payments: LoanPayment[]): LoanSummary {
  const ps = payments.filter((p) => p.loan_id === loan.id).sort((a, b) => (a.pay_date ?? "").localeCompare(b.pay_date ?? ""));
  const paidPokok = ps.reduce((s, p) => s + Number(p.pokok), 0);
  const remaining = Math.max(0, Number(loan.amount) - paidPokok);
  return {
    ...loan,
    payments: ps,
    paidPokok,
    totalBunga: ps.reduce((s, p) => s + Number(p.bunga), 0),
    totalDenda: ps.reduce((s, p) => s + Number(p.denda), 0),
    remaining,
    active: remaining > 0,
    installment: Number(loan.amount) / Math.max(1, loan.tenor_months),
  };
}

export const savingTotal = (s: Saving) => Number(s.wajib) + Number(s.tabungan) + Number(s.deposit);

export function memberTotals(memberId: string, data: KopData) {
  const sv = data.savings.filter((s) => s.member_id === memberId);
  const loans = data.loans.filter((l) => l.member_id === memberId).map((l) => summarizeLoan(l, data.payments));
  const simpanan = sv.reduce((s, x) => s + savingTotal(x), 0);
  const annualDeposit = data.deposits.filter((d) => d.member_id === memberId).reduce((s, d) => s + Number(d.amount), 0);
  const remaining = loans.reduce((s, l) => s + l.remaining, 0);
  return {
    wajib: sv.reduce((s, x) => s + Number(x.wajib), 0),
    tabungan: sv.reduce((s, x) => s + Number(x.tabungan), 0),
    deposit: sv.reduce((s, x) => s + Number(x.deposit), 0),
    simpanan,
    annualDeposit,
    loans,
    activeLoans: loans.filter((l) => l.active),
    remaining,
  };
}

/** Saldo seluruh koperasi, bukan saldo rekening seorang anggota. */
export const cooperativeAvailableBalance = (totalFunds: number, outstandingLoans: number) => totalFunds - outstandingLoans;

/** Bunga tetap 1% per bulan dari nominal pinjaman (tidak berjalan/menurun); pinjaman koreksi dummy 0%. */
export const LOAN_INTEREST_RATE = 0.01;
export const monthlyInterest = (amount: number, isDummy = false) => (isDummy ? 0 : Math.round(Number(amount) * LOAN_INTEREST_RATE));

/** Pendapatan bunga dibagi rata ke setiap anggota asli. */
/** Bunga dibagikan per tahun; tahun sampai dengan ini sudah dibagikan ke anggota. */
export const LAST_DISTRIBUTED_INTEREST_YEAR = 2025;
export const isInterestDistributed = (year: number) => year <= LAST_DISTRIBUTED_INTEREST_YEAR;

export const interestSharePerMember = (totalInterest: number, memberCount: number) => (memberCount > 0 ? totalInterest / memberCount : 0);
export const interestRemaining = (totalInterest: number, distributedAmount: number) => Math.max(0, totalInterest - distributedAmount);
export const canManageInterestDistribution = (isAdmin: boolean, distributed: boolean) => isAdmin && !distributed;

/** Pinjaman beredar = sisa pinjaman aktif anggota asli; anggota koreksi (dummy) tidak dihitung. */
export const realMembers = (members: Member[]) => members.filter((m) => !m.is_dummy);

export type KasRow = {
  month: number;
  simpanan: number;
  deposit: number;
  bunga: number;
  denda: number;
  pokok: number;
  pinjamanKeluar: number;
  pembagianBunga: number;
  saldo: number;
};

const ym = (d: string | null) => (d ? { y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) } : null);

/**
 * Kas per bulan untuk satu tahun. Masuk: simpanan (wajib+tabungan+deposit), deposit tahunan,
 * angsuran pokok, bunga, denda (angsuran + mutasi). Keluar: pinjaman baru. Saldo berjalan
 * dimulai dari akumulasi semua tahun sebelumnya.
 */
export function computeKas(data: KopData, year: number) {
  const net = (y: number, m: number) => {
    const r = { simpanan: 0, deposit: 0, bunga: 0, denda: 0, pokok: 0, pinjamanKeluar: 0, pembagianBunga: 0 };
    for (const s of data.savings) if (s.year === y && s.month === m) r.simpanan += savingTotal(s);
    for (const d of data.deposits) { const t = ym(d.paid_date); if (t && t.y === y && t.m === m) r.deposit += Number(d.amount); }
    for (const p of data.payments) { const t = ym(p.pay_date); if (t && t.y === y && t.m === m) { r.pokok += Number(p.pokok); r.bunga += Number(p.bunga); r.denda += Number(p.denda); } }
    for (const h of data.history) { const t = ym(h.date); if (t && t.y === y && t.m === m) { r.bunga += Number(h.bunga); r.denda += Number(h.denda); } }
    for (const l of data.loans) { const t = ym(l.loan_date); if (t && t.y === y && t.m === m) r.pinjamanKeluar += Number(l.amount); }
    for (const d of data.distributions) {
      const t = ym(d.distribution_date);
      if (d.distributed_at && t && t.y === y && t.m === m) {
        // Kredit ke deposit anggota bukan setoran tunai; keluarkan dari arus masuk, lalu catat pembayaran terpisah.
        r.simpanan -= Number(d.total_amount);
        r.pembagianBunga += Number(d.total_amount);
      }
    }
    return r;
  };
  const flow = (r: ReturnType<typeof net>) => r.simpanan + r.deposit + r.bunga + r.denda + r.pokok - r.pinjamanKeluar - r.pembagianBunga;
  const years = new Set<number>();
  for (const s of data.savings) years.add(s.year);
  for (const x of [...data.deposits.map((d) => d.paid_date), ...data.payments.map((p) => p.pay_date), ...data.history.map((h) => h.date), ...data.loans.map((l) => l.loan_date), ...data.distributions.map((d) => d.distribution_date)]) {
    const t = ym(x); if (t) years.add(t.y);
  }
  let saldo = 0;
  for (const y of years) if (y < year) for (let m = 1; m <= 12; m++) saldo += flow(net(y, m));
  const opening = saldo;
  const rows: KasRow[] = [];
  for (let m = 1; m <= 12; m++) { const r = net(year, m); saldo += flow(r); rows.push({ month: m, ...r, saldo }); }
  return { opening, rows, closing: saldo, years: [...years].sort() };
}

export const usernameToEmail = (u: string) => (u.includes("@") ? u.trim().toLowerCase() : `${u.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")}@kss.local`);

/** Member passwords may be short (min 4); the sign-in service needs 6+, so a fixed prefix is added on both save and sign-in. */
export const MIN_MEMBER_PASSWORD = 4;
export const memberAuthPassword = (pw: string) => `kss#${pw}`;

/** Target simpanan per anggota untuk progress bar (nilai sementara, belum dari pengurus). - CUMA ADA 1 DI SINI, JANGAN BIKIN LAGI DI FILE LAIN */
export const SAVING_TARGET = 2_000_000;
export const savingProgress = (total: number, target = SAVING_TARGET) => (target > 0 ? Math.min(1, Math.max(0, total / target)) : 0);

/** Simpanan wajib per bulan — resmi 25rb mulai 2026. Jangan hardcode 50000 lagi di file lain. */
export const WAJIB_BULANAN = 25000;

/** Hitung tunggakan wajib untuk 1 anggota di 1 tahun. */
export function hitungTunggakan(memberId: string, data: KopData, year?: number) {
  const now = new Date();
  const tahunSekarang = now.getFullYear();
  const bulanSekarang = now.getMonth() + 1;

  // Koperasi baru dibikin Feb 2023, wajib mulai dihitung Maret 2023
  const TAHUN_MULAI = 2023;
  const BULAN_MULAI = 3;

  const daftarTahun = year ? [year] : Array.from(new Set(data.savings.filter(s => s.member_id === memberId).map(s => s.year))).concat([TAHUN_MULAI, tahunSekarang]).filter((y, i, a) => a.indexOf(y) === i).sort((a, b) => a - b);

  let total = 0;
  let jumlahBulan = 0;
  const namaBulanList: string[] = [];

  for (const y of daftarTahun) {
    if (y < TAHUN_MULAI || y > tahunSekarang) continue;
    const maxBulan = y === tahunSekarang ? bulanSekarang : 12;
    const minBulan = y === TAHUN_MULAI ? BULAN_MULAI : 1;
    for (let m = minBulan; m <= maxBulan; m++) {
      const row = data.savings.find(s => s.member_id === memberId && s.year === y && s.month === m);
      const sudahBayar = row && Number(row.wajib) >= WAJIB_BULANAN;
      if (!sudahBayar) {
        total += WAJIB_BULANAN;
        jumlahBulan += 1;
        namaBulanList.push(`${MONTHS[m - 1]} ${y}`);
      }
    }
  }

  return { total, jumlahBulan, namaBulan: namaBulanList.join(", ") };
}

/** Flat monthly interest always uses the original principal, not the outstanding balance. */
export function monthlyLoanPayment(loan: Pick<Loan, "amount" | "tenor_months">, isDummy = false) {
  const pokok = isDummy ? 0 : Math.round(Number(loan.amount) / Math.max(1, loan.tenor_months));
  const bunga = monthlyInterest(loan.amount, isDummy);
  return { pokok, bunga, total: pokok + bunga };
}
export const canManageLoan = (isAdmin: boolean) => isAdmin;
export const loanRequestTemplate = (member: Pick<Member, "name" | "rekening">) =>
  `*Pinjaman*\nNama: ${member.name}\nTenor:\nNominal:\nRekening: ${member.rekening ?? ""}`;
/** Link WhatsApp langsung: isi template sudah ter-encode, jadi tidak perlu salin manual. */
export const loanRequestUrl = (member: Pick<Member, "name" | "rekening">) =>
  `https://wa.me/?text=${encodeURIComponent(loanRequestTemplate(member))}`;
export const LOAN_WHATSAPP_GROUP = "https://chat.whatsapp.com/LpsRZWqv7p30N0qYhDDgro?s=cl&p=i&iam=2";
