import { useSuspenseQuery } from "@tanstack/react-query";
import { kopQuery } from "@/lib/data";
import { distributionHistory } from "@/lib/distribution-history";
import { rupiah } from "@/lib/koperasi";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function DistributionHistory() {
  const { data } = useSuspenseQuery(kopQuery);
  const rows = distributionHistory(data);
  if (!rows.length) return null;
  return (
    <section aria-label="Riwayat Pembagian" className="space-y-4 border-t border-[#E9EFEF] pt-6">
      <h2 className="text-xl font-bold text-[#0B130F]">Riwayat Pembagian</h2>
      <Accordion type="single" collapsible className="space-y-3">
        {rows.map((row) => (
          <AccordionItem
            key={row.year}
            value={String(row.year)}
            className="card-soft border border-[#0B130F]/[0.06] bg-white px-5 shadow-[0_2px_8px_rgba(11,19,15,0.02)]"
          >
            <AccordionTrigger className="gap-3 hover:no-underline">
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
                <span className="font-bold text-[#0B130F]">Tahun {row.year}</span>
                <span className="font-extrabold text-[#072F1F] tabular-nums">{rupiah(row.total)}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#22C55E]">
                  <span className="size-1.5 rounded-full bg-[#22C55E]" />
                  Sudah Dibagikan
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <p className="border-t border-[#E9EFEF] pt-4 text-sm font-medium text-[#6C7E75]">
                Data lama hanya mencatat total pembagian. Rincian nominal per anggota belum tercatat.
              </p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
