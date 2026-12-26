import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Banknote, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { roleQuery, saveRow, deleteRow } from "@/lib/data";
import { monthlyInterest, type Member, type LoanSummary } from "@/lib/koperasi";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { RecordDialog, type Field } from "./RecordDialog";

const loanFields: Field[] = [
  { name: "amount", label: "Nominal pinjaman", type: "number", required: true },
  { name: "tenor_months", label: "Tenor (bulan)", type: "number", required: true },
  { name: "loan_date", label: "Tanggal pinjam", type: "date" },
  { name: "start_date", label: "Mulai bayar", type: "date" },
  { name: "end_date", label: "Akhir bayar", type: "date" },
  { name: "note", label: "Catatan" },
];
const paymentFields: Field[] = [
  { name: "pay_date", label: "Tanggal bayar", type: "date", required: true },
  { name: "pokok", label: "Pokok", type: "number" },
  { name: "bunga", label: "Bunga", type: "number" },
  { name: "denda", label: "Denda", type: "number" },
  { name: "method", label: "Pembayaran" },
  { name: "note", label: "Keterangan" },
];

export function LoanActions({ loan, member }: { loan: LoanSummary; member: Member }) {
  const { data: role } = useSuspenseQuery(roleQuery);
  const qc = useQueryClient();
  if (!role.isAdmin) return null;
  const refresh = () => qc.invalidateQueries({ queryKey: ["koperasi"] });

  return (
    <>
      {loan.active && (
        <RecordDialog
          title="Catat angsuran"
          fields={paymentFields}
          initial={{ pay_date: new Date().toISOString().slice(0, 10), pokok: Math.min(Math.round(loan.installment), loan.remaining), bunga: monthlyInterest(loan.amount, member.is_dummy), method: "Transfer" }}
          onSubmit={async (v) => { await saveRow("loan_payments", { ...v, loan_id: loan.id, member_id: member.id }); await refresh(); }}
          trigger={
            <Button size="sm" className="rounded-[12px] bg-[#B4F105] font-bold text-[#051C12] hover:bg-[#c1f824]">
              <Banknote />
              Angsuran / Bayar
            </Button>
          }
        />
      )}
      <RecordDialog
        title="Ubah pinjaman"
        fields={loanFields}
        initial={loan}
        onSubmit={async (v) => { await saveRow("loans", v, loan.id); await refresh(); }}
        trigger={
          <Button size="sm" variant="outline" className="rounded-[12px] border-[#0B130F]/10 bg-white font-bold text-[#051C12] hover:bg-[#F8FAF9]">
            <Pencil />
            Edit
          </Button>
        }
      />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="ghost" className="rounded-[12px] font-bold text-[#EF4444] hover:bg-[#FEE2E2] hover:text-[#EF4444]">
            <Trash2 />
            Hapus
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="rounded-[24px] border-[#E9EFEF]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bold text-[#0B130F]">Hapus pinjaman ini?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#6C7E75]">Data pinjaman yang dihapus tidak dapat dikembalikan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[12px]">Batal</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-[12px] bg-[#EF4444] font-bold hover:bg-[#dc2626]"
              onClick={async () => { try { await deleteRow("loans", loan.id); await refresh(); toast.success("Pinjaman dihapus"); } catch { toast.error("Gagal menghapus pinjaman"); } }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
