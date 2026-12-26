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

function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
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
  label: string; value: string; valueNumber?: number; info: string; children: ReactNode; tone?: "primary" | "gold" | "light"; action?: ReactNode; delay?: number;
}) {
  const animated = useCountUp(valueNumber ?? 0);
  const display = valueNumber !== undefined ? rupiah(animated) : value;
  const isDark = tone === "primary";
  const isSage = tone === "gold";

  return (
    <section
      aria-label={label}
      style={{ animationDelay: `${delay}ms` }}
      className={`card-soft kss-fade-up group relative min-w-0 overflow-hidden p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(11,19,15,0.08)] sm:p-7 ${
        isDark
          ? "bg-[#072F1F] text-white"
          : isSage
            ? "bg-[#E2E8DF] text-[#051C12]"
            : "border border-[#E9EFEF] bg-white text-[#0B130F]"
      }`}
    >
      {(isDark || isSage) && (
        <svg
          className="pointer-events-none absolute -right-5 -bottom-5 size-28 rotate-12 opacity-90 transition-transform duration-500 group-hover:rotate-45 group-hover:scale-105"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g transform="translate(50,50)">
            <rect x="-6" y="-45" width="12" height="90" rx="6" ry="6" fill="#B4F105" />
            <rect x="-6" y="-45" width="12" height="90" rx="6" ry="6" fill="#B4F105" transform="rotate(60)" />
            <rect x="-6" y="-45" width="12" height="90" rx="6" ry="6" fill="#B4F105" transform="rotate(120)" />
          </g>
        </svg>
      )}

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {isDark && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <span className="size-1.5 rounded-full bg-[#B4F105]" />
              Utama
            </span>
          )}
          <h2 className={`text-sm font-semibold ${isDark ? "text-white/80" : "text-[#6C7E75]"}`}>{label}</h2>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Info ${label}`}
              title={`Info ${label}`}
              className={`size-9 shrink-0 rounded-full text-inherit ${
                isDark ? "hover:bg-white/10" : "hover:bg-[#072F1F]/10"
              }`}
            >
              <Info className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="max-w-[calc(100vw-2rem)] rounded-[14px] border-[#E9EFEF] text-sm leading-relaxed">
            {info}
          </PopoverContent>
        </Popover>
      </div>

      <p className="relative z-10 mt-4 break-words text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl lg:text-5xl">
        {display}
      </p>

      <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={`rounded-full px-4 font-bold ${
                isDark
                  ? "border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  : isSage
                    ? "border-[#051C12]/20 bg-white/60 text-[#051C12] hover:bg-white"
                    : "border-[#E9EFEF] bg-[#F4F6F5] text-[#051C12] hover:bg-[#E2E8DF]"
              }`}
            >
              Rincian
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[24px] border-[#E9EFEF]">
            <DialogHeader>
              <DialogTitle className="font-bold text-[#0B130F]">{label}</DialogTitle>
              <DialogDescription className="text-[#6C7E75]">{info}</DialogDescription>
            </DialogHeader>
            {children}
          </DialogContent>
        </Dialog>
        {action}
      </div>
    </section>
  );
}

export function DashboardSummary({ data, member, adminDetails }: { data: KopData; member?: Member; adminDetails?: ReactNode }) {
  const { data: balance } = useSuspenseQuery(cooperativeBalanceQuery);
  const year = new Date().getFullYear();
  const current = balance.interestByYear.find((row) => row.year === year);
  const past = balance.interestByYear.filter((row) => row.year < year).sort((a, b) => b.year - a.year);
  const totalSavings = member
    ? memberTotals(member.id, data).simpanan
    : data.members.reduce((sum, row) => {
        const totals = memberTotals(row.id, data);
        return sum + totals.simpanan + totals.annualDeposit;
      }, 0);
  const balanceInfo = `Uang yang benar-benar ada di rekening bank dan bisa dipinjamkan • Total simpanan ${rupiah(balance.totalFunds)} • Pinjaman beredar ${rupiah(balance.outstanding)}`;
  const interestInfo = `Per Anggota ${rupiah(current?.share ?? 0)} • Dibagi ke ${balance.memberCount} anggota • ${current?.distributed ? "Sudah dibagikan" : "Belum dibagikan"}`;

  return (
    <div className="space-y-5">
      <style>{`
        @keyframes kss-fade-up {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .kss-fade-up { opacity: 0; animation: kss-fade-up 0.5s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .kss-fade-up { opacity: 1; animation: none; }
        }
      `}</style>

      <SummaryCard
        label="Saldo Tersedia"
        value={rupiah(balance.available)}
        valueNumber={balance.available}
        info={balanceInfo}
        delay={0}
        action={
          <LoanRequestButton className="rounded-full border-none bg-[#B4F105] font-bold text-[#051C12] hover:bg-[#c1f824] hover:text-[#051C12]" />
        }
      >
        <dl className="divide-y divide-[#E9EFEF] text-sm">
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#6C7E75]">Total simpanan</dt>
            <dd className="font-bold text-[#0B130F] tabular-nums">{rupiah(balance.totalFunds)}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#6C7E75]">Pinjaman beredar</dt>
            <dd className="font-bold text-[#0B130F] tabular-nums">{rupiah(balance.outstanding)}</dd>
          </div>
        </dl>
      </SummaryCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <SummaryCard
          label={`Pendapatan Bunga ${year}`}
          value={rupiah(current?.total ?? 0)}
          valueNumber={current?.total ?? 0}
          info={interestInfo}
          tone="gold"
          delay={120}
        >
          <ul className="divide-y divide-[#E9EFEF]">
            {past.map((row) => (
              <li key={row.year} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="font-semibold text-[#0B130F]">{row.year}</span>
                <span className="font-bold text-[#0B130F] tabular-nums">{rupiah(row.total)}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${row.distributed ? "bg-[#DCFCE7] text-[#22C55E]" : "bg-[#FFEDD5] text-[#F97316]"}`}>
                  {row.distributed ? "Sudah Dibagikan" : "Belum Dibagikan"}
                </span>
              </li>
            ))}
          </ul>
        </SummaryCard>

        <SummaryCard
          label="Total Simpanan"
          value={rupiah(totalSavings)}
          valueNumber={totalSavings}
          info="Wajib + tabungan + deposit"
          tone="light"
          delay={240}
        >
          {member ? <MemberView member={member} data={data} showPopup={false} /> : adminDetails}
        </SummaryCard>
      </div>

      {member && (
        <section
          aria-label="Anggota"
          className="card-soft kss-fade-up flex items-center gap-4 border border-[#E9EFEF] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(11,19,15,0.08)] sm:p-6"
          style={{ animationDelay: "360ms" }}
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-[18px] bg-[#072F1F] text-2xl font-extrabold text-[#B4F105]">
            {member.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-xl font-extrabold text-[#0B130F] sm:text-2xl">{member.name}</h1>
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#22C55E]">
              <span className="size-1.5 rounded-full bg-[#22C55E]" />
              Aktif
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
