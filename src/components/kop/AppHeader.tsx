import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { kopQuery, roleQuery } from "@/lib/data";
import { useWitaNow } from "./LiveClock";
import { Button } from "@/components/ui/button";

export function AppHeader() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: role } = useQuery(roleQuery);
  const { data: kop } = useQuery(kopQuery);
  const now = useWitaNow();
  const name = kop?.members.find((m) => m.user_id === role?.userId)?.name ?? (role?.isAdmin ? "Admin" : "");

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const link = "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground";
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-display text-base font-bold text-gold shadow-md">K</span>
          <span className="hidden font-display text-lg sm:inline">Koperasi KSS</span>
        </Link>
        <div className="flex min-w-0 items-center gap-1">
          <div className="min-w-0 text-right leading-tight">
            {name && <p className="truncate text-sm font-medium">Halo, {name}</p>}
            <p className="truncate text-[11px] text-muted-foreground tabular-nums">{now ? `${now.date} · ${now.time} WITA` : "\u00a0"}</p>
          </div>
        <nav className="flex shrink-0 items-center gap-1">
          {role?.isAdmin && (
            <>
              <Link to="/dashboard" className={`hidden sm:inline ${link}`} activeProps={{ className: "bg-secondary text-foreground" }}>Anggota</Link>
              <Link to="/kas" className={`hidden sm:inline ${link}`} activeProps={{ className: "bg-secondary text-foreground" }}>Kas</Link>
            </>
          )}
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Keluar">
            <LogOut className="size-4" />
          </Button>
        </nav>
        </div>
      </div>
    </header>
  );
}
