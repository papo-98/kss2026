import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { kopQuery, roleQuery } from "@/lib/data";
import { memberTotals, rupiah } from "@/lib/koperasi";
import { MemberView } from "@/components/kop/MemberView";

export const Route = createFileRoute("/_authenticated/anggota/")({
  head: () => ({ meta: [
    { title: "Anggota — Koperasi KSS" },
    { name: "description", content: "Profil dan daftar anggota Koperasi KSS." },
    { property: "og:title", content: "Anggota — Koperasi KSS" },
    { property: "og:description", content: "Profil dan daftar anggota Koperasi KSS." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(roleQuery);
    await context.queryClient.ensureQueryData(kopQuery);
  },
  component: AnggotaPage,
});

function AnggotaPage() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);
  const [search, setSearch] = useState("");

  if (!role.isAdmin) {
    const me = data.members.find((m) => m.user_id === role.userId);
    if (!me) return <p className="text-muted-foreground">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) }));
  const q = search.trim().toLowerCase();
  const filtered = q ? rows.filter(({ m }) => m.name.toLowerCase().includes(q) || String(m.code).includes(q)) : rows;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Page Anggota</p>
        <h1 className="text-4xl">Daftar Anggota</h1>
        <p className="mt-2 text-sm text-muted-foreground">Menampilkan {filtered.length} dari {rows.length} anggota</p>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau nomor anggota..." className="w-full rounded-xl border bg-card py-2.5 pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-primary" />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2 font-medium">No</th><th className="px-3 py-2 font-medium">Nama</th><th className="px-3 py-2 text-right font-medium">Simpanan</th><th className="px-3 py-2 text-right font-medium">Sisa Pinjaman</th><th className="px-3 py-2 font-medium">Status</th><th className="px-3 py-2 font-medium">Login</th></tr>
          </thead>
          <tbody>
            {filtered.map(({ m, t }) => {
              const hasActive = t.activeLoans.length > 0 || t.remaining > 0;
              return (
                <tr key={m.id} className="border-t hover:bg-muted/40">
                  <td className="px-4 py-2.5 text-muted-foreground">#{String(m.code).padStart(2, "0")}</td>
                  <td className="px-3 py-2.5"><Link to="/anggota/$id" params={{ id: m.id }} className="font-medium hover:text-primary hover:underline">{m.name}</Link></td>
                  <td className="px-3 py-2.5 text-right">{rupiah(t.simpanan)}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(t.remaining)}</td>
                  <td className="px-3 py-2.5"><span className={hasActive ? "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800" : "rounded-full bg-leaf/15 px-2 py-0.5 text-[11px] font-medium text-primary"}>{hasActive ? "Ada Pinjaman Aktif" : "Lunas"}</span></td>
                  <td className="px-3 py-2.5 text-muted-foreground">{m.user_id ? m.username : "Belum"}</td>
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Tidak ada anggota yang cocok.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
