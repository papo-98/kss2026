import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Stat } from "./Stat";
import { LoanCard } from "./LoanCard";
import { LoanRequestButton } from "./LoanRequestButton";
import { MONTHS, SAVING_TARGET, WAJIB_BULANAN, hitungTunggakan, savingProgress, memberTotals, rupiah, savingTotal, tanggal, type KopData, type Member } from "@/lib/koperasi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function YearPicker({ years, value, onChange }: { years: number[]; value: number; onChange: (y: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {years.map((y) => (
        <button
          key={y}
          type="button"
          onClick={() => onChange(y)}
          className={
            y === value
              ? "rounded-full bg-[#072F1F] px-3.5 py-1.5 text-xs font-bold text-[#B4F105] shadow-sm transition-colors"
              : "rounded-full border border-[#0B130F]/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#6C7E75] transition-colors hover:border-[#072F1F] hover:text-[#072F1F]"
          }
        >
          {y}
        </button>
      ))}
    </div>
  );
}

export function MemberView({ member, data, mode = "full", showPopup = true }: { member: Member; data: KopData; mode?: "full" | "beranda"; showPopup?: boolean }) {
  const t = memberTotals(member.id, data);
  const years = useMemo(() => {
    const ys = new Set(data.savings.filter((s) => s.member_id === member.id).map((s) => s.year));
    ys.add(new Date().getFullYear());
    return [...ys].sort((a, b) => b - a);
  }, [data.savings, member.id]);
  const [year, setYear] = useState(years[0] ?? new Date().getFullYear());
  const [popupDitutup, setPopupDitutup] = useState(() => sessionStorage.getItem("tunggakan-popup-ditutup") === "1");
  const tutupPopup = () => {
    sessionStorage.setItem("tunggakan-popup-ditutup", "1");
    setPopupDitutup(true);
  };
  const rows = data.savings.filter((s) => s.member_id === member.id && s.year === year);
  const deposits = data.deposits.filter((d) => d.member_id === member.id);
  const history = data.history.filter((h) => h.member_id === member.id).sort((a, b) => b.date.localeCompare(a.date));
  const tunggakan = hitungTunggakan(member.id, data);

  const popup = tunggakan.jumlahBulan > 0 && !popupDitutup && showPopup && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#051C12]/60 p-4 backdrop-blur-sm" onClick={tutupPopup}>
      <div className="w-full max-w-md rounded-[24px] border border-[#E9EFEF] bg-white p-6 text-center shadow-[0_20px_50px_rgba(11,19,15,0.2)]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-[18px] bg-[#FEE2E2] text-3xl">⚠️</div>
        <h2 className="text-xl font-extrabold text-[#EF4444]">Tunggakan Simpanan Wajib!</h2>
        <p className="mt-2 text-3xl font-extrabold text-[#EF4444] tabular-nums">{rupiah(tunggakan.total)}</p>
        <p className="mt-1 text-sm font-medium text-[#6C7E75]">{tunggakan.jumlahBulan} bulan belum lunas</p>
        <p className="mt-3 rounded-[14px] border border-[#FEE2E2] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
          Bulan <b>{tunggakan.namaBulan}</b> belum lunas.<br />
          Wajib {rupiah(WAJIB_BULANAN)}/bulan. Yuk dilunasi biar status tetap aktif.
        </p>
        <button
          type="button"
          onClick={tutupPopup}
          className="mt-4 w-full rounded-full bg-[#EF4444] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#dc2626]"
        >
          Saya Mengerti
        </button>
        <button type="button" onClick={tutupPopup} className="mt-2.5 text-xs font-semibold text-[#6C7E75] underline">
          Tutup
        </button>
      </div>
    </div>
  );

  // ===== MODE BERANDA =====
  if (mode === "beranda") {
    return (
      <div className="space-y-6">
        {popup}
        <div className="card-soft grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border border-[#E9EFEF] bg-white p-5">
          <span className="grid size-14 place-items-center rounded-[18px] bg-[#072F1F] text-2xl font-extrabold text-[#B4F105]">
            {member.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#6C7E75]">Halo, selamat datang 👋</p>
            <h1 className="truncate text-2xl font-extrabold text-[#0B130F] sm:text-3xl">{member.name}</h1>
            <p className="text-xs font-medium text-[#6C7E75]">Anggota #{String(member.code).padStart(2, "0")} • Anggota Aktif</p>
          </div>
        </div>

        {tunggakan.jumlahBulan > 0 && (
          <Link to="/simpanan" className="block rounded-[18px] border border-[#FECACA] bg-[#FEF2F2] p-4 transition-colors hover:bg-[#FEE2E2]/70">
            <p className="font-bold text-[#991B1B]">⚠️ Ada Tunggakan {rupiah(tunggakan.total)}</p>
            <p className="mt-1 text-sm text-[#991B1B]/90">
              {tunggakan.jumlahBulan} bulan belum lunas ({tunggakan.namaBulan}) • Tap untuk lihat detail →
            </p>
          </Link>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[18px] bg-[#072F1F] p-5 text-white shadow-[0_10px_30px_rgba(11,19,15,0.06)]">
            <p className="text-[11px] font-bold tracking-[0.08em] text-[#B4F105] uppercase">Total simpanan</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(t.simpanan)}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#B4F105]" style={{ width: `${savingProgress(t.simpanan) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs font-medium text-white/70">Target {rupiah(SAVING_TARGET)}</p>
          </div>
          <Stat label="Simpanan wajib" value={rupiah(t.wajib)} />
          <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
          <Stat label="Sisa pinjaman aktif" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} pinjaman aktif`} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Link to="/simpanan" className="rounded-[18px] border border-[#0B130F]/[0.06] bg-white p-4 text-center shadow-[0_2px_8px_rgba(11,19,15,0.02)] transition-all hover:-translate-y-0.5 hover:border-[#072F1F]">
            <p className="text-2xl">💰</p>
            <p className="mt-1 text-sm font-bold text-[#0B130F]">Simpanan</p>
            <p className="text-xs font-medium text-[#6C7E75]">Lihat detail</p>
          </Link>
          <Link to="/pinjaman" className="rounded-[18px] border border-[#0B130F]/[0.06] bg-white p-4 text-center shadow-[0_2px_8px_rgba(11,19,15,0.02)] transition-all hover:-translate-y-0.5 hover:border-[#072F1F]">
            <p className="text-2xl">📄</p>
            <p className="mt-1 text-sm font-bold text-[#0B130F]">Pinjaman</p>
            <p className="text-xs font-medium text-[#6C7E75]">{t.activeLoans.length} aktif</p>
          </Link>
          <Link to="/anggota" className="rounded-[18px] border border-[#0B130F]/[0.06] bg-white p-4 text-center shadow-[0_2px_8px_rgba(11,19,15,0.02)] transition-all hover:-translate-y-0.5 hover:border-[#072F1F]">
            <p className="text-2xl">👥</p>
            <p className="mt-1 text-sm font-bold text-[#0B130F]">Anggota</p>
            <p className="text-xs font-medium text-[#6C7E75]">Lihat profil</p>
          </Link>
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#0B130F]">Pinjaman aktif</h2>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/pinjaman" className="text-sm font-bold text-[#072F1F] hover:underline">Lihat semua →</Link>
              <LoanRequestButton className="rounded-full bg-[#072F1F] font-bold text-white hover:bg-[#051C12]" />
            </div>
          </div>
          {t.activeLoans.length === 0 ? (
            <p className="rounded-[18px] border border-dashed border-[#0B130F]/15 bg-white p-6 text-center text-sm font-medium text-[#6C7E75]">
              Tidak ada pinjaman aktif. Mantap! 🎉
            </p>
          ) : (
            t.activeLoans.slice(0, 2).map((l) => <LoanCard key={l.id} loan={l} isDummy={Boolean(member.is_dummy)} />)
          )}
        </section>
      </div>
    );
  }

  // ===== MODE FULL =====
  return (
    <div className="space-y-8">
      {popup}
      <div id="anggota" className="card-soft grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border border-[#E9EFEF] bg-white p-5">
        <span className="grid size-14 place-items-center rounded-[18px] bg-[#072F1F] text-2xl font-extrabold text-[#B4F105]">
          {member.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#6C7E75]">Anggota #{String(member.code).padStart(2, "0")}</p>
          <h1 className="truncate text-2xl font-extrabold text-[#0B130F] sm:text-3xl">{member.name}</h1>
          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#22C55E]">
            <span className="size-1.5 rounded-full bg-[#22C55E]" />
            Anggota Aktif
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[18px] bg-[#072F1F] p-5 text-white shadow-[0_10px_30px_rgba(11,19,15,0.06)]">
          <p className="text-[11px] font-bold tracking-[0.08em] text-[#B4F105] uppercase">Total simpanan</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(t.simpanan)}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#B4F105]" style={{ width: `${savingProgress(t.simpanan) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs font-medium text-white/70">Wajib + tabungan + deposit • target {rupiah(SAVING_TARGET)}</p>
        </div>
        <Stat label="Simpanan wajib" value={rupiah(t.wajib)} />
        <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
        <Stat label="Sisa pinjaman aktif" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} pinjaman aktif`} />
      </div>

      <section id="pinjaman" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#0B130F]">Pinjaman aktif</h2>
          <LoanRequestButton className="rounded-full bg-[#072F1F] font-bold text-white hover:bg-[#051C12]" />
        </div>
        {t.activeLoans.length === 0 ? (
          <p className="rounded-[18px] border border-dashed border-[#0B130F]/15 bg-white p-6 text-center text-sm font-medium text-[#6C7E75]">
            Tidak ada pinjaman aktif.
          </p>
        ) : (
          t.activeLoans.map((l) => <LoanCard key={l.id} loan={l} isDummy={Boolean(member.is_dummy)} />)
        )}
      </section>

      <Tabs id="simpanan" defaultValue="simpanan" className="scroll-mt-24">
        <TabsList className="rounded-[14px] bg-[#E2E8DF]/70 p-1">
          <TabsTrigger value="simpanan" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Simpanan</TabsTrigger>
          <TabsTrigger value="deposit" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Deposit tahunan</TabsTrigger>
          <TabsTrigger value="mutasi" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Mutasi pinjaman</TabsTrigger>
        </TabsList>

        <TabsContent value="simpanan" className="space-y-4 pt-4">
          <YearPicker years={years} value={year} onChange={setYear} />
          <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
                  <th className="px-5 py-3.5 whitespace-nowrap">Bulan</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Tgl bayar</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Wajib</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Tabungan</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Deposit</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Metode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B130F]/[0.05]">
                {MONTHS.map((m, i) => {
                  const r = rows.find((x) => x.month === i + 1);
                  return (
                    <tr key={m} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                      <td className="px-5 py-3 font-bold text-[#0B130F] whitespace-nowrap">{m}</td>
                      <td className="px-4 py-3 text-[#6C7E75] whitespace-nowrap">{r ? tanggal(r.paid_date) : "—"}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0B130F] tabular-nums whitespace-nowrap">{r ? rupiah(Number(r.wajib)) : "—"}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0B130F] tabular-nums whitespace-nowrap">{r ? rupiah(Number(r.tabungan)) : "—"}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0B130F] tabular-nums whitespace-nowrap">{r ? rupiah(Number(r.deposit)) : "—"}</td>
                      <td className="px-5 py-3 text-[#6C7E75] whitespace-nowrap">{r?.method ?? "—"}</td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[#0B130F]/10 bg-[#F8FAF9] font-extrabold text-[#0B130F]">
                  <td className="px-5 py-3.5" colSpan={2}>Total {year}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{rupiah(rows.reduce((s, r) => s + Number(r.wajib), 0))}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{rupiah(rows.reduce((s, r) => s + Number(r.tabungan), 0))}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{rupiah(rows.reduce((s, r) => s + Number(r.deposit), 0))}</td>
                  <td className="px-5 py-3.5 text-right text-[#072F1F] tabular-nums">{rupiah(rows.reduce((s, r) => s + savingTotal(r), 0))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="deposit" className="pt-4">
          <SimpleTable head={["Tahun", "Tanggal", "Jumlah", "Status", "Pembayaran"]} rows={deposits.map((d) => [String(d.year), tanggal(d.paid_date), rupiah(Number(d.amount)), d.status ?? "—", d.method ?? "—"])} />
        </TabsContent>
        <TabsContent value="mutasi" className="pt-4">
          <SimpleTable head={["Tanggal", "Jumlah", "Bunga", "Denda", "Keterangan"]} rows={history.map((h) => [tanggal(h.date), rupiah(Number(h.amount)), rupiah(Number(h.bunga)), rupiah(Number(h.denda)), h.note ?? "—"])} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function SimpleTable({ head, rows }: { head: string[]; rows: (string | React.ReactNode)[][] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-[18px] border border-dashed border-[#0B130F]/15 bg-white p-6 text-center text-sm font-medium text-[#6C7E75]">
        Belum ada data.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
            {head.map((h, i) => <th key={i} className="px-5 py-3.5 whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#0B130F]/[0.05]">
          {rows.map((r, i) => (
            <tr key={i} className="transition-colors hover:bg-[#B4F105]/[0.04]">
              {r.map((c, j) => <td key={j} className="px-5 py-3.5 text-[#0B130F] whitespace-nowrap">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
