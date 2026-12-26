import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Info, Plus, Trash2, AlertTriangle, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { roleQuery } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Announcement = {
  id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "success";
  created_at: string;
};

const STORAGE_KEY = "kss-dismissed-announcements";

function getDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function AnnouncementBanner() {
  const qc = useQueryClient();
  const { data: role } = useQuery(roleQuery);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<"info" | "warning" | "success">("info");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDismissed(getDismissed());
  }, []);

  const { data: items = [] } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("id, title, body, type, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return (data ?? []) as Announcement[];
    },
  });

  function dismiss(id: string) {
    const next = [...new Set([...dismissed, id])];
    setDismissed(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("announcements").insert({
      title: title.trim(),
      body: body.trim(),
      type,
      is_active: true,
    });
    setBusy(false);
    if (error) {
      toast.error("Gagal membuat pengumuman.");
      return;
    }
    toast.success("Pengumuman dipublikasikan!");
    setTitle("");
    setBody("");
    setType("info");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["announcements"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) {
      toast.error("Gagal menghapus pengumuman.");
      return;
    }
    toast.success("Pengumuman dihapus.");
    qc.invalidateQueries({ queryKey: ["announcements"] });
  }

  const visible = role?.isAdmin ? items : items.filter((a) => !dismissed.includes(a.id));

  if (!role?.isAdmin && visible.length === 0) return null;

  const toneStyle = {
    info: {
      wrap: "border-[#072F1F]/15 bg-[#E2E8DF]/70 text-[#051C12]",
      badge: "bg-[#072F1F] text-[#B4F105]",
      icon: Info,
    },
    warning: {
      wrap: "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]",
      badge: "bg-[#F97316] text-white",
      icon: AlertTriangle,
    },
    success: {
      wrap: "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]",
      badge: "bg-[#22C55E] text-white",
      icon: CheckCircle2,
    },
  };

  return (
    <section aria-label="Pengumuman Admin" className="space-y-3">
      {role?.isAdmin && (
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-[#6C7E75] uppercase">
            <Bell className="size-3.5 text-[#072F1F]" />
            Pemberitahuan Dashboard
          </p>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 rounded-full bg-[#072F1F] px-3.5 text-xs font-bold text-[#B4F105] hover:bg-[#051C12]">
                <Plus className="size-3.5" />
                Pengumuman Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[24px] border-[#E9EFEF] bg-white sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-xl font-extrabold text-[#0B130F]">Buat Pengumuman</DialogTitle>
              </DialogHeader>
              <form onSubmit={submit} className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="ann-title" className="text-xs font-bold text-[#0B130F]">Judul</Label>
                  <Input
                    id="ann-title"
                    placeholder="Contoh: Jadwal Pembagian Bunga 2026"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 rounded-[12px] border-[#0B130F]/10 bg-[#F4F6F5] text-sm font-medium focus-visible:border-[#072F1F] focus-visible:bg-white"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="ann-body" className="text-xs font-bold text-[#0B130F]">Isi Pemberitahuan</Label>
                  <textarea
                    id="ann-body"
                    rows={3}
                    required
                    placeholder="Tulis info lengkap untuk semua anggota..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full rounded-[12px] border border-[#0B130F]/10 bg-[#F4F6F5] p-3 text-sm font-medium text-[#0B130F] outline-none focus:border-[#072F1F] focus:bg-white focus:ring-4 focus:ring-[#B4F105]/20"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs font-bold text-[#0B130F]">Jenis</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["info", "warning", "success"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setType(t)}
                        className={`rounded-[10px] border py-2 text-xs font-bold capitalize transition-colors ${
                          type === t
                            ? "border-[#072F1F] bg-[#072F1F] text-[#B4F105]"
                            : "border-[#0B130F]/10 bg-white text-[#6C7E75] hover:border-[#072F1F]"
                        }`}
                      >
                        {t === "info" ? "Info" : t === "warning" ? "Penting" : "Kabar Baik"}
                      </button>
                    ))}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={busy} className="rounded-[12px] bg-[#072F1F] px-5 font-bold text-white hover:bg-[#051C12]">
                    {busy ? "Mengirim…" : "Publikasikan"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {visible.map((item) => {
        const s = toneStyle[item.type] ?? toneStyle.info;
        const Icon = s.icon;
        return (
          <div
            key={item.id}
            className={`relative flex items-start gap-3.5 rounded-[18px] border p-4 shadow-[0_2px_8px_rgba(11,19,15,0.02)] ${s.wrap}`}
          >
            <span className={`grid size-9 shrink-0 place-items-center rounded-[12px] ${s.badge}`}>
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pr-6">
              <p className="text-sm font-extrabold">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed opacity-90">{item.body}</p>
              <p className="mt-1.5 text-[11px] font-semibold opacity-65">
                {new Date(item.created_at).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            {role?.isAdmin ? (
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label="Hapus pengumuman"
                className="absolute top-3.5 right-3.5 grid size-7 place-items-center rounded-full opacity-60 transition-opacity hover:bg-black/10 hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup pemberitahuan"
                className="absolute top-3.5 right-3.5 grid size-7 place-items-center rounded-full opacity-60 transition-opacity hover:bg-black/10 hover:opacity-100"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
