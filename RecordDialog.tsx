import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type Field = { name: string; label: string; type?: "text" | "number" | "date" | "password"; required?: boolean };
type Values = Record<string, string>;

export function RecordDialog({
  title, fields, initial, onSubmit, trigger,
}: {
  title: string;
  fields: Field[];
  initial?: Record<string, unknown>;
  onSubmit: (v: Record<string, string | number | null>) => Promise<void>;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Values>({});
  const [busy, setBusy] = useState(false);

  function onOpen(o: boolean) {
    setOpen(o);
    if (o) {
      const v: Values = {};
      for (const f of fields) { const x = initial?.[f.name]; v[f.name] = x == null ? "" : String(x); }
      setVals(v);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const out: Record<string, string | number | null> = {};
    for (const f of fields) {
      const raw = (vals[f.name] ?? "").trim();
      out[f.name] = raw === "" ? (f.type === "number" ? 0 : null) : f.type === "number" ? Number(raw) : raw;
    }
    setBusy(true);
    try {
      await onSubmit(out);
      toast.success("Tersimpan");
      setOpen(false);
    } catch (err) {
      const m = typeof err === "object" && err && "message" in err ? String((err as { message: unknown }).message) : "";
      toast.error(m ? `Gagal menyimpan: ${m}` : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="rounded-[24px] border-[#E9EFEF] bg-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold text-[#0B130F]">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {fields.map((f) => (
            <div key={f.name} className="grid gap-1.5">
              <Label htmlFor={`f-${f.name}`} className="text-xs font-bold text-[#0B130F]">{f.label}</Label>
              <Input
                id={`f-${f.name}`}
                type={f.type ?? "text"}
                inputMode={f.type === "number" ? "numeric" : undefined}
                required={f.required}
                value={vals[f.name] ?? ""}
                onChange={(e) => setVals((v) => ({ ...v, [f.name]: e.target.value }))}
                className="h-10 rounded-[12px] border-[#0B130F]/10 bg-[#F4F6F5] text-sm font-medium text-[#0B130F] focus-visible:border-[#072F1F] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#B4F105]/20"
              />
            </div>
          ))}
          <DialogFooter className="pt-2">
            <Button
              type="submit"
              disabled={busy}
              className="rounded-[12px] bg-[#072F1F] px-5 font-bold text-white hover:bg-[#051C12]"
            >
              {busy ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
