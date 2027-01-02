import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usernameToEmail, memberAuthPassword } from "@/lib/koperasi";
import { KssLogo } from "@/components/kop/KssLogo";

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
  const [remember, setRemember] = useState(true);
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
    if (error && !username.includes("@")) {
      ({ error } = await supabase.auth.signInWithPassword({
        email,
        password: memberAuthPassword(password),
      }));
    }
    setBusy(false);
    if (error) {
      toast.error("Username atau kata sandi salah.");
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main
      className="relative grid min-h-[100svh] place-items-center p-5 text-[#f2f4ee]"
      style={{
        backgroundColor: "#060807",
        backgroundImage: `
          radial-gradient(circle at 12% 14%, rgba(90, 117, 34, 0.28), transparent 42%),
          radial-gradient(circle at 88% 86%, rgba(114, 147, 39, 0.18), transparent 40%),
          radial-gradient(rgba(242, 244, 238, 0.08) 1px, transparent 1px)
        `,
        backgroundSize: "100% 100%, 100% 100%, 28px 28px",
      }}
    >
      <section
        className="w-full max-w-[920px] rounded-[16px] border border-[#f2f4ee]/[0.09] px-6 pt-7 pb-5 sm:px-10 sm:pt-7 sm:pb-5"
        style={{
          background:
            "radial-gradient(ellipse 46% 58% at 0% 0%, rgba(90, 117, 34, 0.45), transparent 72%), #0c100d",
          boxShadow: "0 32px 72px -18px rgba(0, 0, 0, 0.88)",
        }}
      >
        {/* HEADER */}
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="text-xl font-bold tracking-tight text-[#f2f4ee] no-underline">
            Koperasi KSS<span className="text-[#c5fb3f]">.</span>
          </Link>
          <LiveClock />
        </header>

        {/* STAGE 2 KOLOM */}
        <div className="grid grid-cols-1 items-center gap-10 pb-7 md:grid-cols-2 md:gap-12">
          {/* KOLOM KIRI: FORM */}
          <form onSubmit={submit} className="mx-auto flex w-full max-w-[360px] flex-col gap-4 md:mx-0">
            <div>
              <p className="text-[0.72rem] font-semibold tracking-[0.14em] text-[#c5fb3f] uppercase">
                Akses Anggota
              </p>
              <h1 className="my-1 text-[2.1rem] leading-[1.1] font-bold tracking-[-0.03em] text-[#f2f4ee]">
                Selamat datang
              </h1>
              <p className="text-[0.85rem] text-[#b9c2b3]">
                Masukkan username dan kata sandi untuk masuk ke dashboard.
              </p>
            </div>

            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-[0.8rem] font-semibold text-[#f2f4ee]"
              >
                Username atau email
              </label>
              <input
                id="username"
                type="text"
                placeholder="username atau email@kss.id"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className="h-11 w-full rounded-[10px] border border-[#f2f4ee]/[0.14] bg-[#111612] px-3.5 text-sm text-[#f2f4ee] placeholder:text-[#8d9988]/70 outline-none transition-all focus:border-[#c5fb3f] focus:shadow-[0_0_0_3px_rgba(197,251,63,0.22)]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-[0.8rem] font-semibold text-[#f2f4ee]"
              >
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="h-11 w-full rounded-[10px] border border-[#f2f4ee]/[0.14] bg-[#111612] pr-14 pl-3.5 text-sm text-[#f2f4ee] placeholder:text-[#8d9988]/70 outline-none transition-all focus:border-[#c5fb3f] focus:shadow-[0_0_0_3px_rgba(197,251,63,0.22)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer border-0 bg-transparent text-[0.7rem] font-bold tracking-wider text-[#8d9988] transition-colors hover:text-[#c5fb3f]"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[0.85rem] text-[#b9c2b3] select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-4 accent-[#c5fb3f]"
              />
              Tetap masuk di perangkat ini
            </label>

            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-[#c5fb3f] text-sm font-bold text-[#0b1008] transition-all hover:bg-[#d4ff66] disabled:opacity-60"
            >
              <span>{busy ? "Memproses…" : "Masuk ke Dashboard"}</span>
              {!busy && <ArrowRight className="size-4" />}
            </button>

            {needsSetup && (
              <p className="rounded-[10px] border border-[#c5fb3f]/30 bg-[#c5fb3f]/10 p-3 text-xs font-medium text-[#f2f4ee]">
                Belum ada admin.{" "}
                <Link to="/setup" className="font-bold text-[#c5fb3f] underline">
                  Buat akun admin pertama
                </Link>
              </p>
            )}
          </form>

          {/* KOLOM KANAN: VISUAL LINGKARAN LIME + LOGO KSS */}
          <div className="order-first grid place-items-center md:order-none">
            <div
              className="relative grid size-[210px] place-items-center rounded-full sm:size-[260px] md:size-[280px]"
              style={{
                background:
                  "radial-gradient(circle at 35% 30%, #d4ff66 0%, #c5fb3f 55%, #95c91f 100%)",
                boxShadow: "0 24px 52px -18px rgba(0, 0, 0, 0.72)",
              }}
            >
              <svg
                viewBox="0 0 120 120"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full text-[#0b1008]"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeOpacity="0.22"
                  strokeDasharray="6 6"
                />
              </svg>
              <KssLogo className="size-[115px] sm:size-[140px] md:size-[155px]" />
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <footer className="flex flex-col-reverse items-center justify-between gap-2 border-t border-[#f2f4ee]/[0.14] pt-3.5 text-[0.76rem] text-[#8d9988] sm:flex-row">
          <span>KSS © 2027 — Sehat Keluarganya, Sejahtera Koperasinya</span>
          <span className="font-semibold tracking-[0.08em] uppercase text-[#8d9988]">
            Keluarga Sehat Sejahtera
          </span>
        </footer>
      </section>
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
  const date = now?.toLocaleDateString("id-ID", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = now
    ?.toLocaleTimeString("id-ID", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
    .replace(/\./g, ":");

  return (
    <p className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-[#f2f4ee]/[0.12] bg-[#111612]/80 px-3 py-1 text-[0.72rem] font-semibold tracking-wide text-[#b9c2b3] tabular-nums">
      <Clock className="size-3.5 shrink-0 text-[#c5fb3f]" />
      {now ? `${date} • ${time} WITA` : "\u00a0"}
    </p>
  );
}
