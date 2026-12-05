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
    if (!me) return <p className="text-muted-foreground">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) }));
  const total = rows.reduce((s, r) => s + r.t.simpanan + r.t.annualDeposit, 0);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Page Simpanan</p>
        <h1 className="text-4xl">Simpanan Anggota</h1>
        <p className="mt-2 text-sm text-muted-foreground">Total simpanan semua anggota: <b className="text-primary">{rupiah(total)}</b></p>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2 font-medium">No</th><th className="px-3 py-2 font-medium">Nama</th><th className="px-3 py-2 text-right font-medium">Simpanan</th><th className="px-3 py-2 text-right font-medium">Deposit Thn</th></tr>
          </thead>
          <tbody>
            {rows.map(({ m, t }) => (
              <tr key={m.id} className="border-t">
                <td className="px-4 py-2.5 text-muted-foreground">#{String(m.code).padStart(2, "0")}</td>
                <td className="px-3 py-2.5 font-medium">{m.name}</td>
                <td className="px-3 py-2.5 text-right">{rupiah(t.simpanan)}</td>
                <td className="px-3 py-2.5 text-right">{rupiah(t.annualDeposit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
