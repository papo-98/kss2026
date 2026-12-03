import { Link, useLocation } from "@tanstack/react-router";
import { HandCoins, Home, PiggyBank, Users } from "lucide-react";

const items = [
  { label: "Beranda", hash: "beranda", icon: Home },
  { label: "Simpanan", hash: "simpanan", icon: PiggyBank },
  { label: "Pinjaman", hash: "pinjaman", icon: HandCoins },
  { label: "Anggota", hash: "anggota", icon: Users },
];

export function BottomNav() {
  const { hash } = useLocation();
  const active = hash || "beranda";

  return (
    <nav aria-label="Menu cepat" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ label, hash, icon: Icon }) => {
          const isActive = active === hash;
          return (
            <li key={hash}>
              <Link
                to="/dashboard"
                hash={hash}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors ${isActive ? "text-emerald-700" : "text-muted-foreground hover:text-emerald-700"}`}
              >
                {isActive && <span className="absolute -top-px h-0.5 w-10 rounded-full bg-gold" />}
                <span className={`grid size-9 place-items-center rounded-full ${isActive ? "bg-emerald-100" : ""}`}>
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
