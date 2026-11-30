import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usernameToEmail, memberAuthPassword } from "@/lib/koperasi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Masuk — Koperasi KSS" },
      { name: "description", content: "Masuk untuk melihat simpanan dan pinjaman Anda di Koperasi KSS." },
      { property: "og:title", content: "Koperasi KSS" },
      { property: "og:description", content: "Masuk untuk melihat simpanan dan pinjaman Anda di Koperasi KSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/dashboard", replace: true });
    });
    supabase.rpc("admin_exists").then(({ data }) => setNeedsSetup(data === false));
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const email = usernameToEmail(username);
    let { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error && !username.includes("@")) ({ error } = await supabase.auth.signInWithPassword({ email, password: memberAuthPassword(password) }));
    setBusy(false);
    if (error) { toast.error("Username atau kata sandi salah."); return; }
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full border border-gold/60 font-display text-lg text-gold">K</span>
          <span className="font-display text-xl">Koperasi KSS</span>
        </div>
        <div className="max-w-md">
          <p className="mb-4 text-sm uppercase tracking-[0.2em] text-gold">Sejak 2023</p>
          <h1 className="text-5xl leading-tight">Simpan bersama, tumbuh bersama.</h1>
          <p className="mt-6 text-primary-foreground/70">
            Lihat simpanan wajib, tabungan, deposit dan pinjaman aktif Anda kapan saja.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/50">© {new Date().getFullYear()} Koperasi KSS</p>
        <div className="pointer-events-none absolute -right-32 -bottom-32 size-96 rounded-full border border-gold/20" />
        <div className="pointer-events-none absolute -right-16 -bottom-16 size-64 rounded-full border border-gold/30" />
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="text-3xl">Masuk</h2>
            <p className="mt-2 text-sm text-muted-foreground">Gunakan username dari pengurus koperasi. Admin masuk dengan email.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="username">Username atau email</Label>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Kata sandi</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Memproses…" : "Masuk"}
          </Button>
          {needsSetup && (
            <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">
              Belum ada admin. <Link to="/setup" className="font-medium underline">Buat akun admin pertama</Link>
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
