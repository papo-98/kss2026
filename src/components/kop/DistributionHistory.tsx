import { useSuspenseQuery } from "@tanstack/react-query";
import { kopQuery } from "@/lib/data";
import { distributionHistory } from "@/lib/distribution-history";
import { rupiah } from "@/lib/koperasi";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function DistributionHistory() {
  const { data } = useSuspenseQuery(kopQuery);
  const rows = distributionHistory(data);
  if (!rows.length) return null;
  return <section aria-label="Riwayat Pembagian" className="space-y-4 border-t pt-6">
    <h2 className="text-2xl">Riwayat Pembagian</h2>
    <Accordion type="single" collapsible className="space-y-3">
      {rows.map((row) => <AccordionItem key={row.year} value={String(row.year)} className="card-soft border bg-card px-4 sm:px-6">
        <AccordionTrigger className="gap-3 hover:no-underline">
          <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
            <span className="font-semibold">Tahun {row.year}</span>
            <span className="font-bold tabular-nums text-primary">{rupiah(row.total)}</span>
            <span className="rounded-full bg-success/15 px-3 py-1 text-xs text-success">Sudah Dibagikan</span>
          </span>
        </AccordionTrigger>
        <AccordionContent><p className="border-t pt-4 text-sm text-muted-foreground">Data lama hanya mencatat total pembagian. Rincian nominal per anggota belum tercatat.</p></AccordionContent>
      </AccordionItem>)}
    </Accordion>
  </section>;
}