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
    if (!me) return <p className="text-muted-foreground">Akun Anda belum terhubung ke data anggota. Hubungi admin.</p>;
    return <MemberView member={me} data={data} showPopup={false} />;
  }

  const rows = data.members.filter((m) => !m.is_dummy).map((m) => ({ m, t: memberTotals(m.id, data) })).filter((r) => r.t.remaining > 0);
  const total = rows.reduce((s, r) => s + r.t.remaining, 0);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Page Pinjaman</p>
        <h1 className="text-4xl">Pinjaman Beredar</h1>
        <p className="mt-2 text-sm text-muted-foreground">Total beredar: <b className="text-primary">{rupiah(total)}</b> • {rows.length} anggota masih punya pinjaman</p>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2 font-medium">No</th><th className="px-3 py-2 font-medium">Nama</th><th className="px-3 py-2 text-right font-medium">Sisa Pinjaman</th><th className="px-3 py-2 text-right font-medium">Pinjaman Aktif</th></tr>
          </thead>
          <tbody>
            {rows.map(({ m, t }) => (
              <tr key={m.id} className="border-t">
                <td className="px-4 py-2.5 text-muted-foreground">#{String(m.code).padStart(2, "0")}</td>
                <td className="px-3 py-2.5"><Link to="/anggota/$id" params={{ id: m.id }} className="font-medium hover:text-primary hover:underline">{m.name}</Link></td>
                <td className="px-3 py-2.5 text-right font-medium text-primary">{rupiah(t.remaining)}</td>
                <td className="px-3 py-2.5 text-right">{t.activeLoans.length}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">Semua pinjaman lunas! 🎉</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
