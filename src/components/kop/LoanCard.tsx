import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { rupiah, tanggal, type LoanPayment, type LoanSummary } from "@/lib/koperasi";

export function LoanCard({ loan, actions, paymentActions }: { loan: LoanSummary; actions?: ReactNode; paymentActions?: (p: LoanPayment) => ReactNode }) {
  const pct = loan.amount ? Math.round((loan.paidPokok / Number(loan.amount)) * 100) : 0;
  return (
    <article className="rounded-xl border bg-card">
      <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl">{rupiah(Number(loan.amount))}</h3>
            {loan.active ? <Badge>Aktif</Badge> : <Badge variant="secondary">Lunas</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Dipinjam {tanggal(loan.loan_date)} · Tenor {loan.tenor_months} bulan · Cicilan ±{rupiah(loan.installment)}/bln
          </p>
          <p className="text-sm text-muted-foreground">Mulai bayar {tanggal(loan.start_date)} · Akhir {tanggal(loan.end_date)}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Sisa pinjaman</p>
          <p className="font-display text-2xl text-primary">{rupiah(loan.remaining)}</p>
          {actions && <div className="mt-2 flex gap-1 sm:justify-end">{actions}</div>}
        </div>
      </div>
      <div className="px-5 pb-4">
        <Progress value={pct} className="h-1.5" />
        <p className="mt-1.5 text-xs text-muted-foreground">{pct}% pokok terbayar · Bunga {rupiah(loan.totalBunga)} · Denda {rupiah(loan.totalDenda)}</p>
      </div>
      {loan.payments.length > 0 && (
        <div className="overflow-x-auto border-t">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr><th className="px-5 py-2 font-medium">#</th><th className="px-3 py-2 font-medium">Tanggal bayar</th><th className="px-3 py-2 text-right font-medium">Pokok</th><th className="px-3 py-2 text-right font-medium">Bunga</th><th className="px-3 py-2 text-right font-medium">Denda</th><th className="px-3 py-2 text-right font-medium">Jumlah</th><th className="px-3 py-2 font-medium">Metode</th>{paymentActions && <th />}</tr>
            </thead>
            <tbody>
              {loan.payments.map((p, i) => (
                <tr key={p.id} className="border-t">
                  <td className="px-5 py-2 text-muted-foreground">{i + 1}</td>
                  <td className="px-3 py-2">{tanggal(p.pay_date)}</td>
                  <td className="px-3 py-2 text-right">{rupiah(Number(p.pokok))}</td>
                  <td className="px-3 py-2 text-right">{rupiah(Number(p.bunga))}</td>
                  <td className="px-3 py-2 text-right">{rupiah(Number(p.denda))}</td>
                  <td className="px-3 py-2 text-right font-medium">{rupiah(Number(p.pokok) + Number(p.bunga) + Number(p.denda))}</td>
                  <td className="px-3 py-2 text-muted-foreground">{p.method ?? "—"}</td>
                  {paymentActions && <td className="px-3 py-1 text-right">{paymentActions(p)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}
