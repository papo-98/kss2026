import { useState, type ReactNode } from "react";
import { CalendarDays, Hourglass, Banknote, CalendarCheck, Flag, ChartNoAxesCombined, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    <article className="card-soft min-w-0 border bg-card">
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-sans text-2xl font-extrabold tabular-nums text-primary">{rupiah(Number(loan.amount))}</h3>
          <Badge variant={loan.active ? "default" : "secondary"}>{isDummy ? "Koreksi" : loan.active ? "Aktif" : "Lunas"}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-5">
          {fields.map(({ icon: Icon, label, value }) => <div key={label} className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="size-4 shrink-0 text-gold" />{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold tabular-nums sm:text-base">{value}</dd>
          </div>)}
        </dl>
        <div><Progress value={pct} className="h-1.5" /><p className="mt-2 text-xs text-muted-foreground">{pct}% pokok terbayar</p></div>
        <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-gold-soft px-3 py-1.5 text-primary">Bunga {rupiah(loan.totalBunga)}</span><span className="rounded-full bg-muted px-3 py-1.5">Denda {rupiah(loan.totalDenda)}</span></div>
        {loan.active && !isDummy && <div className="rounded-xl border border-gold/30 bg-gold-soft p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Bayar Bulan Ini</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">{rupiah(bill.total)}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Pokok {rupiah(bill.pokok)} + Bunga 1% {rupiah(bill.bunga)}</p>
        </div>}
        {manage && actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        <Button variant="outline" size="sm" onClick={() => setDetails(!details)} aria-expanded={details}><ChevronDown className="size-4" />{details ? "Tutup Rincian" : "Lihat Rincian"}</Button>
      </div>
      {details && <div className="overflow-x-auto border-t">
        {loan.payments.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Belum ada angsuran.</p> : <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["#", "Tanggal bayar", "Pokok", "Bunga", "Denda", "Jumlah", "Metode"].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}{manage && paymentActions && <th />}</tr></thead>
          <tbody>{loan.payments.map((p, i) => <tr key={p.id} className="border-t">
            <td className="px-3 py-2">{i + 1}</td><td className="whitespace-nowrap px-3 py-2">{tanggal(p.pay_date)}</td>
            {[Number(p.pokok), Number(p.bunga), Number(p.denda), Number(p.pokok) + Number(p.bunga) + Number(p.denda)].map((n, j) => <td key={j} className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{rupiah(n)}</td>)}
            <td className="px-3 py-2">{p.method ?? "—"}</td>{manage && paymentActions && <td className="px-3 py-1">{paymentActions(p)}</td>}
          </tr>)}</tbody>
        </table>}
      </div>}
    </article>
  );
}
