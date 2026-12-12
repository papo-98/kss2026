import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, CircleDollarSign, Info, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { distributeInterest, interestDistributionQuery, kopQuery, setInterestRecipientReceived } from "@/lib/data";
import { DistributionHistory } from "@/components/kop/DistributionHistory";
import { rupiah, tanggal } from "@/lib/koperasi";
import { INTEREST_DISTRIBUTION_YEAR } from "@/lib/interest-distribution";

const pageQuery = interestDistributionQuery(INTEREST_DISTRIBUTION_YEAR);

export const Route = createFileRoute("/_authenticated/pembagian")({
  head: () => ({ meta: [
    { title: "Pembagian Bunga 2026 — Koperasi KSS" },
    { name: "description", content: "Pembagian hasil bunga 2026 dan status penerima Koperasi KSS." },
    { property: "og:title", content: "Pembagian Bunga 2026 — Koperasi KSS" },
    { property: "og:description", content: "Pembagian hasil bunga tahunan untuk tujuh anggota Koperasi KSS." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(pageQuery), context.queryClient.ensureQueryData(kopQuery)]); },
  component: DistributionPage,
  errorComponent: DistributionError,
  notFoundComponent: () => <p>Halaman pembagian tidak ditemukan.</p>,
});

function DistributionError() {
  const router = useRouter();
  return <div role="alert" className="space-y-4"><p>Pembagian bunga gagal dimuat.</p><Button onClick={() => router.invalidate()}>Coba Lagi</Button></div>;
}

function Status({ done, recipient = false }: { done: boolean; recipient?: boolean }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${done ? "bg-success/15 text-success" : "bg-gold-soft text-accent-foreground"}`}>
    {done && <Check className="size-3" />}{recipient ? (done ? "Sudah Terima" : "Belum Terima") : (done ? "Sudah Dibagikan" : "Belum Dibagikan")}
  </span>;
}

function DistributionPage() {
  const { data: page } = useSuspenseQuery(pageQuery);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["koperasi"] });
  const payout = useMutation({
    mutationFn: () => distributeInterest(page.year),
    onSuccess: async () => { await refresh(); toast.success("Pembagian bunga berhasil dicatat untuk semua anggota."); },
    onError: (error) => toast.error(error.message),
  });
  const receipt = useMutation({
    mutationFn: ({ memberId, received }: { memberId: string; received: boolean }) => setInterestRecipientReceived(page.year, memberId, received),
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });
  const busy = payout.isPending || receipt.isPending;
  return <div className="mx-auto max-w-3xl space-y-6">
    <div className="flex items-start justify-between gap-3">
      <div><h1 className="text-3xl sm:text-4xl">Pembagian Bunga</h1><p className="mt-2 text-sm text-muted-foreground">Akhir Desember {page.year}</p></div>
      <Button asChild variant="ghost" size="icon"><Link to="/dashboard" aria-label="Kembali ke Beranda"><ArrowLeft /></Link></Button>
    </div>
    <section className="card-soft bg-hero p-6 text-primary-foreground sm:p-8">
      <div className="flex items-center justify-between gap-3"><p className="text-sm">Total Bunga {page.year} yang Dibagikan</p><CircleDollarSign className="size-8 shrink-0 text-gold" /></div>
      <p className="mt-4 text-4xl font-bold tabular-nums sm:text-5xl">{rupiah(page.totalInterest)}</p>
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm"><p>Per Anggota: <strong>{rupiah(page.shareAmount)}</strong></p><p>Anggota: <strong>{page.memberCount} Orang</strong></p></div>
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-primary-foreground/20 pt-5"><p className="text-sm">Tanggal Pembagian: {tanggal(page.distributionDate)}</p><Status done={page.distributed} /></div>
    </section>
    <aside className="card-soft flex gap-3 bg-gold-soft p-5 text-sm leading-relaxed"><Info className="mt-0.5 size-5 shrink-0 text-accent-foreground" /><div><p>Pembagian hasil bunga ke anggota, bukan pengeluaran operasional. Setelah dibagikan, saldo kas berkurang {rupiah(page.totalInterest)} dan saldo anggota bertambah sesuai nominal penerima.</p><p className="mt-2 font-medium">Enam anggota pertama: Rp 136.143 per orang. Anggota ke-7: Rp 136.142.</p></div></aside>
    <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-2xl">Daftar Penerima</h2><span className="text-sm text-muted-foreground">{page.recipients.filter((r) => r.received).length} / {page.memberCount} diterima</span></div>
      {page.recipients.map((r) => <article key={r.code} className="card-soft flex flex-wrap items-center gap-3 border bg-card p-4 sm:gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 font-display text-lg text-primary">{r.initial}</span>
        <div className="min-w-0 flex-1"><p className="font-semibold">{r.label}{r.isMe ? " · Kamu" : ""}</p>{page.canManage && <p className="text-sm text-muted-foreground">{r.name}</p>}<p className="mt-1 font-bold tabular-nums text-primary">{rupiah(r.amount)}</p></div>
        {page.canManage && r.memberId ? <Button variant="ghost" disabled={busy} aria-label={`${r.received ? "Batalkan" : "Tandai"} penerimaan ${r.label}`} onClick={() => { if (r.memberId) receipt.mutate({ memberId: r.memberId, received: !r.received }); }}><Status done={r.received} recipient /></Button> : <Status done={r.received} recipient />}
      </article>)}
    </section>
    <section className="border-t pt-5"><h2 className="text-2xl">Laporan Pembagian Bunga</h2><dl className="mt-4 space-y-3 text-sm">
      <div className="flex justify-between gap-4"><dt>Pendapatan Bunga {page.year}</dt><dd className="font-semibold tabular-nums">{rupiah(page.totalInterest)}</dd></div>
      <div className="flex justify-between gap-4"><dt>Pembagian Bunga ke Anggota</dt><dd className="font-semibold tabular-nums">{rupiah(page.distributed ? page.totalInterest : 0)}</dd></div>
      <div className="flex justify-between gap-4 border-t pt-3"><dt>Sisa Bunga Belum Dibagi</dt><dd className="font-bold tabular-nums text-primary">{rupiah(page.distributed ? 0 : page.totalInterest)}</dd></div>
    </dl><Button asChild variant="link" className="mt-3 px-0"><Link to="/kas">Lihat Laporan Kas <ArrowLeft className="rotate-180" /></Link></Button></section>
    <DistributionHistory />
    {page.canManage && <div className="sticky bottom-20 z-10 border-t bg-background/95 py-4 backdrop-blur"><Button className="h-12 w-full rounded-xl" disabled={busy || !page.memberCount || page.totalInterest <= 0} onClick={() => payout.mutate()}><Send />{payout.isPending ? "Membagikan…" : "Bagikan Sekarang"}</Button><p className="mt-2 text-center text-xs text-muted-foreground">Semua penerima ditandai Sudah Terima; kas berkurang {rupiah(page.totalInterest)}.</p></div>}
  </div>;
}