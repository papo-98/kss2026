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

  const totalMasuk = sum("simpanan") + sum("deposit") + sum("pokok") + sum("bunga") + sum("denda");
  const totalKeluar = sum("pinjamanKeluar");
  const totalBungaDenda = sum("bunga") + sum("denda");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Dihitung otomatis dari data anggota</p>
          <h1 className="text-4xl">Kas {year}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Total masuk <b className="text-primary">{rupiah(totalMasuk)}</b> • Total keluar{" "}
            <b className="text-destructive">{rupiah(totalKeluar)}</b> • Bunga + denda{" "}
            <b className="text-primary">{rupiah(totalBungaDenda)}</b>
          </p>
        </div>
        <YearPicker years={years} value={year} onChange={setYear} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Saldo awal" value={rupiah(k.opening)} hint={`Per 1 Jan ${year}`} />
        <Stat tone="primary" label="Total masuk" value={rupiah(totalMasuk)} hint="Simpanan + Deposit + Angsuran + Bunga + Denda" />
        <Stat label="Total keluar" value={rupiah(totalKeluar)} hint="Pinjaman keluar" />
        <Stat tone="primary" label="Saldo akhir" value={rupiah(k.closing)} hint={`Per 31 Des ${year}`} />
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              {["Bulan", "Simpanan", "Deposit thn", "Angsuran pokok", "Bunga", "Denda", "Pinjaman keluar", "Saldo kas"].map((h, i) => (
                <th key={h} className={i ? "px-3 py-2 text-right font-medium" : "px-4 py-2 font-medium"}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {k.rows.map((r) => {
              const masukBulan = r.simpanan + r.deposit + r.pokok + r.bunga + r.denda;
              return (
                <tr key={r.month} className="border-t transition-colors hover:bg-muted/40">
                  <td className="px-4 py-2.5 font-medium">{MONTHS[r.month - 1]}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{rupiah(r.simpanan)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{rupiah(r.deposit)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{rupiah(r.pokok)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{rupiah(r.bunga)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{rupiah(r.denda)}</td>
                  <td className="px-3 py-2.5 text-right font-medium text-destructive tabular-nums">
                    {r.pinjamanKeluar ? "−" + rupiah(r.pinjamanKeluar) : rupiah(0)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-primary tabular-nums">{rupiah(r.saldo)}</td>
                </tr>
              );
            })}
            <tr className="border-t-2 bg-muted/60 font-semibold">
              <td className="px-4 py-3">Total {year}</td>
              <td className="px-3 py-3 text-right tabular-nums">{rupiah(sum("simpanan"))}</td>
              <td className="px-3 py-3 text-right tabular-nums">{rupiah(sum("deposit"))}</td>
              <td className="px-3 py-3 text-right tabular-nums">{rupiah(sum("pokok"))}</td>
              <td className="px-3 py-3 text-right tabular-nums">{rupiah(sum("bunga"))}</td>
              <td className="px-3 py-3 text-right tabular-nums">{rupiah(sum("denda"))}</td>
              <td className="px-3 py-3 text-right text-destructive tabular-nums">−{rupiah(totalKeluar)}</td>
              <td className="px-3 py-3 text-right text-primary tabular-nums">{rupiah(k.closing)}</td>
            </tr>
            <tr className="border-t bg-card font-medium">
              <td className="px-4 py-2.5 text-muted-foreground">Total masuk</td>
              <td colSpan={6} className="px-3 py-2.5 text-right text-muted-foreground">
                Simpanan + Deposit + Pokok + Bunga + Denda
              </td>
              <td className="px-3 py-2.5 text-right font-semibold text-primary tabular-nums">{rupiah(totalMasuk)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Rumus: Saldo akhir = Saldo awal + Total masuk − Total keluar. Saldo per bulan di kolom terakhir sudah termasuk saldo awal.
      </p>
    </div>
  );
}
