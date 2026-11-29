import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { usernameToEmail } from "./koperasi";

export const setupFirstAdmin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().email(), password: z.string().min(8) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) > 0) return { ok: false as const, error: "Admin sudah ada. Silakan masuk." };
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true });
    if (error || !created.user) return { ok: false as const, error: "Akun admin gagal dibuat." };
    await supabaseAdmin.from("user_roles").insert({ user_id: created.user.id, role: "admin" });
    return { ok: true as const };
  });

export const setMemberLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ memberId: z.string().uuid(), username: z.string().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/), password: z.string().min(6) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { ok: false as const, error: "Hanya admin." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: member } = await supabaseAdmin.from("members").select("id,user_id").eq("id", data.memberId).single();
    if (!member) return { ok: false as const, error: "Anggota tidak ditemukan." };
    const email = usernameToEmail(data.username);
    let userId = member.user_id;
    if (userId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { email, password: data.password, email_confirm: true });
      if (error) return { ok: false as const, error: "Gagal memperbarui akun. Username mungkin sudah dipakai." };
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email, password: data.password, email_confirm: true });
      if (error || !created.user) return { ok: false as const, error: "Gagal membuat akun. Username mungkin sudah dipakai." };
      userId = created.user.id;
    }
    const { error } = await supabaseAdmin.from("members").update({ user_id: userId, username: data.username.toLowerCase() }).eq("id", data.memberId);
    if (error) return { ok: false as const, error: "Username sudah dipakai anggota lain." };
    return { ok: true as const };
  });
