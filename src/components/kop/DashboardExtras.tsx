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
    <div className="space-y-6">
      <section aria-label={`Profit Berjalan ${year}`} className="card-soft border border-[#E9EFEF] bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#0B130F]">Profit Berjalan {year}</h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              distributed ? "bg-[#DCFCE7] text-[#22C55E]" : "bg-[#B4F105]/25 text-[#051C12]"
            }`}
          >
            <span className={`size-1.5 rounded-full ${distributed ? "bg-[#22C55E]" : "bg-[#072F1F]"}`} />
            {distributed ? "Sudah Dibagikan" : "Masih Berjalan"}
          </span>
        </div>
        <div className="mt-5 grid gap-6 border-t border-[#E9EFEF] pt-5 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-[#6C7E75]">Bunga terkumpul {year}</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#0B130F] sm:text-3xl">{rupiah(total)}</p>
            <p className="mt-2 text-xs text-[#6C7E75]">
              {distributed ? "Profit tahun ini sudah dibagikan ke anggota." : "Terus bertambah setiap ada cicilan masuk"}
            </p>
          </div>
          <div className="rounded-[18px] bg-[#F4F6F5] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#6C7E75]">
              <TrendingUp className="size-4 text-[#072F1F]" />
              Jatah per anggota
            </p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#072F1F]">{rupiah(share)}</p>
            <Progress
              value={balance.memberCount > 0 ? 100 / balance.memberCount : 0}
              className="mt-3 h-2.5 rounded-full bg-white [&>div]:rounded-full [&>div]:bg-[#B4F105]"
              aria-label="Porsi bunga per anggota"
            />
            <p className="mt-2 text-xs text-[#6C7E75]">Dibagi rata ke {balance.memberCount} anggota</p>
          </div>
        </div>
      </section>

      <section aria-label="Papan Juara Simpanan" className="card-soft border border-[#E9EFEF] bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#0B130F]">Papan Juara Simpanan</h2>
          {topMe >= 0 && topMe < 3 && (
            <span className="rounded-full bg-[#B4F105]/25 px-3 py-1 text-xs font-bold text-[#051C12]">
              Kamu di peringkat #{topMe + 1}!
            </span>
          )}
        </div>
        <ol className="mt-4 space-y-2.5">
          {rankings.map((r, i) => (
            <li
              key={r.name}
              className={`grid grid-cols-[2rem_2.75rem_minmax(0,1fr)] items-center gap-3 rounded-[14px] p-3 transition-colors sm:grid-cols-[2rem_2.75rem_minmax(0,1fr)_minmax(8rem,1fr)] ${
                r.isMe ? "bg-[#E2E8DF]/60" : "bg-[#F4F6F5] hover:bg-[#051C12]/[0.05]"
              }`}
            >
              <span className="text-center text-lg font-bold text-[#0B130F]" aria-label={`Peringkat ${i + 1}`}>
                {["🥇", "🥈", "🥉"][i] ?? i + 1}
              </span>
              <span className="grid size-11 place-items-center rounded-[14px] bg-[#072F1F] text-base font-extrabold text-[#B4F105]">
                {r.name.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="break-words text-sm font-bold text-[#0B130F]">
                  {r.name}
                  {r.isMe && (
                    <span className="ml-2 rounded-full bg-[#072F1F] px-2 py-0.5 text-[10px] font-bold text-[#B4F105]">
                      Kamu
                    </span>
                  )}
                </p>
                <p className="text-xs font-bold tabular-nums text-[#6C7E75]">{rupiah(r.total)}</p>
              </div>
              <Progress
                value={Math.max(0, (r.total / highest) * 100)}
                className="col-start-3 h-2.5 rounded-full bg-white sm:col-start-auto [&>div]:rounded-full [&>div]:bg-[#B4F105]"
              />
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Riwayat Pembagian" className="card-soft border border-[#E9EFEF] bg-white p-6 sm:p-7">
        <h2 className="text-xl font-bold text-[#0B130F]">Riwayat Pembagian</h2>
        <div className="mt-4 space-y-4">
          {PROFIT_HISTORY.map((h) => {
            const sudahDibagi = isInterestDistributed(h.year);
            return (
              <div key={h.year} className="rounded-[18px] border border-[#E9EFEF] bg-[#F4F6F5]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-bold text-[#0B130F]">{h.note} - {h.year}</p>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                        sudahDibagi ? "bg-[#DCFCE7] text-[#22C55E]" : "bg-[#FFEDD5] text-[#F97316]"
                      }`}
                    >
                      <span className={`size-1.5 rounded-full ${sudahDibagi ? "bg-[#22C55E]" : "bg-[#F97316]"}`} />
                      {sudahDibagi ? "Sudah Dibagikan" : "Rencana / Belum Dibagikan"}
                    </span>
                    <p className="font-extrabold text-[#0B130F] tabular-nums">{rupiah(h.total)}</p>
                  </div>
                </div>
                <p className="mt-1 text-xs font-medium text-[#6C7E75]">Dibagi ke 7 anggota yang sama</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  {h.perMember.map((amount, i) => (
                    <div key={i} className="rounded-[10px] border border-[#E9EFEF] bg-white px-3 py-2 font-semibold text-[#0B130F] tabular-nums">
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
