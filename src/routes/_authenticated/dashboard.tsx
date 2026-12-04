import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { savingsLeaderboardQuery, cooperativeBalanceQuery, kopQuery, roleQuery, saveRow } from "@/lib/data";
import { loanRequestUrl, computeKas, memberTotals, rupiah } from "@/lib/koperasi";
import { DashboardExtras } from "@/components/kop/DashboardExtras";
import { LoanActions } from "@/components/kop/LoanActions";
import { LoanCard } from "@/components/kop/LoanCard";
import { MemberView } from "@/components/kop/MemberView";
import { Stat } from "@/components/kop/Stat";
import { RecordDialog } from "@/components/kop/RecordDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Beranda — Koperasi KSS" },
      { name: "description", content: "Ringkasan simpanan dan pinjaman Koperasi KSS." },
      { property: "og:title", content: "Beranda — Koperasi KSS" },
      { property: "og:description", content: "Ringkasan simpanan dan pinjaman Koperasi KSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    const [role, data] = await Promise.all([context.queryClient.ensureQueryData(roleQuery), context.queryClient.ensureQueryData(kopQuery)]);
    if (role.isAdmin || data.members.some((m) => m.user_id === role.userId)) {
      await Promise.all([context.queryClient.ensureQueryData(cooperativeBalanceQuery), context.queryClient.ensureQueryData(savingsLeaderboardQuery)]);
    }
  },
  component: Dashboard,
});

function Dashboard() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);
  if (!role.isAdmin) {
    const me = data.members.find((m) => m.user_id === role.userId);
    if (!me) return <p className="text-muted-foreground">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return (
      <div className="space-y-8">
        <MemberView member={me} data={data} mode="beranda" showPopup={true} />
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <AvailableBalance />
      <DashboardExtras />
      <AdminOverview />
    </div>
  );
}

function AvailableBalance() {
  const { data } = useSuspenseQuery(kopQuery);
  const { data: role } = useSuspenseQuery(roleQuery);
  const me = data.members.find((m) => m.user_id === role.userId);
  function requestLoan() {
    if (!me) { toast.error("Akun Anda belum terhubung ke anggota. Pengajuan harus memakai akun anggota sendiri."); return; }
    if (!me.rekening) { toast.error("Rekening belum diisi. Hubungi pengurus koperasi."); return; }
    toast.success("Pilih grup KSS, template sudah terisi otomatis!");
    window.location.href = loanRequestUrl(me);
  }
  const { data: b } = useSuspenseQuery(cooperativeBalanceQuery);
  return (
    <section id="beranda" className="grid scroll-mt-24 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-label="Saldo tersedia koperasi">
      <div className="bg-hero card-soft relative overflow-hidden p-6 text-primary-foreground sm:p-8">
        <Wallet className="absolute top-6 right-6 size-10 text-gold" aria-hidden />
        <div className="pointer-events-none absolute -right-16 -bottom-16 size-52 rounded-full border border-gold/30" />
        <h2 className="pr-14 text-sm font-medium text-primary-foreground/80">Saldo Tersedia (Kas di Rekening)</h2>
        <p className="mt-3 font-sans text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{rupiah(b.available)}</p>
        <p className="mt-3 text-xs leading-relaxed text-primary-foreground/75 sm:text-sm">Uang yang benar-benar ada di rekening bank dan bisa dipinjamkan • Total simpanan {rupiah(b.totalFunds)} • Pinjaman beredar {rupiah(b.outstanding)}</p>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <Link to="/dashboard" hash="simpanan" className="rounded-full bg-primary-foreground px-4 py-2 text-xs font-semibold text-primary transition hover:bg-gold hover:text-primary-foreground">Lihat Rincian</Link>
          <Button variant="outline" size="sm" onClick={requestLoan} className="rounded-full border-gold/70 bg-transparent text-primary-foreground hover:bg-gold/20 hover:text-primary-foreground">Ajukan Pinjaman</Button>
        </div>
      </div>
      <InterestByYear rows={b.interestByYear} memberCount={b.memberCount} totalAll={b.totalInterestAllYears} />
    </section>
  );
}

function InterestByYear({ rows, memberCount, totalAll }: { rows: { year: number; total: number; share: number; distributed: boolean }[]; memberCount: number; totalAll: number }) {
  const year = new Date().getFullYear();
  const cur = rows.find((r) => r.year === year) ?? { year, total: 0, share: 0, distributed: false };
  const past = rows.filter((r) => r.year !== year).sort((a, b) => b.year - a.year);
  return (
    <div className="card-soft relative min-w-0 border border-gold/30 bg-gold-soft p-6">
      <span className="absolute top-5 right-5 grid size-10 place-items-center rounded-full bg-gold/25 text-primary"><TrendingUp className="size-5" aria-hidden /></span>
      <h2 className="pr-12 text-sm font-medium text-muted-foreground">Pendapatan bunga semua tahun</h2>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-primary tabular-nums">{rupiah(totalAll)}</p>
      <p className="mt-2 text-xs text-muted-foreground sm:text-sm">Total semua tahun • Bunga {cur.year} {rupiah(cur.total)} dibagi rata ke {memberCount} anggota • {cur.distributed ? "sudah dibagikan" : "belum dibagikan"}</p>
      {past.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-gold/30 pt-4">
          {past.map((r) => (
            <li key={r.year} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-sm">
              <span className="font-semibold">{r.year}</span>
              <span className="truncate tabular-nums text-muted-foreground">{rupiah(r.share)}/anggota</span>
              <span className={r.distributed ? "rounded-full bg-leaf/15 px-2 py-0.5 text-[11px] font-medium text-primary" : "rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"}>{r.distributed ? "Sudah Dibagikan" : "Belum Dibagikan"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AdminOverview() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(kopQuery);
  const [search, setSearch] = useState("");
  const year = new Date().getFullYear();
  const kas = computeKas(data, year);
  const allRows = data.members.map((m) => ({ m, t: memberTotals(m.id, data) }));
  const rows = allRows.filter((r) => !r.m.is_dummy);
  const dummyRows = allRows.filter((r) => r.m.is_dummy);
  const totalSimpanan = allRows.reduce((s, r) => s + r.t.simpanan + r.t.annualDeposit, 0);
  const outstanding = rows.reduce((s, r) => s + r.t.remaining, 0);
  const activeCount = rows.reduce((s, r) => s + r.t.activeLoans.length, 0);
  const nextCode = Math.max(0, ...data.members.map((m) => m.code)) + 1;
  const q = search.trim().toLowerCase();
  const filteredRows = q ? rows.filter(({ m }) => m.name.toLowerCase().includes(q) || String(m.code).padStart(2, "0").includes(q)) : rows;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <p className="text-sm text-muted-foreground">Panel admin</p>
          <h1 className="text-4xl">Ringkasan koperasi</h1>
        </div>
        <RecordDialog
          title="Tambah anggota"
          fields={[{ name: "code", label: "Nomor anggota", type: "number", required: true }, { name: "name", label: "Nama", required: true }]}
          initial={{ code: nextCode }}
          onSubmit={async (v) => { await saveRow("members", v); await qc.invalidateQueries({ queryKey: ["koperasi"] }); }}
          trigger={<Button><Plus className="size-4" /> Tambah anggota</Button>}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="primary" label="Saldo kas" value={rupiah(kas.closing)} hint={`Per akhir ${year}`} />
        <Stat label="Total simpanan" value={rupiah(totalSimpanan)} hint="Termasuk deposit tahunan" />
        <Stat label="Pinjaman beredar" value={rupiah(outstanding)} hint={`${activeCount} pinjaman aktif`} />
        <Stat label="Anggota" value={String(rows.length)} />
      </div>
      <section id="anggota" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl">Anggota</h2>
          <p className="text-xs text-muted-foreground">Menampilkan {filteredRows.length} dari {rows.length} anggota</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau nomor anggota..."
            className="w-full rounded-xl border bg-card py-2.5 pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        </div>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr><th className="px-4 py-2 font-medium">No</th><th className="px-3 py-2 font-medium">Nama</th><th className="px-3 py-2 text-right font-medium">Simpanan</th><th className="px-3 py-2 text-right font-medium">Deposit thn</th><th className="px-3 py-2 text-right font-medium">Sisa pinjaman</th><th className="px-3 py-2 font-medium">Status</th><th className="px-3 py-2 font-medium">Login</th></tr>
            </thead>
            <tbody>
              {filteredRows.map(({ m, t }) => {
                const hasActive = t.activeLoans.length > 0 || t.remaining > 0;
                return (
                  <tr key={m.id} className="border-t transition-colors hover:bg-muted/40">
                    <td className="px-4 py-2.5 text-muted-foreground">#{String(m.code).padStart(2, "0")}</td>
                    <td className="px-3 py-2.5"><Link to="/anggota/$id" params={{ id: m.id }} className="text-sm font-medium hover:text-primary hover:underline">{m.name}</Link></td>
                    <td className="px-3 py-2.5 text-right">{rupiah(t.simpanan)}</td>
                    <td className="px-3 py-2.5 text-right">{rupiah(t.annualDeposit)}</td>
                    <td className={t.remaining > 0 ? "px-3 py-2.5 text-right font-medium text-primary" : "px-3 py-2.5 text-right text-muted-foreground"}>{rupiah(t.remaining)}</td>
                    <td className="px-3 py-2.5">
                      <span className={hasActive ? "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800" : "rounded-full bg-leaf/15 px-2 py-0.5 text-[11px] font-medium text-primary"}>
                        {hasActive ? "Ada Pinjaman Aktif" : "Lunas"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{m.user_id ? m.username : "Belum"}</td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">Tidak ada anggota yang cocok dengan “{search}”.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {dummyRows.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl">Koreksi / Pembagian Profit (Bukan Pinjaman Asli)</h2>
          <p className="text-sm text-muted-foreground">Tetap mengurangi saldo kas, tetapi tidak dihitung sebagai pinjaman beredar dan tidak dikenai bunga (0%).</p>
          {dummyRows.flatMap(({ m, t }) => t.loans.map((l) => (
            <div key={l.id} className="space-y-1">
              <Link to="/anggota/$id" params={{ id: m.id }} className="text-sm font-medium hover:text-primary hover:underline">{m.name} #{m.code}</Link>
              <LoanCard loan={{ ...l, installment: 0 }} isAdmin isDummy actions={<LoanActions loan={l} member={m} />} />
            </div>
          )))}
        </section>
      )}
    </div>
  );
}
