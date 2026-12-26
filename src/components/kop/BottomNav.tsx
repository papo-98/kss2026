import { Link, useLocation } from "@tanstack/react-router";
import { HandCoins, Home, PieChart, PiggyBank, Users } from "lucide-react";

const items = [
  { label: "Beranda", to: "/dashboard", icon: Home },
  { label: "Simpanan", to: "/simpanan", icon: PiggyBank },
  { label: "Pinjaman", to: "/pinjaman", icon: HandCoins },
  { label: "Anggota", to: "/anggota", icon: Users },
  { label: "Pembagian", to: "/pembagian", icon: PieChart },
];

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Menu cepat"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#051C12]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ label, to, icon: Icon }) => {
          const isActive = pathname === to || (to === "/dashboard" && pathname === "/");
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  isActive ? "text-white" : "text-[#879A91] hover:text-white"
                }`}
              >
                {isActive && <span className="absolute -top-px h-0.5 w-10 rounded-full bg-[#B4F105]" />}
                <span className={`grid size-9 place-items-center rounded-[12px] transition-colors ${isActive ? "bg-white/10 text-[#B4F105]" : ""}`}>
                  <Icon className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
