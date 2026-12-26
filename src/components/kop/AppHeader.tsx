import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Asterisk, HandCoins, Home, LogOut, PieChart, PiggyBank, Users, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { kopQuery, roleQuery } from "@/lib/data";
import { Button } from "@/components/ui/button";

const navItems = [
  { label: "Dashboard", to: "/dashboard", icon: Home },
  { label: "Simpanan", to: "/simpanan", icon: PiggyBank },
  { label: "Pinjaman", to: "/pinjaman", icon: HandCoins },
  { label: "Anggota", to: "/anggota", icon: Users },
  { label: "Kas", to: "/kas", icon: Wallet },
  { label: "Pembagian", to: "/pembagian", icon: PieChart },
];

export function AppHeader() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: role } = useQuery(roleQuery);
  const { data: kop } = useQuery(kopQuery);
  const name = kop?.members.find((m) => m.user_id === role?.userId)?.name ?? (role?.isAdmin ? "Admin" : "");
  const initial = (name || "K").charAt(0).toUpperCase();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <>
      <aside
        aria-label="Navigasi utama"
        className="fixed top-0 left-0 z-30 hidden h-screen w-[260px] flex-col border-r border-white/10 bg-[#051C12] px-5 py-7 lg:flex"
      >
        <Link to="/dashboard" className="mb-10 flex items-center gap-2.5 pl-2 text-xl font-bold text-white">
          <Asterisk className="size-6 text-[#B4F105] transition-transform duration-300 hover:rotate-90" strokeWidth={2.75} />
          <span>Koperasi KSS</span>
        </Link>

        <div className="flex-1 overflow-y-auto">
          <p className="mb-3 pl-3 text-[11px] font-bold tracking-[0.12em] text-[#879A91]/70 uppercase">
            Menu
          </p>
          <ul className="space-y-1.5">
            {navItems.map(({ label, to, icon: Icon }) => {
              const isActive = pathname === to || (to === "/dashboard" && pathname === "/");
              return (
                <li key={to}>
                  <Link
                    to={to}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-white/[0.06] font-semibold text-white"
                        : "text-[#879A91] hover:bg-white/[0.03] hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-[15%] -left-5 h-[70%] w-1 rounded-r bg-[#B4F105]" />
                    )}
                    <Icon className={`size-5 ${isActive ? "text-[#B4F105]" : ""}`} />
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-auto flex items-center gap-3 rounded-[18px] border border-white/10 bg-white/[0.03] p-3 text-white">
          <div className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#072F1F] text-sm font-bold text-[#B4F105]">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name || "Pengguna"}</p>
            <p className="truncate text-xs text-[#879A91]/80">{role?.isAdmin ? "Administrator" : "Anggota KSS"}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Keluar"
            title="Keluar"
            className="grid size-8 shrink-0 place-items-center rounded-[10px] text-[#879A91] transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-black/5 bg-[#F4F6F5]/85 backdrop-blur-md lg:pl-[260px]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5 lg:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[#051C12] text-[#B4F105] shadow-sm">
              <Asterisk className="size-5" strokeWidth={2.75} />
            </span>
            <span className="text-base font-extrabold tracking-tight text-[#051C12]">Koperasi KSS</span>
          </Link>

          <div className="hidden min-w-0 lg:block">
            <p className="text-sm font-medium text-[#6C7E75]">
              Koperasi Keluarga Sehat Sejahtera
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-2.5">
            {name && (
              <div className="flex items-center gap-2.5 rounded-[14px] border border-[#E9EFEF] bg-white px-3 py-1.5 shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
                <div className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-[#072F1F] text-xs font-bold text-[#B4F105]">
                  {initial}
                </div>
                <p className="hidden truncate text-sm font-bold text-[#0B130F] sm:block">
                  Halo, {name}
                </p>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              aria-label="Keluar"
              title="Keluar"
              className="size-10 rounded-[14px] border border-[#E9EFEF] bg-white text-[#0B130F] shadow-[0_2px_8px_rgba(11,19,15,0.02)] hover:bg-[#FEE2E2] hover:text-[#EF4444]"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>
    </>
  );
}
