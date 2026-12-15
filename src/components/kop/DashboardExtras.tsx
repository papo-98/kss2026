import { useSuspenseQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { cooperativeBalanceQuery, savingsLeaderboardQuery } from "@/lib/data";
import { PROFIT_HISTORY, isInterestDistributed, rupiah } from "@/lib/koperasi";
import { Progress } from "@/components/ui/progress";

export function DashboardExtras() {
  const { data: balance } = useSuspenseQuery(cooperativeBalanceQuery);
  const { data: rankings } = useSuspenseQuery(savingsLeaderboardQuery);
  const year = new Date().getFullYear();
  const profit = balance.interestByYear.find((r) => r.year === year);
  const total = profit?.total ?? 0;
  const share = profit?.share ?? 0;
  const distributed = profit?.distributed ?? false;
  const highest = Math.max(1, ...rankings.map((r) => r.total));
  const topMe = rankings.findIndex((r) => r.isMe);

  return (
    <div className="space-y-8">
      <section aria-label={`Profit Berjalan ${year}`} className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl">Profit Berjalan {year}</h2>
          <span className={distributed ? "rounded-full bg-leaf/15 px-2.5 py-1 text-xs font-medium text-primary" : "rounded-full bg-gold-soft px-2.5 py-1 text-xs font-medium text-primary"}>
            {distributed ? "Sudah Dibagikan" : "Masih Berjalan"}
          </span>
        </div>
        <div className="grid gap-6 border-y border-gold/30 py-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted-foreground">Bunga terkumpul {year}</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-primary">{rupiah(total)}</p>
            <p className="mt-2 text-xs text-muted-foreground">{distributed ? "Profit tahun ini sudah dibagikan ke anggota." : "Terus bertambah setiap ada cicilan masuk"}</p>
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><TrendingUp className="size-4 text-gold" />Jatah per anggota</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums text-gold">{rupiah(share)}</p>
            <Progress value={balance.memberCount > 0 ? 100 / balance.memberCount : 0} className="mt-3 h-1.5 [&>div]:bg-gold" aria-label="Porsi bunga per anggota" />
            <p className="mt-2 text-xs text-muted-foreground">Dibagi rata ke {balance.memberCount} anggota</p>
          </div>
        </div>
      </section>
      <section aria-label="Papan Juara Simpanan" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Papan Juara Simpanan</h2>{topMe >= 0 && topMe < 3 && <span className="rounded-full bg-gold-soft px-3 py-1 text-sm font-semibold text-primary">Kamu di peringkat #{topMe + 1}!</span>}</div>
        <ol className="divide-y border-y">{rankings.map((r, i) => <li key={r.name} className={`grid grid-cols-[2rem_2.5rem_minmax(0,1fr)] items-center gap-3 px-2 py-4 sm:grid-cols-[2rem_2.5rem_minmax(0,1fr)_minmax(8rem,1fr)] ${r.isMe ? "bg-gold-soft/50" : ""}`}>
          <span className="text-center text-xl" aria-label={`Peringkat ${i + 1}`}>{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
          <span className="grid size-10 place-items-center rounded-full bg-primary font-display text-lg text-gold">{r.name.charAt(0)}</span>
          <div className="min-w-0"><p className="break-words font-medium">{r.name}{r.isMe && <span className="ml-2 text-xs text-muted-foreground">Kamu</span>}</p><p className="text-sm font-semibold tabular-nums text-primary">{rupiah(r.total)}</p></div>
          <Progress value={Math.max(0, r.total / highest * 100)} className="col-start-3 h-1.5 sm:col-start-auto [&>div]:bg-gold" />
        </li>)}</ol>
      </section>

      {/* === RIWAYAT PEMBAGIAN - BARU DITAMBAH, AMBIL DARI PROFIT_HISTORY DI koperasi.ts === */}
      <section aria-label="Riwayat Pembagian" className="space-y-4">
        <h2 className="text-2xl">Riwayat Pembagian</h2>
        <div className="space-y-4">
          {PROFIT_HISTORY.map((h) => {
            const sudahDibagi = isInterestDistributed(h.year);
            return (
              <div key={h.year} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-bold">{h.note} - {h.year}</p>
                  <div className="flex items-center gap-2">
                    <span className={sudahDibagi ? "rounded-full bg-leaf/15 px-2.5 py-1 text-xs font-medium text-primary" : "rounded-full bg-gold-soft px-2.5 py-1 text-xs font-medium text-primary"}>
                      {sudahDibagi ? "Sudah Dibagikan" : "Rencana / Belum Dibagikan"}
                    </span>
                    <p className="font-bold">{rupiah(h.total)}</p>
                  </div>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">Dibagi ke 7 anggota yang sama</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                  {h.perMember.map((amount, i) => (
                    <div key={i} className="rounded-lg bg-muted/50 px-3 py-2">
                      Anggota #{String(i + 1).padStart(2, "0")} - {rupiah(amount)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
