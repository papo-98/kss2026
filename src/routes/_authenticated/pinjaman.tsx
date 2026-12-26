import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { kopQuery, roleQuery } from "@/lib/data";
import { memberTotals, rupiah } from "@/lib/koperasi";
import { MemberView } from "@/components/kop/MemberView";

export const Route = createFileRoute("/_authenticated/pinjaman")({
  head: () => ({ meta: [
    { title: "Pinjaman — Koperasi KSS" },
    { name: "description", content: "Pinjaman aktif dan rincian angsuran anggota Koperasi KSS." },
    { property: "og:title", content: "Pinjaman — Koperasi KSS" },
    { property: "og:description", content: "Pinjaman aktif dan rincian angsuran anggota Koperasi KSS." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(roleQuery);
    await context.queryClient.ensureQueryData(kopQuery);
  },
  component: PinjamanPage,
});

function PinjamanPage() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);

  if (!role.isAdmin) {
    const me = data.members.find((m) => m.user_id === role.userId);
    if (!me) return <p className="text-[#6C7E75]">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) })).filter((r) => r.t.remaining > 0);
  const total = rows.reduce((s, r) => s + r.t.remaining, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#6C7E75]">Page Pinjaman</p>
        <h1 className="text-3xl font-extrabold text-[#0B130F] sm:text-4xl">Pinjaman Beredar</h1>
        <p className="mt-1.5 text-sm text-[#6C7E75]">
          Total beredar: <b className="text-[#072F1F]">{rupiah(total)}</b> • {rows.length} anggota masih punya pinjaman
        </p>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
              <th className="px-5 py-3.5 whitespace-nowrap">No</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Nama</th>
              <th className="px-4 py-3.5 text-right whitespace-nowrap">Sisa Pinjaman</th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">Pinjaman Aktif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B130F]/[0.05]">
            {rows.map(({ m, t }) => (
              <tr key={m.id} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                <td className="px-5 py-3.5 font-semibold text-[#6C7E75] whitespace-nowrap">#{String(m.code).padStart(2, "0")}</td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <Link to="/anggota/$id" params={{ id: m.id }} className="font-bold text-[#0B130F] hover:text-[#072F1F] hover:underline">
                    {m.name}
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-right font-extrabold text-[#072F1F] tabular-nums whitespace-nowrap">{rupiah(t.remaining)}</td>
                <td className="px-5 py-3.5 text-right font-bold text-[#0B130F] whitespace-nowrap">{t.activeLoans.length}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center font-medium text-[#6C7E75]">Semua pinjaman lunas! 🎉</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
