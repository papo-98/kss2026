import { AnnouncementBanner } from "@/components/kop/AnnouncementBanner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Plus, Search, Users, Wallet } from "lucide-react";
import { cooperativeBalanceQuery, kopQuery, roleQuery, saveRow } from "@/lib/data";
import { hitungTunggakan, memberTotals, rupiah } from "@/lib/koperasi";
import { DashboardSummary } from "@/components/kop/DashboardSummary";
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
      await Promise.all([context.queryClient.ensureQueryData(cooperativeBalanceQuery)]);
    }
  },
  component: Dashboard,
});

function Dashboard() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);
  if (!role.isAdmin) {
    const me = data.members.find((m) => m.user_id === role.userId && !m.is_dummy);
    if (!me) return <p className="text-muted-foreground">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return (
      <div className="space-y-6">
        <AnnouncementBanner />
        <DashboardSummary data={data} member={me} />
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <AnnouncementBanner />
      <AdminGreeting data={data} />
      <DashboardSummary data={data} adminDetails={<AdminOverview />} />
    </div>
  );
}

// === C - FULL GLOW UP: GREETING + 3 CARD KECIL + AKTIVITAS ===
function AdminGreeting({ data }: { data: typeof import("@/lib/koperasi").KopData extends never ? never : any }) {
  const members = useMemo(() => data.members.filter((m: any) => !m.is_dummy), [data.members]);
  const totals = useMemo(() => members.map((m: any) => ({ m, t: memberTotals(m.id, data), tung: hitungTunggakan(m.id, data) })), [members, data]);
  const pinjamanBeredar = totals.reduce((s: number, x: any) => s + x.t.remaining, 0);
  const totalTunggakan = totals.reduce((s: number, x: any) => s + x.tung.total, 0);
  const anggotaNunggak = totals.filter((x: any) => x.tung.total > 0).length;
  const today = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Aktivitas terakhir: gabungin angsuran + simpanan + pinjaman baru, urut dari yang terbaru
  const aktivitas = useMemo(() => {
    const nameOf = (id: string) => members.find((m: any) => m.id === id)?.name ?? "Anggota";
    const items: { date: string; label: string; amount: number; type: "masuk" | "keluar"; sub: string }[] = [];
    for (const p of data.payments ?? []) {
      if (!p.pay_date) continue;
      items.push({ date: p.pay_date, label: `${nameOf(p.member_id)} bayar cicilan`, amount: Number(p.pokok) + Number(p.bunga) + Number(p.denda), type: "masuk", sub: `Pokok ${rupiah(Number(p.pokok))} + Bunga ${rupiah(Number(p.bunga))}` });
    }
    for (const l of data.loans ?? []) {
      if (!l.loan_date) continue;
      items.push({ date: l.loan_date, label: `${nameOf(l.member_id)} pinjam baru`, amount: Number(l.amount), type: "keluar", sub: `Tenor ${l.tenor_months} bulan` });
    }
    for (const d of data.distributions ?? []) {
      if (!d.distribution_date || !d.distributed_at) continue;
      items.push({ date: d.distribution_date, label: `Pembagian Profit Bunga ${d.year}`, amount: Number(d.total_amount), type: "keluar", sub: `Dibagi ke ${d.member_count} anggota` });
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [data, members]);

  return (
    <div className="space-y-5">
      {/* GREETING */}
      <div className="overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground sm:p-6">
        <p className="text-xs uppercase tracking-wider text-gold">{today}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Halo Admin, selamat datang di KSS 👋</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">
          {anggotaNunggak > 0
            ? `Ada ${anggotaNunggak} anggota dengan tunggakan wajib, total ${rupiah(totalTunggakan)}. Yuk ingetin sebelum numpuk.`
            : "Semua anggota lunas tunggakan wajib. Mantap, koperasi aman! 🎉"}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-xs font-medium">
            <Users className="size-3.5" /> {members.length} Anggota Aktif
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1.5 text-xs font-medium text-gold">
            <Wallet className="size-3.5" /> Pinjaman Beredar {rupiah(pinjamanBeredar)}
          </span>
          {anggotaNunggak > 0 && (
            <a href="#anggota" className="inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-3 py-1.5 text-xs font-bold text-white">
              <Bell className="size-3.5" /> {anggotaNunggak} Tunggakan - Cek Daftar
            </a>
          )}
        </div>
      </div>

      {/* 3 CARD KECIL */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><ArrowUpRight className="size-4 text-primary" /> Pinjaman Beredar</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(pinjamanBeredar)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Duit yang lagi dipinjam anggota, belum balik.</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Users className="size-4 text-primary" /> Anggota Aktif</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{members.length} Orang</p>
          <p className="mt-1 text-xs text-muted-foreground">Tanpa akun koreksi / dummy.</p>
        </div>
        <div className={`rounded-2xl border p-4 ${anggotaNunggak > 0 ? "border-red-200 bg-red-50/60" : "bg-card"}`}>
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><AlertTriangle className="size-4 text-red-500" /> Tunggakan Wajib</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(totalTunggakan)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{anggotaNunggak > 0 ? `${anggotaNunggak} anggota belum lunas wajib.` : "Semua lunas, aman."}</p>
        </div>
      </div>

      {/* AKTIVITAS TERAKHIR */}
      <section className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Aktivitas Terakhir</h2>
          <span className="text-xs text-muted-foreground">5 transaksi terbaru</span>
        </div>
        {aktivitas.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Belum ada aktivitas.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {aktivitas.map((a, i) => (
              <li key={i} className="flex items-center gap-3 py-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full ${a.type === "masuk" ? "bg-leaf/15 text-primary" : "bg-gold-soft text-primary"}`}>
                  {a.type === "masuk" ? <ArrowDownRight className="size-4" /> : <ArrowUpRight className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{a.label}</p>
                  <p className="text-xs text-muted-foreground">{a.sub} • {a.date}</p>
                </div>
                <p className={`shrink-0 text-sm font-bold tabular-nums ${a.type === "masuk" ? "text-primary" : "text-gold"}`}>
                  {a.type === "masuk" ? "+" : "-"}{rupiah(a.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AdminOverview() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(kopQuery);
  const [search, setSearch] = useState("");
  const allRows = data.members.map((m) => ({ m, t: memberTotals(m.id, data) }));
  const rows = allRows.filter((r) => !r.m.is_dummy);
  const nextCode = Math.max(0, ...data.members.map((m) => m.code)) + 1;
  const q = search.trim().toLowerCase();
  const filteredRows = q ? rows.filter(({ m }) => m.name.toLowerCase().includes(q) || String(m.code).padStart(2, "0").includes(q)) : rows;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <h2 className="text-2xl">Daftar Anggota</h2>
        </div>
        <RecordDialog
          title="Tambah anggota"
          fields={[{ name: "code", label: "Nomor anggota", type: "number", required: true }, { name: "name", label: "Nama", required: true }]}
          initial={{ code: nextCode }}
          onSubmit={async (v) => { await saveRow("members", v); await qc.invalidateQueries({ queryKey: ["koperasi"] }); }}
          trigger={<Button><Plus className="size-4" /> Tambah anggota</Button>}
        />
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
                      <span className={hasActive ? "rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-medium text-accent-foreground" : "rounded-full bg-leaf/15 px-2 py-0.5 text-[11px] font-medium text-primary"}>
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
    </div>
  );
}
