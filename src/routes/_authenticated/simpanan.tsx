import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { kopQuery, roleQuery } from "@/lib/data";
import { memberTotals, rupiah } from "@/lib/koperasi";
import { MemberView } from "@/components/kop/MemberView";

export const Route = createFileRoute("/_authenticated/simpanan")({
  head: () => ({ meta: [
    { title: "Simpanan — Koperasi KSS" },
    { name: "description", content: "Rincian simpanan wajib, tabungan, dan deposit anggota Koperasi KSS." },
    { property: "og:title", content: "Simpanan — Koperasi KSS" },
    { property: "og:description", content: "Rincian simpanan wajib, tabungan, dan deposit anggota Koperasi KSS." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(roleQuery);
    await context.queryClient.ensureQueryData(kopQuery);
  },
  component: SimpananPage,
});

function SimpananPage() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);

  if (!role.isAdmin) {
    const me = data.members.find((m) => m.user_id === role.userId);
    if (!me) return <p className="text-[#6C7E75]">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) }));
  const total = rows.reduce((s, r) => s + r.t.simpanan + r.t.annualDeposit, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#6C7E75]">Page Simpanan</p>
        <h1 className="text-3xl font-extrabold text-[#0B130F] sm:text-4xl">Simpanan Anggota</h1>
        <p className="mt-1.5 text-sm text-[#6C7E75]">
          Total simpanan semua anggota: <b className="text-[#072F1F]">{rupiah(total)}</b>
        </p>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
              <th className="px-5 py-3.5 whitespace-nowrap">No</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Nama</th>
              <th className="px-4 py-3.5 text-right whitespace-nowrap">Simpanan</th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">Deposit Thn</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B130F]/[0.05]">
            {rows.map(({ m, t }) => (
              <tr key={m.id} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                <td className="px-5 py-3.5 font-semibold text-[#6C7E75] whitespace-nowrap">#{String(m.code).padStart(2, "0")}</td>
                <td className="px-4 py-3.5 font-bold text-[#0B130F] whitespace-nowrap">{m.name}</td>
                <td className="px-4 py-3.5 text-right font-bold text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(t.simpanan)}</td>
                <td className="px-5 py-3.5 text-right font-bold text-[#072F1F] tabular-nums whitespace-nowrap">{rupiah(t.annualDeposit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
