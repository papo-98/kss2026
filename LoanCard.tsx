import { useState, type ReactNode } from "react";
import { CalendarDays, Hourglass, Banknote, CalendarCheck, Flag, ChartNoAxesCombined, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { canManageLoan, monthlyLoanPayment, rupiah, tanggal, type LoanPayment, type LoanSummary } from "@/lib/koperasi";

export function LoanCard({ loan, isAdmin = false, isDummy = false, actions, paymentActions }: { loan: LoanSummary; isAdmin?: boolean; isDummy?: boolean; actions?: ReactNode; paymentActions?: (p: LoanPayment) => ReactNode }) {
  const [details, setDetails] = useState(false);
  const pct = loan.amount ? Math.min(100, Math.round((loan.paidPokok / Number(loan.amount)) * 100)) : 0;
  const bill = monthlyLoanPayment(loan, isDummy);
  const manage = canManageLoan(isAdmin);
  const fields = [
    { icon: CalendarDays, label: "Dipinjam", value: tanggal(loan.loan_date) },
    { icon: Hourglass, label: "Tenor", value: `${loan.tenor_months} bulan` },
    { icon: Banknote, label: "Cicilan Pokok", value: `${rupiah(bill.pokok)}/bln` },
    { icon: CalendarCheck, label: "Mulai Bayar", value: tanggal(loan.start_date) },
    { icon: Flag, label: "Jatuh Tempo", value: tanggal(loan.end_date) },
    { icon: ChartNoAxesCombined, label: "Sisa Pinjaman", value: rupiah(loan.remaining) },
  ];
  return (
    <article className="card-soft min-w-0 overflow-hidden border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-2xl font-extrabold tracking-tight text-[#0B130F] tabular-nums">{rupiah(Number(loan.amount))}</h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isDummy
                ? "bg-[#E2E8DF] text-[#051C12]"
                : loan.active
                  ? "bg-[#FFEDD5] text-[#F97316]"
                  : "bg-[#DCFCE7] text-[#22C55E]"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isDummy ? "bg-[#051C12]" : loan.active ? "bg-[#F97316]" : "bg-[#22C55E]"
              }`}
            />
            {isDummy ? "Koreksi" : loan.active ? "Aktif" : "Lunas"}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {fields.map(({ icon: Icon, label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6C7E75]">
                <Icon className="size-4 shrink-0 text-[#072F1F]" />
                {label}
              </dt>
              <dd className="mt-1 break-words text-sm font-bold text-[#0B130F] tabular-nums sm:text-base">{value}</dd>
            </div>
          ))}
        </dl>

        <div>
          <Progress value={pct} className="h-2.5 rounded-full bg-[#F4F6F5] [&>div]:rounded-full [&>div]:bg-[#B4F105]" />
          <p className="mt-2 text-xs font-semibold text-[#6C7E75]">{pct}% pokok terbayar</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-[#E2E8DF] px-3 py-1.5 text-[#051C12]">Bunga {rupiah(loan.totalBunga)}</span>
          <span className="rounded-full bg-[#F4F6F5] px-3 py-1.5 text-[#6C7E75]">Denda {rupiah(loan.totalDenda)}</span>
        </div>

        {loan.active && !isDummy && (
          <div className="rounded-[18px] bg-[#072F1F] p-4 text-white">
            <p className="text-[11px] font-bold tracking-[0.08em] text-[#B4F105] uppercase">Total Bayar Bulan Ini</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{rupiah(bill.total)}</p>
            <p className="mt-1 text-xs font-medium text-white/75">
              Pokok {rupiah(bill.pokok)} + Bunga 1% {rupiah(bill.bunga)}
            </p>
          </div>
        )}

        {manage && actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}

        <Button
          variant="outline"
          size="sm"
          onClick={() => setDetails(!details)}
          aria-expanded={details}
          className="rounded-[12px] border-[#0B130F]/10 bg-white font-bold text-[#051C12] hover:bg-[#F8FAF9]"
        >
          <ChevronDown className={`size-4 transition-transform ${details ? "rotate-180" : ""}`} />
          {details ? "Tutup Rincian" : "Lihat Rincian"}
        </Button>
      </div>

      {details && (
        <div className="overflow-x-auto border-t border-[#0B130F]/[0.06]">
          {loan.payments.length === 0 ? (
            <p className="p-5 text-sm font-medium text-[#6C7E75]">Belum ada angsuran.</p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
                  {["#", "Tanggal bayar", "Pokok", "Bunga", "Denda", "Jumlah", "Metode"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 font-bold">{h}</th>
                  ))}
                  {manage && paymentActions && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B130F]/[0.05]">
                {loan.payments.map((p, i) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#B4F105]/[0.04]">
                    <td className="px-4 py-3 font-semibold text-[#6C7E75]">{i + 1}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-[#0B130F]">{tanggal(p.pay_date)}</td>
                    {[Number(p.pokok), Number(p.bunga), Number(p.denda), Number(p.pokok) + Number(p.bunga) + Number(p.denda)].map((n, j) => (
                      <td key={j} className="whitespace-nowrap px-4 py-3 text-right font-semibold text-[#0B130F] tabular-nums">{rupiah(n)}</td>
                    ))}
                    <td className="px-4 py-3 text-[#6C7E75]">{p.method ?? "—"}</td>
                    {manage && paymentActions && <td className="px-3 py-2">{paymentActions(p)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </article>
  );
}
