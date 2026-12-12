import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { cooperativeBalanceQuery, kopQuery, roleQuery, saveRow } from "@/lib/data";
import { memberTotals } from "@/lib/koperasi";
import { rupiah } from "@/lib/koperasi";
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
    return <DashboardSummary data={data} member={me} />;
  }
  return <DashboardSummary data={data} adminDetails={<AdminOverview />} />;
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
