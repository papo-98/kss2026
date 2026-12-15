import { useSuspenseQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { cooperativeBalanceQuery } from "@/lib/data";
import { memberTotals, rupiah, type KopData, type Member } from "@/lib/koperasi";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LoanRequestButton } from "./LoanRequestButton";
import { MemberView } from "./MemberView";

// === ANIMASI COUNT-UP: angka jalan dari 0 ke target ===
function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // ease-out biar awal cepet, akhir melambat, enak diliat
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);
  return value;
}

function SummaryCard({ label, value, valueNumber, info, children, tone = "primary", action, delay = 0 }: {
  label: string; value: string; valueNumber?: number; info: string; children: ReactNode; tone?: "primary" | "gold"; action?: ReactNode; delay?: number;
}) {
  const animated = useCountUp(valueNumber ?? 0);
  const display = valueNumber !== undefined ? rupiah(animated) : value;
  return <section aria-label={label}
    style={{ animationDelay: `${delay}ms` }}
    className={`card-soft kss-fade-up relative min-w-0 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-8 ${tone === "primary" ? "bg-primary text-primary-foreground" : "border border-gold/25 bg-gold-soft text-primary"}`}>
    <div className="flex items-center justify-between gap-3">
      <h2 className={`font-sans text-sm font-normal ${tone === "primary" ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{label}</h2>
      <Popover>
        <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label={`Info ${label}`} title={`Info ${label}`} className="size-9 shrink-0 rounded-full text-inherit hover:bg-gold/20 hover:text-inherit"><Info className="size-5" /></Button></PopoverTrigger>
        <PopoverContent align="end" className="max-w-[calc(100vw-2rem)] text-sm leading-relaxed">{info}</PopoverContent>
      </Popover>
    </div>
    <p className="mt-4 break-words font-sans text-4xl font-extrabold tabular-nums sm:text-5xl">{display}</p>
    <div className="mt-7 flex flex-wrap items-center gap-2">
      <Dialog>
        <DialogTrigger asChild><Button variant="outline" size="sm" className={`rounded-full ${tone === "primary" ? "border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" : "border-primary/20 bg-transparent text-primary hover:bg-gold/20"}`}>Rincian</Button></DialogTrigger>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[20px] sm:rounded-[20px]">
          <DialogHeader><DialogTitle>{label}</DialogTitle><DialogDescription>{info}</DialogDescription></DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
      {action}
    </div>
  </section>;
}

export function DashboardSummary({ data, member, adminDetails }: { data: KopData; member?: Member; adminDetails?: ReactNode }) {
  const { data: balance } = useSuspenseQuery(cooperativeBalanceQuery);
  const year = new Date().getFullYear();
  const current = balance.interestByYear.find((row) => row.year === year);
  const past = balance.interestByYear.filter((row) => row.year < year).sort((a, b) => b.year - a.year);
  const totalSavings = member ? memberTotals(member.id, data).simpanan : data.members.reduce((sum, row) => {
    const totals = memberTotals(row.id, data);
    return sum + totals.simpanan + totals.annualDeposit;
  }, 0);
  const balanceInfo = `Uang yang benar-benar ada di rekening bank dan bisa dipinjamkan • Total simpanan ${rupiah(balance.totalFunds)} • Pinjaman beredar ${rupiah(balance.outstanding)}`;
  const interestInfo = `Per Anggota ${rupiah(current?.share ?? 0)} • Dibagi ke ${balance.memberCount} anggota • ${current?.distributed ? "Sudah dibagikan" : "Belum dibagikan"}`;
  return <div className="space-y-5">
    {/* Keyframes fade-up, sekali aja di sini */}
    <style>{`
      @keyframes kss-fade-up {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .kss-fade-up { opacity: 0; animation: kss-fade-up 0.6s ease-out forwards; }
      @media (prefers-reduced-motion: reduce) {
        .kss-fade-up { opacity: 1; animation: none; }
      }
    `}</style>
    <SummaryCard label="Saldo Tersedia" value={rupiah(balance.available)} valueNumber={balance.available} info={balanceInfo} delay={0} action={<LoanRequestButton className="rounded-full border-gold/60 bg-gold text-primary hover:bg-gold/85 hover:text-primary" />}>
      <dl className="divide-y text-sm">
        <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Total simpanan</dt><dd className="font-bold tabular-nums">{rupiah(balance.totalFunds)}</dd></div>
        <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Pinjaman beredar</dt><dd className="font-bold tabular-nums">{rupiah(balance.outstanding)}</dd></div>
      </dl>
    </SummaryCard>
    <div className="grid gap-5 lg:grid-cols-2">
      <SummaryCard label={`Pendapatan Bunga ${year}`} value={rupiah(current?.total ?? 0)} valueNumber={current?.total ?? 0} info={interestInfo} tone="gold" delay={150}>
        <ul className="divide-y">{past.map((row) => <li key={row.year} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-medium">{row.year}</span><span className="font-bold tabular-nums">{rupiah(row.total)}</span><span className="rounded-full bg-leaf/15 px-2.5 py-1 text-xs text-primary">{row.distributed ? "Sudah Dibagikan" : "Belum Dibagikan"}</span></li>)}</ul>
      </SummaryCard>
      <SummaryCard label="Total Simpanan" value={rupiah(totalSavings)} valueNumber={totalSavings} info="Wajib + tabungan + deposit" delay={300}>
        {member ? <MemberView member={member} data={data} showPopup={false} /> : adminDetails}
      </SummaryCard>
    </div>
    {member && <section aria-label="Anggota" className="card-soft kss-fade-up flex items-center gap-4 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-6" style={{ animationDelay: "450ms" }}>
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary font-display text-2xl font-bold text-gold">{member.name.charAt(0).toUpperCase()}</span>
      <div className="min-w-0"><h1 className="break-words text-2xl sm:text-3xl">{member.name}</h1><span className="mt-2 inline-block rounded-full bg-leaf/15 px-2.5 py-1 text-xs font-medium text-primary">Aktif</span></div>
    </section>}
  </div>;
}
