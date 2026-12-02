import { Link } from "@tanstack/react-router";
import { HandCoins, Home, PiggyBank, Users } from "lucide-react";

const items = [
  { label: "Beranda", hash: "beranda", icon: Home },
  { label: "Simpanan", hash: "simpanan", icon: PiggyBank },
  { label: "Pinjaman", hash: "pinjaman", icon: HandCoins },
  { label: "Anggota", hash: "anggota", icon: Users },
];

export function BottomNav() {
  return (
    <nav aria-label="Menu cepat" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ label, hash, icon: Icon }) => (
          <li key={hash}>
            <Link to="/dashboard" hash={hash} className="flex flex-col items-center gap-1 py-2.5 text-xs text-muted-foreground transition-colors hover:text-primary">
              <Icon className="size-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
