import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Clock, Eye, EyeOff, Lock, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usernameToEmail, memberAuthPassword } from "@/lib/koperasi";
import { KssLogo } from "@/components/kop/KssLogo";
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
  const [showPassword, setShowPassword] = useState(false);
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
      <div className="pointer-events-none absolute -top-12 -left-12 size-72 rounded-full bg-[radial-gradient(circle,rgba(180,241,5,0.18)_0%,rgba(180,241,5,0)_70%)]" />
      <div className="pointer-events-none absolute -right-12 -bottom-24 size-96 rounded-full bg-[radial-gradient(circle,rgba(180,241,5,0.18)_0%,rgba(180,241,5,0)_70%)]" />

      <div className="relative z-10 w-full max-w-[450px] rounded-[24px] border border-[#E9EFEF] bg-white p-7 shadow-[0_20px_50px_rgba(11,19,15,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_60px_rgba(11,19,15,0.12)] sm:p-10">
        <div className="mb-3 flex flex-col items-center justify-center gap-2 text-center">
          <div className="grid size-16 place-items-center rounded-[20px] bg-[#F4F6F5] p-2 shadow-sm">
            <KssLogo className="size-12" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-[#051C12]">
            Koperasi KSS
          </span>
        </div>

        <p className="text-center text-sm font-medium text-[#6C7E75]">
          Keluarga Sehat Sejahtera • Silakan masuk ke dashboard
        </p>

        <div className="mt-4 flex justify-center">
          <LiveClock />
        </div>

        <form onSubmit={submit} className="mt-7 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-xs font-bold text-[#0B130F]">
              Username atau email
            </Label>
            <div className="relative flex items-center">
              <User className="pointer-events-none absolute left-4 size-4 text-[#6C7E75]" />
              <Input
                id="username"
                className="h-12 rounded-[14px] border-[#E9EFEF] bg-[#F4F6F5] pl-11 pr-4 text-sm font-semibold text-[#0B130F] placeholder:text-[#879A91] focus-visible:border-[#072F1F] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#B4F105]/20"
                placeholder="username atau email@kss.id"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-xs font-bold text-[#0B130F]">
              Kata sandi
            </Label>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-4 size-4 text-[#6C7E75]" />
              <Input
                id="password"
                className="h-12 rounded-[14px] border-[#E9EFEF] bg-[#F4F6F5] pl-11 pr-11 text-sm font-semibold text-[#0B130F] placeholder:text-[#879A91] focus-visible:border-[#072F1F] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#B4F105]/20"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute right-4 text-[#6C7E75] transition-colors hover:text-[#072F1F]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={busy}
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#072F1F] text-sm font-bold text-white shadow-[0_2px_8px_rgba(11,19,15,0.02)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#051C12] hover:shadow-[0_4px_12px_rgba(180,241,5,0.2)]"
          >
            <span>{busy ? "Memproses…" : "Masuk ke Dashboard"}</span>
            {!busy && <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />}
          </Button>

          {needsSetup && (
            <p className="rounded-[14px] border border-[#B4F105]/40 bg-[#B4F105]/15 p-3 text-sm font-medium text-[#051C12]">
              Belum ada admin.{" "}
              <Link to="/setup" className="font-bold underline">
                Buat akun admin pertama
              </Link>
            </p>
          )}
        </form>

        <p className="mt-7 text-center text-xs font-semibold text-[#6C7E75]">
          KSS © 2026 — Sehat Keluarganya, Sejahtera Koperasinya
        </p>
      </div>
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
    <p className="inline-flex min-h-8 items-center gap-2 rounded-full border border-[#E9EFEF] bg-[#F4F6F5] px-4 py-1 text-xs font-semibold text-[#072F1F] tabular-nums">
      <Clock className="size-3.5 shrink-0 text-[#072F1F]" />
      {now ? `${date} • ${time} WITA` : "\u00a0"}
    </p>
  );
}
