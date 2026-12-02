import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock, Lock, User } from "lucide-react";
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
    <main className="bg-login relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full border border-gold/30" />
      <div className="pointer-events-none absolute -right-28 -bottom-28 size-96 rounded-full border border-primary-foreground/20" />
      <div className="relative w-full max-w-sm text-center text-primary-foreground">
        <p className="font-display text-6xl font-bold tracking-wider">KSS</p>
        <p className="mt-2 text-base font-medium">Koperasi Keluarga Sehat Sejahtera</p>
        <p className="mt-1 text-sm italic text-gold">Sehat Keluarganya, Sejahtera Koperasinya</p>
        <LiveClock />
      </div>
      <form onSubmit={submit} className="relative mt-8 w-full max-w-sm space-y-5 rounded-3xl bg-card p-6 text-card-foreground shadow-2xl shadow-primary/30 sm:p-8">
        <div>
          <h1 className="text-2xl">Masuk</h1>
          <p className="mt-1 text-sm text-muted-foreground">Gunakan username dari pengurus koperasi. Admin masuk dengan email.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="username">Username atau email</Label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="username" className="h-11 rounded-xl pl-10" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Kata sandi</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="password" className="h-11 rounded-xl pl-10" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
        </div>
        <Button type="submit" className="h-11 w-full rounded-xl font-bold transition-all hover:-translate-y-0.5 hover:shadow-lg" disabled={busy}>
          {busy ? "Memproses…" : "Masuk"}
        </Button>
        {needsSetup && (
          <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">
            Belum ada admin. <Link to="/setup" className="font-medium underline">Buat akun admin pertama</Link>
          </p>
        )}
        <p className="text-center text-xs text-muted-foreground">KSS © 2026 - Keluarga Sehat Sejahtera</p>
      </form>
    </main>
  );
}

function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const tz = "Asia/Makassar";
  const date = now?.toLocaleDateString("id-ID", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = now?.toLocaleTimeString("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/\./g, ":");
  return (
    <p className="mx-auto mt-5 inline-flex min-h-8 items-center gap-2 rounded-full border border-gold/40 bg-primary-foreground/10 px-4 py-1.5 text-xs font-medium backdrop-blur-sm tabular-nums sm:text-sm">
      <Clock className="size-3.5 shrink-0 text-gold" />
      {now ? `${date} - ${time} WITA` : "\u00a0"}
    </p>
  );
}
