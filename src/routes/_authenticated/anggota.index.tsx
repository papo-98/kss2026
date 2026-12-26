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
    if (!me) return <p className="text-[#6C7E75]">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) }));
  const q = search.trim().toLowerCase();
  const filtered = q ? rows.filter(({ m }) => m.name.toLowerCase().includes(q) || String(m.code).includes(q)) : rows;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#6C7E75]">Page Anggota</p>
        <h1 className="text-3xl font-extrabold text-[#0B130F] sm:text-4xl">Daftar Anggota</h1>
        <p className="mt-1.5 text-sm text-[#6C7E75]">Menampilkan {filtered.length} dari {rows.length} anggota</p>
      </div>

      <div className="overflow-hidden rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B130F]/[0.06] bg-white p-5">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#6C7E75]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau nomor anggota..."
              className="w-full rounded-[14px] border border-[#0B130F]/10 bg-[#FDFDFD] py-2 pr-4 pl-10 text-sm font-medium text-[#0B130F] outline-none placeholder:text-[#6C7E75]/60 focus:border-[#072F1F] focus:ring-3 focus:ring-[#072F1F]/[0.08]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
                <th className="px-5 py-3.5 whitespace-nowrap">No</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Nama</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Simpanan</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Sisa Pinjaman</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Login</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B130F]/[0.05]">
              {filtered.map(({ m, t }) => {
                const hasActive = t.activeLoans.length > 0 || t.remaining > 0;
                return (
                  <tr key={m.id} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                    <td className="px-5 py-3.5 font-semibold text-[#6C7E75] whitespace-nowrap">#{String(m.code).padStart(2, "0")}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Link to="/anggota/$id" params={{ id: m.id }} className="font-bold text-[#0B130F] hover:text-[#072F1F] hover:underline">
                        {m.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(t.simpanan)}</td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#072F1F] tabular-nums whitespace-nowrap">{rupiah(t.remaining)}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          hasActive ? "bg-[#FFEDD5] text-[#F97316]" : "bg-[#DCFCE7] text-[#22C55E]"
                        }`}
                      >
                        <span className={`size-1.5 rounded-full ${hasActive ? "bg-[#F97316]" : "bg-[#22C55E]"}`} />
                        {hasActive ? "Ada Pinjaman Aktif" : "Lunas"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#6C7E75] whitespace-nowrap">{m.user_id ? m.username : "Belum"}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center font-medium text-[#6C7E75]">Tidak ada anggota yang cocok.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
