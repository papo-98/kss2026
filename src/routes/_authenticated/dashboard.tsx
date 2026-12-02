import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { cooperativeBalanceQuery, kopQuery, roleQuery, saveRow } from "@/lib/data";
import { computeKas, memberTotals, rupiah } from "@/lib/koperasi";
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
      await context.queryClient.ensureQueryData(cooperativeBalanceQuery);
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
    return <div className="space-y-8"><AvailableBalance /><MemberView member={me} data={data} /></div>;
  }
  return <div className="space-y-8"><AvailableBalance /><AdminOverview /></div>;
}

function AvailableBalance() {
  const { data: b } = useSuspenseQuery(cooperativeBalanceQuery);
  return (
    <section className="grid gap-6 border-b pb-6 sm:grid-cols-[minmax(0,1fr)_auto]" aria-label="Saldo tersedia koperasi">
      <div className="min-w-0">
        <h2 className="text-sm text-muted-foreground">Saldo Tersedia (Kas di Rekening)</h2>
        <p className="mt-2 font-display text-4xl text-primary">{rupiah(b.available)}</p>
        <p className="mt-2 text-sm text-muted-foreground">Uang yang benar-benar ada di rekening bank dan bisa dipinjamkan · Total simpanan {rupiah(b.totalFunds)} · Pinjaman beredar {rupiah(b.outstanding)}</p>
      </div>
      <InterestByYear rows={b.interestByYear} memberCount={b.memberCount} />
    </section>
  );
}

function InterestByYear({ rows, memberCount }: { rows: { year: number; total: number; share: number; distributed: boolean }[]; memberCount: number }) {
  const year = new Date().getFullYear();
  const cur = rows.find((r) => r.year === year) ?? { year, total: 0, share: 0, distributed: false };
  const past = rows.filter((r) => r.year !== year).sort((a, b) => b.year - a.year);
  return (
    <div className="min-w-0 sm:text-right">
      <h2 className="text-sm text-muted-foreground">Pendapatan bunga {cur.year} per anggota</h2>
      <p className="mt-2 font-display text-3xl">{rupiah(cur.share)}</p>
      <p className="mt-2 text-sm text-muted-foreground">Bunga {cur.year} {rupiah(cur.total)} dibagi rata ke {memberCount} anggota · {cur.distributed ? "sudah dibagikan" : "belum dibagikan"}</p>
      {past.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-xs text-muted-foreground">
          {past.map((r) => <li key={r.year}>{r.year}: {rupiah(r.share)}/anggota · {r.distributed ? "sudah dibagikan" : "belum dibagikan"}</li>)}
        </ul>
      )}
    </div>
  );
}

function AdminOverview() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(kopQuery);
  const year = new Date().getFullYear();
  const kas = computeKas(data, year);
  const allRows = data.members.map((m) => ({ m, t: memberTotals(m.id, data) }));
  const rows = allRows.filter((r) => !r.m.is_dummy);
  const dummyRows = allRows.filter((r) => r.m.is_dummy);
  const totalSimpanan = allRows.reduce((s, r) => s + r.t.simpanan + r.t.annualDeposit, 0);
  const outstanding = rows.reduce((s, r) => s + r.t.remaining, 0);
  const activeCount = rows.reduce((s, r) => s + r.t.activeLoans.length, 0);
  const nextCode = Math.max(0, ...data.members.map((m) => m.code)) + 1;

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
      <section className="space-y-3">
        <h2 className="text-2xl">Anggota</h2>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr><th className="px-4 py-2 font-medium">No</th><th className="px-3 py-2 font-medium">Nama</th><th className="px-3 py-2 text-right font-medium">Simpanan</th><th className="px-3 py-2 text-right font-medium">Deposit thn</th><th className="px-3 py-2 text-right font-medium">Sisa pinjaman</th><th className="px-3 py-2 font-medium">Login</th></tr>
            </thead>
            <tbody>
              {rows.map(({ m, t }) => (
                <tr key={m.id} className="border-t transition-colors hover:bg-muted/40">
                  <td className="px-4 py-2.5 text-muted-foreground">#{String(m.code).padStart(2, "0")}</td>
                  <td className="px-3 py-2.5"><Link to="/anggota/$id" params={{ id: m.id }} className="font-medium hover:text-primary hover:underline">{m.name}</Link></td>
                  <td className="px-3 py-2.5 text-right">{rupiah(t.simpanan)}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(t.annualDeposit)}</td>
                  <td className={t.remaining > 0 ? "px-3 py-2.5 text-right font-medium text-primary" : "px-3 py-2.5 text-right text-muted-foreground"}>{rupiah(t.remaining)}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{m.user_id ? m.username : "Belum"}</td>
                </tr>
              ))}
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
              <LoanCard loan={{ ...l, installment: 0 }} />
            </div>
          )))}
        </section>
      )}
    </div>
  );
}
