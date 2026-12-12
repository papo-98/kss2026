import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { kopQuery, roleQuery } from "@/lib/data";
import { Button } from "@/components/ui/button";

export function AppHeader() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: role } = useQuery(roleQuery);
  const { data: kop } = useQuery(kopQuery);
  const name = kop?.members.find((m) => m.user_id === role?.userId)?.name ?? (role?.isAdmin ? "Admin" : "");

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-display text-base font-bold text-gold shadow-md">K</span>
          <span className="font-display text-sm sm:text-lg">Koperasi KSS</span>
        </Link>
        <div className="flex min-w-0 items-center gap-1">
          <div className="min-w-0 text-right leading-tight">
            {name && <p className="truncate text-sm font-medium">Halo, {name}</p>}
          </div>
        <nav className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Keluar">
            <LogOut className="size-4" />
          </Button>
        </nav>
        </div>
      </div>
    </header>
  );
}
