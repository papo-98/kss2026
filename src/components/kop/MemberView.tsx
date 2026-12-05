import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Stat } from "./Stat";
import { LoanCard } from "./LoanCard";
import { LoanRequestButton } from "./LoanRequestButton";
import { MONTHS, SAVING_TARGET, WAJIB_BULANAN, hitungTunggakan, savingProgress, memberTotals, rupiah, savingTotal, tanggal, type KopData, type Member } from "@/lib/koperasi";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function YearPicker({ years, value, onChange }: { years: number[]; value: number; onChange: (y: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {years.map((y) => (
        <button key={y} type="button" onClick={() => onChange(y)}
          className={y === value ? "rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground" : "rounded-full border px-3 py-1 text-sm text-muted-foreground hover:text-foreground"}>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={tutupPopup}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-red-100 text-3xl">⚠️</div>
        <h2 className="text-xl font-bold text-red-700">Tunggakan Simpanan Wajib!</h2>
        <p className="mt-2 text-3xl font-extrabold text-red-600">{rupiah(tunggakan.total)}</p>
        <p className="mt-1 text-sm text-muted-foreground">{tunggakan.jumlahBulan} bulan belum lunas</p>
        <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">Bulan <b>{tunggakan.namaBulan}</b> belum lunas.<br/>Wajib {rupiah(WAJIB_BULANAN)}/bulan. Yuk dilunasi biar status tetap aktif.</p>
        <button type="button" onClick={tutupPopup} className="mt-4 w-full rounded-full bg-red-600 py-2.5 font-bold text-white hover:bg-red-700">Saya Mengerti</button>
        <button type="button" onClick={tutupPopup} className="mt-2 text-xs text-muted-foreground underline">Tutup</button>
      </div>
    </div>
  );

  // ===== MODE BERANDA - BERSIH, CUMA RINGKASAN =====
  if (mode === "beranda") {
    return (
      <div className="space-y-6">
        {popup}
        <div className="card-soft grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 bg-card p-5">
          <span className="grid size-14 place-items-center rounded-full bg-primary font-display text-2xl font-bold text-gold">{member.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Halo, selamat datang 👋</p>
            <h1 className="truncate text-3xl">{member.name}</h1>
            <p className="text-xs text-muted-foreground">Anggota #{String(member.code).padStart(2, "0")} • Anggota Aktif</p>
          </div>
        </div>

        {tunggakan.jumlahBulan > 0 && (
          <Link to="/simpanan" className="block rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="font-bold text-red-700">⚠️ Ada Tunggakan {rupiah(tunggakan.total)}</p>
            <p className="mt-1 text-sm text-red-800">{tunggakan.jumlahBulan} bulan belum lunas ({tunggakan.namaBulan}) • Tap untuk lihat detail →</p>
          </Link>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>div]:rounded-[20px]">
          <div className="card-soft bg-primary p-5 text-primary-foreground">
            <p className="text-xs uppercase tracking-wider text-gold">Total simpanan</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(t.simpanan)}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-foreground/15"><div className="h-full rounded-full bg-gold" style={{ width: `${savingProgress(t.simpanan) * 100}%` }} /></div>
            <p className="mt-2 text-xs text-primary-foreground/60">Target {rupiah(SAVING_TARGET)}</p>
          </div>
          <Stat label="Simpanan wajib" value={rupiah(t.wajib)} />
          <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
          <Stat label="Sisa pinjaman aktif" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} pinjaman aktif`} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Link to="/simpanan" className="rounded-2xl border bg-card p-4 text-center hover:border-primary"><p className="text-2xl">💰</p><p className="mt-1 text-sm font-bold">Simpanan</p><p className="text-xs text-muted-foreground">Lihat detail</p></Link>
          <Link to="/pinjaman" className="rounded-2xl border bg-card p-4 text-center hover:border-primary"><p className="text-2xl">📄</p><p className="mt-1 text-sm font-bold">Pinjaman</p><p className="text-xs text-muted-foreground">{t.activeLoans.length} aktif</p></Link>
          <Link to="/anggota" className="rounded-2xl border bg-card p-4 text-center hover:border-primary"><p className="text-2xl">👥</p><p className="mt-1 text-sm font-bold">Anggota</p><p className="text-xs text-muted-foreground">Lihat profil</p></Link>
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Pinjaman aktif</h2><div className="flex flex-wrap items-center gap-3"><Link to="/pinjaman" className="text-sm font-medium text-primary hover:underline">Lihat semua →</Link><LoanRequestButton className="rounded-full" /></div></div>
          {t.activeLoans.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Tidak ada pinjaman aktif. Mantap! 🎉</p> : t.activeLoans.slice(0, 2).map((l) => <LoanCard key={l.id} loan={l} isDummy={Boolean(member.is_dummy)} />)}
        </section>
      </div>
    );
  }

  // ===== MODE FULL - KAYAK DULU =====
  return (
    <div className="space-y-8">
      {popup}
      <div id="anggota" className="card-soft grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 bg-card p-5">
        <span className="grid size-14 place-items-center rounded-full bg-primary font-display text-2xl font-bold text-gold">{member.name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Anggota #{String(member.code).padStart(2, "0")}</p>
          <h1 className="truncate text-3xl">{member.name}</h1>
          <span className="mt-1 inline-block rounded-full bg-leaf/15 px-2.5 py-0.5 text-xs font-medium text-primary">Anggota Aktif</span>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>div]:rounded-[20px]">
        <div className="card-soft bg-primary p-5 text-primary-foreground">
          <p className="text-xs uppercase tracking-wider text-gold">Total simpanan</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{rupiah(t.simpanan)}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-foreground/15"><div className="h-full rounded-full bg-gold" style={{ width: `${savingProgress(t.simpanan) * 100}%` }} /></div>
          <p className="mt-2 text-xs text-primary-foreground/60">Wajib + tabungan + deposit • target {rupiah(SAVING_TARGET)}</p>
        </div>
        <Stat label="Simpanan wajib" value={rupiah(t.wajib)} />
        <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
        <Stat label="Sisa pinjaman aktif" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} pinjaman aktif`} />
      </div>
      <section id="pinjaman" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Pinjaman aktif</h2><LoanRequestButton className="rounded-full" /></div>
        {t.activeLoans.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Tidak ada pinjaman aktif.</p> : t.activeLoans.map((l) => <LoanCard key={l.id} loan={l} isDummy={Boolean(member.is_dummy)} />)}
      </section>
      <Tabs id="simpanan" defaultValue="simpanan" className="scroll-mt-24">
        <TabsList><TabsTrigger value="simpanan">Simpanan</TabsTrigger><TabsTrigger value="deposit">Deposit tahunan</TabsTrigger><TabsTrigger value="mutasi">Mutasi pinjaman</TabsTrigger></TabsList>
        <TabsContent value="simpanan" className="space-y-4 pt-4">
          <YearPicker years={years} value={year} onChange={setYear} />
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2 font-medium">Bulan</th><th className="px-3 py-2 font-medium">Tgl bayar</th><th className="px-3 py-2 text-right font-medium">Wajib</th><th className="px-3 py-2 text-right font-medium">Tabungan</th><th className="px-3 py-2 text-right font-medium">Deposit</th><th className="px-3 py-2 font-medium">Metode</th></tr></thead>
              <tbody>
                {MONTHS.map((m, i) => { const r = rows.find((x) => x.month === i + 1); return (<tr key={m} className="border-t"><td className="px-4 py-2">{m}</td><td className="px-3 py-2 text-muted-foreground">{r ? tanggal(r.paid_date) : "—"}</td><td className="px-3 py-2 text-right">{r ? rupiah(Number(r.wajib)) : "—"}</td><td className="px-3 py-2 text-right">{r ? rupiah(Number(r.tabungan)) : "—"}</td><td className="px-3 py-2 text-right">{r ? rupiah(Number(r.deposit)) : "—"}</td><td className="px-3 py-2 text-muted-foreground">{r?.method ?? "—"}</td></tr>); })}
                <tr className="border-t bg-muted/40 font-medium"><td className="px-4 py-2" colSpan={2}>Total {year}</td><td className="px-3 py-2 text-right">{rupiah(rows.reduce((s, r) => s + Number(r.wajib), 0))}</td><td className="px-3 py-2 text-right">{rupiah(rows.reduce((s, r) => s + Number(r.tabungan), 0))}</td><td className="px-3 py-2 text-right">{rupiah(rows.reduce((s, r) => s + Number(r.deposit), 0))}</td><td className="px-3 py-2 text-right">{rupiah(rows.reduce((s, r) => s + savingTotal(r), 0))}</td></tr>
              </tbody>
            </table>
          </div>
        </TabsContent>
        <TabsContent value="deposit" className="pt-4"><SimpleTable head={["Tahun", "Tanggal", "Jumlah", "Status", "Pembayaran"]} rows={deposits.map((d) => [String(d.year), tanggal(d.paid_date), rupiah(Number(d.amount)), d.status ?? "—", d.method ?? "—"])} /></TabsContent>
        <TabsContent value="mutasi" className="pt-4"><SimpleTable head={["Tanggal", "Jumlah", "Bunga", "Denda", "Keterangan"]} rows={history.map((h) => [tanggal(h.date), rupiah(Number(h.amount)), rupiah(Number(h.bunga)), rupiah(Number(h.denda)), h.note ?? "—"])} /></TabsContent>
      </Tabs>
    </div>
  );
}

export function SimpleTable({ head, rows }: { head: string[]; rows: (string | React.ReactNode)[][] }) {
  if (rows.length === 0) return <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Belum ada data.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{head.map((h, i) => <th key={i} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className="px-4 py-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
