import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { kopQuery, roleQuery } from "@/lib/data";
import { computeKas, MONTHS, rupiah } from "@/lib/koperasi";
import { YearPicker } from "@/components/kop/MemberView";
import { Stat } from "@/components/kop/Stat";

export const Route = createFileRoute("/_authenticated/kas")({
  head: () => ({
    meta: [
      { title: "Kas — Koperasi KSS" },
      { name: "description", content: "Arus kas bulanan Koperasi KSS." },
      { property: "og:title", content: "Kas — Koperasi KSS" },
      { property: "og:description", content: "Arus kas bulanan Koperasi KSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(roleQuery), context.queryClient.ensureQueryData(kopQuery)]);
  },
  component: KasPage,
});

function KasPage() {
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);
  const all = computeKas(data, new Date().getFullYear());
  const years = [...new Set([...all.years, new Date().getFullYear()])].sort((a, b) => b - a);
  const [year, setYear] = useState(new Date().getFullYear());
  if (!role.isAdmin) return <p className="text-muted-foreground">Halaman ini khusus admin.</p>;
  const k = computeKas(data, year);
  const sum = (key: "simpanan" | "deposit" | "bunga" | "denda" | "pokok" | "pinjamanKeluar") => k.rows.reduce((s, r) => s + r[key], 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted-foreground">Dihitung otomatis dari data anggota</p>
        <h1 className="text-4xl">Kas {year}</h1>
      </div>
      <YearPicker years={years} value={year} onChange={setYear} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Saldo awal" value={rupiah(k.opening)} />
        <Stat label="Pendapatan bunga + denda" value={rupiah(sum("bunga") + sum("denda"))} />
        <Stat label="Pinjaman keluar" value={rupiah(sum("pinjamanKeluar"))} />
        <Stat tone="primary" label="Saldo akhir" value={rupiah(k.closing)} />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>{["Bulan", "Simpanan", "Deposit thn", "Angsuran pokok", "Bunga", "Denda", "Pinjaman keluar", "Saldo kas"].map((h, i) => <th key={h} className={i ? "px-3 py-2 text-right font-medium" : "px-4 py-2 font-medium"}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {k.rows.map((r) => (
              <tr key={r.month} className="border-t">
                <td className="px-4 py-2">{MONTHS[r.month - 1]}</td>
                <td className="px-3 py-2 text-right">{rupiah(r.simpanan)}</td>
                <td className="px-3 py-2 text-right">{rupiah(r.deposit)}</td>
                <td className="px-3 py-2 text-right">{rupiah(r.pokok)}</td>
                <td className="px-3 py-2 text-right">{rupiah(r.bunga)}</td>
                <td className="px-3 py-2 text-right">{rupiah(r.denda)}</td>
                <td className="px-3 py-2 text-right text-destructive">{r.pinjamanKeluar ? "−" + rupiah(r.pinjamanKeluar) : rupiah(0)}</td>
                <td className="px-3 py-2 text-right font-medium">{rupiah(r.saldo)}</td>
              </tr>
            ))}
            <tr className="border-t bg-muted/40 font-medium">
              <td className="px-4 py-2">Total</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("simpanan"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("deposit"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("pokok"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("bunga"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("denda"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(sum("pinjamanKeluar"))}</td>
              <td className="px-3 py-2 text-right">{rupiah(k.closing)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
