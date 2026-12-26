import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/kop/AppHeader";
import { BottomNav } from "@/components/kop/BottomNav";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
  },
  component: () => (
    <div className="min-h-screen bg-[#F4F6F5]">
      <AppHeader />
      <main className="min-h-screen px-4 pt-6 pb-28 sm:px-6 lg:pl-[284px] lg:pr-8 lg:pb-12">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  ),
});
