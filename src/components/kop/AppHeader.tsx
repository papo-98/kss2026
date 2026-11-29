import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { roleQuery } from "@/lib/data";
import { Button } from "@/components/ui/button";

export function AppHeader() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: role } = useQuery(roleQuery);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const link = "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground";
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-primary font-display text-sm text-gold">K</span>
          <span className="font-display text-lg">Koperasi KSS</span>
        </Link>
        <nav className="flex items-center gap-1">
          {role?.isAdmin && (
            <>
              <Link to="/dashboard" className={link} activeProps={{ className: "bg-secondary text-foreground" }}>Anggota</Link>
              <Link to="/kas" className={link} activeProps={{ className: "bg-secondary text-foreground" }}>Kas</Link>
            </>
          )}
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Keluar">
            <LogOut className="size-4" /> <span className="hidden sm:inline">Keluar</span>
          </Button>
        </nav>
      </div>
    </header>
  );
}
