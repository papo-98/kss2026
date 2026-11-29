import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { setupFirstAdmin } from "@/lib/accounts.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "Buat Admin — Koperasi KSS" },
      { name: "description", content: "Buat akun admin pertama Koperasi KSS." },
      { property: "og:title", content: "Buat Admin — Koperasi KSS" },
      { property: "og:description", content: "Buat akun admin pertama Koperasi KSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SetupPage,
});

function SetupPage() {
  const setup = useServerFn(setupFirstAdmin);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error("Kata sandi minimal 8 karakter."); return; }
    setBusy(true);
    const r = await setup({ data: { email, password } });
    if (!r.ok) { setBusy(false); toast.error(r.error); return; }
    await supabase.auth.signInWithPassword({ email, password });
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-8 shadow-sm">
        <div>
          <h1 className="text-3xl">Admin pertama</h1>
          <p className="mt-2 text-sm text-muted-foreground">Halaman ini hanya bisa dipakai sekali, saat belum ada admin.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw">Kata sandi</Label>
          <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Membuat…" : "Buat admin"}</Button>
      </form>
    </main>
  );
}
