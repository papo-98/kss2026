import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { kopQuery, roleQuery } from "@/lib/data";
import { loanRequestUrl } from "@/lib/koperasi";

/** Always use the signed-in account, even while an admin views another member. */
export function LoanRequestButton({ className }: { className?: string }) {
  const { data } = useSuspenseQuery(kopQuery);
  const { data: role } = useSuspenseQuery(roleQuery);
  const me = role.userId ? data.members.find((member) => member.user_id === role.userId) : undefined;

  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className={
        className ??
        "rounded-full border-[#072F1F]/15 bg-[#B4F105] font-bold text-[#051C12] transition-all hover:bg-[#c1f824] hover:text-[#051C12]"
      }
    >
      <a
        href={me?.rekening ? loanRequestUrl(me) : undefined}
        onClick={(event) => {
          if (!me) {
            event.preventDefault();
            toast.error("Akun Anda belum terhubung ke anggota. Pengajuan harus memakai akun anggota sendiri.");
            return;
          }
          if (!me.rekening) {
            event.preventDefault();
            toast.error("Rekening belum diisi. Hubungi pengurus koperasi.");
            return;
          }
          toast.success("Pilih grup KSS, template sudah terisi otomatis!");
        }}
      >
        Ajukan Pinjaman
      </a>
    </Button>
  );
}
