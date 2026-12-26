import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { kopQuery } from "@/lib/data";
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
    await context.queryClient.ensureQueryData(kopQuery);
  },
  component: KasPage,
  errorComponent: () => <p role="alert">Laporan kas gagal dimuat. Coba muat ulang halaman.</p>,
  notFoundComponent: () => <p>Laporan kas tidak ditemukan.</p>,
});

function KasPage() {
  const { data } = useSuspenseQuery(kopQuery);
  const all = computeKas(data, new Date().getFullYear());
  const years = [...new Set([...all.years, new Date().getFullYear()])].sort((a, b) => b - a);
  const [year, setYear] = useState(new Date().getFullYear());
  const k = computeKas(data, year);
  const sum = (key: "simpanan" | "deposit" | "bunga" | "denda" | "pokok" | "pinjamanKeluar" | "pembagianBunga") => k.rows.reduce((s, r) => s + r[key], 0);

  const totalMasuk = sum("simpanan") + sum("deposit") + sum("pokok") + sum("bunga") + sum("denda");
  const totalKeluar = sum("pinjamanKeluar") + sum("pembagianBunga");
  const totalBungaDenda = sum("bunga") + sum("denda");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6C7E75]">Dihitung otomatis dari data anggota • Transparan untuk semua anggota</p>
          <h1 className="text-3xl font-extrabold text-[#0B130F] sm:text-4xl">Kas {year}</h1>
          <p className="mt-2 text-sm text-[#6C7E75]">
            Total masuk <b className="text-[#072F1F]">{rupiah(totalMasuk)}</b> • Total keluar{" "}
            <b className="text-[#EF4444]">{rupiah(totalKeluar)}</b> • Bunga + denda{" "}
            <b className="text-[#072F1F]">{rupiah(totalBungaDenda)}</b>
          </p>
        </div>
        <YearPicker years={years} value={year} onChange={setYear} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Saldo awal" value={rupiah(k.opening)} hint={`Per 1 Jan ${year}`} />
        <Stat tone="primary" label="Total masuk" value={rupiah(totalMasuk)} hint="Simpanan + Deposit + Angsuran + Bunga + Denda" />
        <Stat label="Total keluar" value={rupiah(totalKeluar)} hint="Pinjaman keluar + Pembagian Bunga" />
        <Stat tone="primary" label="Saldo akhir" value={rupiah(k.closing)} hint={`Per 31 Des ${year}`} />
      </div>

      <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
              {["Bulan", "Simpanan", "Deposit thn", "Angsuran pokok", "Bunga", "Denda", "Pinjaman keluar", "Pembagian Bunga", "Saldo kas"].map((h, i) => (
                <th key={h} className={i ? "px-4 py-3.5 text-right whitespace-nowrap" : "px-5 py-3.5 whitespace-nowrap"}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B130F]/[0.05]">
            {k.rows.map((r) => (
              <tr key={r.month} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                <td className="px-5 py-3.5 font-bold text-[#0B130F] whitespace-nowrap">{MONTHS[r.month - 1]}</td>
                <td className="px-4 py-3.5 text-right text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(r.simpanan)}</td>
                <td className="px-4 py-3.5 text-right text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(r.deposit)}</td>
                <td className="px-4 py-3.5 text-right text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(r.pokok)}</td>
                <td className="px-4 py-3.5 text-right text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(r.bunga)}</td>
                <td className="px-4 py-3.5 text-right text-[#0B130F] tabular-nums whitespace-nowrap">{rupiah(r.denda)}</td>
                <td className="px-4 py-3.5 text-right font-semibold text-[#EF4444] tabular-nums whitespace-nowrap">
                  {r.pinjamanKeluar ? "−" + rupiah(r.pinjamanKeluar) : rupiah(0)}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold text-[#EF4444] tabular-nums whitespace-nowrap">{rupiah(r.pembagianBunga)}</td>
                <td className="px-4 py-3.5 text-right font-extrabold text-[#072F1F] tabular-nums whitespace-nowrap">{rupiah(r.saldo)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#0B130F]/10 bg-[#F8FAF9] font-extrabold text-[#0B130F]">
              <td className="px-5 py-3.5 whitespace-nowrap">Total {year}</td>
              <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">{rupiah(sum("simpanan"))}</td>
              <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">{rupiah(sum("deposit"))}</td>
              <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">{rupiah(sum("pokok"))}</td>
              <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">{rupiah(sum("bunga"))}</td>
              <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">{rupiah(sum("denda"))}</td>
              <td className="px-4 py-3.5 text-right text-[#EF4444] tabular-nums whitespace-nowrap">−{rupiah(sum("pinjamanKeluar"))}</td>
              <td className="px-4 py-3.5 text-right text-[#EF4444] tabular-nums whitespace-nowrap">{rupiah(sum("pembagianBunga"))}</td>
              <td className="px-4 py-3.5 text-right text-[#072F1F] tabular-nums whitespace-nowrap">{rupiah(k.closing)}</td>
            </tr>
            <tr className="bg-white font-semibold">
              <td className="px-5 py-3.5 text-[#6C7E75]">Total masuk</td>
              <td colSpan={7} className="px-4 py-3.5 text-right text-[#6C7E75]">
                Simpanan + Deposit + Pokok + Bunga + Denda
              </td>
              <td className="px-4 py-3.5 text-right font-extrabold text-[#072F1F] tabular-nums">{rupiah(totalMasuk)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="text-xs font-medium text-[#6C7E75]">
        Rumus: Saldo akhir = Saldo awal + Total masuk − Total keluar. Saldo per bulan di kolom terakhir sudah termasuk saldo awal.
      </p>
    </div>
  );
}
