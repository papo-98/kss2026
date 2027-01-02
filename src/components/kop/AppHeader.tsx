import { Link, useLocation, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { HandCoins, Home, LogOut, PieChart, PiggyBank, Users, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { kopQuery, roleQuery } from "@/lib/data";
import { KssLogo } from "./KssLogo";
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
      <RouteProgressBar />

      <style>{`
        @keyframes kss-icon-pop {
          0% { transform: scale(0.45) translateY(6px); opacity: 0; }
          70% { transform: scale(1.16); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .kss-icon-pop {
          animation: kss-icon-pop 0.38s ease;
        }
      `}</style>

      {/* SIDEBAR DESKTOP */}
      <aside
        aria-label="Navigasi utama"
        className="fixed top-0 left-0 z-30 hidden h-screen w-[260px] flex-col border-r border-white/10 bg-[#051C12] px-5 py-7 lg:flex"
      >
        <Link to="/dashboard" className="mb-10 flex items-center gap-2.5 pl-1 text-xl font-bold text-white">
          <KssLogo className="size-8 shrink-0" onDark />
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

      {/* HEADER ATAS */}
      <header className="sticky top-0 z-20 border-b border-black/5 bg-[#F4F6F5]/85 backdrop-blur-md lg:pl-[260px]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5 lg:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[#051C12] p-1.5 shadow-sm">
              <KssLogo className="size-full" onDark />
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

      {/* FLOATING CURVED-NOTCH BOTTOM NAVBAR (MOBILE / TABLET) */}
      <NotchBottomNav />
    </>
  );
}

/* === PROGRESS BAR ATAS SAAT PINDAH HALAMAN === */
function RouteProgressBar() {
  const isLoading = useRouterState({ select: (s) => s.isLoading });
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let trickleTimer: ReturnType<typeof setInterval> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    if (isLoading) {
      setVisible(true);
      setProgress(25);
      trickleTimer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + Math.max(1.5, (90 - prev) * 0.14);
        });
      }, 180);
    } else if (visible) {
      setProgress(100);
      hideTimer = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 280);
    }

    return () => {
      if (trickleTimer) clearInterval(trickleTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [isLoading, visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-[100] h-[3.5px] bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-[#072F1F] via-[#B4F105] to-[#d4ff66]"
        style={{
          width: `${progress}%`,
          transition: progress === 100 ? "width 0.2s ease-out, opacity 0.28s ease" : "width 0.25s ease-out",
          opacity: progress === 100 ? 0 : 1,
          boxShadow: "0 0 12px rgba(180, 241, 5, 0.85), 0 0 4px rgba(180, 241, 5, 1)",
        }}
      />
    </div>
  );
}

function NotchBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const barRef = useRef<HTMLElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  const count = navItems.length;
  const tabWidthPct = 100 / count;

  const routeIndex = navItems.findIndex(
    (item) => pathname === item.to || (item.to === "/dashboard" && pathname === "/")
  );
  const [activeIdx, setActiveIdx] = useState(routeIndex >= 0 ? routeIndex : 0);
  const [dragging, setDragging] = useState(false);
  const [dragLeftPx, setDragLeftPx] = useState<number | null>(null);
  const [animKey, setAnimKey] = useState(0);

  const dragState = useRef<{ startX: number; initialLeft: number }>({ startX: 0, initialLeft: 0 });

  useEffect(() => {
    if (routeIndex >= 0 && routeIndex !== activeIdx) {
      setActiveIdx(routeIndex);
      setAnimKey((k) => k + 1);
    }
  }, [routeIndex, activeIdx]);

  function selectTab(i: number) {
    const clamped = Math.max(0, Math.min(count - 1, i));
    setActiveIdx(clamped);
    setAnimKey((k) => k + 1);
    navigate({ to: navItems[clamped].to });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!barRef.current || !sliderRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragState.current = {
      startX: e.clientX,
      initialLeft: sliderRef.current.offsetLeft,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || !barRef.current) return;
    const barW = barRef.current.offsetWidth;
    const slotW = barW / count;
    const rawX = dragState.current.initialLeft + (e.clientX - dragState.current.startX);
    const x = Math.max(0, Math.min(barW - slotW, rawX));
    setDragLeftPx(x);
    const hover = Math.max(0, Math.min(count - 1, Math.round(x / slotW)));
    if (hover !== activeIdx) {
      setActiveIdx(hover);
      setAnimKey((k) => k + 1);
    }
  }

  function handlePointerUp() {
    if (!dragging || !barRef.current) return;
    setDragging(false);
    const barW = barRef.current.offsetWidth;
    const slotW = barW / count;
    const finalIdx =
      dragLeftPx !== null
        ? Math.max(0, Math.min(count - 1, Math.round(dragLeftPx / slotW)))
        : activeIdx;
    setDragLeftPx(null);
    selectTab(finalIdx);
  }

  const ActiveIcon = navItems[activeIdx]?.icon ?? Home;

  return (
    <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 flex justify-center px-3 pt-6 pb-3 lg:hidden">
      <nav
        ref={barRef}
        aria-label="Navigasi bawah"
        className="pointer-events-auto relative flex h-[72px] w-full max-w-[440px] flex-col justify-between rounded-[32px] bg-[#051C12] pb-1.5 shadow-[0_16px_36px_rgba(5,28,18,0.38)] select-none"
      >
        {/* SLIDER NOTCH & BUBBLE */}
        <div
          ref={sliderRef}
          className="pointer-events-none absolute top-0 z-10 flex h-full justify-center"
          style={{
            width: `${tabWidthPct}%`,
            left: dragLeftPx !== null ? `${dragLeftPx}px` : `${activeIdx * tabWidthPct}%`,
            transition: dragging ? "none" : "left 0.48s cubic-bezier(0.22, 1.5, 0.4, 1)",
          }}
        >
          {/* Curved Notch */}
          <svg
            viewBox="0 0 92 34"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-0 left-1/2 h-[32px] w-[84px] -translate-x-1/2"
            aria-hidden="true"
          >
            <path
              d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0 Z"
              fill="#F4F6F5"
            />
            <path
              d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0"
              fill="none"
              stroke="rgba(180,241,5,0.22)"
              strokeWidth="1.2"
            />
          </svg>

          {/* Draggable Lime Bubble */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`pointer-events-auto absolute -top-[18px] left-1/2 flex size-[52px] -translate-x-1/2 touch-none items-center justify-center rounded-full transition-transform duration-200 ${
              dragging ? "scale-[1.08] cursor-grabbing" : "cursor-grab"
            }`}
            style={{
              background: "linear-gradient(135deg, #d4ff66 0%, #B4F105 55%, #8ec700 100%)",
              boxShadow: dragging
                ? "0 16px 28px rgba(180,241,5,0.5), 0 4px 10px rgba(0,0,0,0.3)"
                : "0 10px 22px rgba(180,241,5,0.42), 0 3px 8px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,0.5)",
            }}
          >
            <span key={animKey} className="kss-icon-pop pointer-events-none flex text-[#051C12]">
              <ActiveIcon className="size-6" strokeWidth={2.4} />
            </span>
          </div>
        </div>

        {/* TABS ROW */}
        <div className="relative z-[5] flex h-[54px] w-full">
          {navItems.map((item, i) => {
            const Icon = item.icon;
            const isActive = i === activeIdx;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => selectTab(i)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className="group relative flex flex-1 cursor-pointer items-center justify-center border-0 bg-transparent outline-none [-webkit-tap-highlight-color:transparent]"
              >
                <Icon
                  className={`size-[22px] transition-all duration-200 ${
                    isActive
                      ? "pointer-events-none scale-50 opacity-0"
                      : "text-[#879A91] group-hover:scale-110 group-hover:text-[#B4F105]"
                  }`}
                />
                {/* Tooltip */}
                <span className="pointer-events-none absolute -top-9 rounded-[6px] bg-[#072F1F] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#B4F105] opacity-0 shadow-md transition-all duration-200 translate-y-1 group-hover:translate-y-0 group-hover:opacity-100">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Home Indicator */}
        <div className="mx-auto h-1 w-[104px] rounded-full bg-white/20" />
      </nav>
    </div>
  );
}
