import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { usernameToEmail, memberAuthPassword, MIN_MEMBER_PASSWORD } from "./koperasi";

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
  .inputValidator((d) => z.object({ memberId: z.string().uuid(), username: z.string(), password: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { ok: false as const, error: "Hanya admin yang boleh mengatur login." };
    const username = data.username.trim().toLowerCase();
    if (username.length < 3 || username.length > 40) return { ok: false as const, error: "Username harus 3–40 karakter." };
    if (!/^[a-z0-9._-]+$/.test(username)) return { ok: false as const, error: "Username hanya boleh huruf, angka, titik, garis bawah atau tanda minus (tanpa spasi)." };
    if (data.password.length < MIN_MEMBER_PASSWORD) return { ok: false as const, error: `Kata sandi minimal ${MIN_MEMBER_PASSWORD} karakter.` };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: member, error: mErr } = await supabaseAdmin.from("members").select("id,user_id").eq("id", data.memberId).maybeSingle();
    if (mErr) return { ok: false as const, error: `Gagal membaca anggota: ${mErr.message}` };
    if (!member) return { ok: false as const, error: "Anggota tidak ditemukan." };
    const { data: dup } = await supabaseAdmin.from("members").select("id").eq("username", username).neq("id", data.memberId).limit(1);
    if (dup && dup.length > 0) return { ok: false as const, error: "Username sudah dipakai, coba yang lain." };
    const email = usernameToEmail(username);
    const password = memberAuthPassword(data.password);
    const authMsg = (m: string) => /already|registered|exists/i.test(m) ? "Username sudah dipakai, coba yang lain." : /password/i.test(m) ? `Kata sandi ditolak: ${m}` : `Gagal menyimpan akun: ${m}`;
    let userId = member.user_id;
    if (userId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { email, password, email_confirm: true });
      if (error) return { ok: false as const, error: authMsg(error.message) };
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !created.user) return { ok: false as const, error: authMsg(error?.message ?? "tidak diketahui") };
      userId = created.user.id;
    }
    const { error } = await supabaseAdmin.from("members").update({ user_id: userId, username }).eq("id", data.memberId);
    if (error) return { ok: false as const, error: /duplicate|unique/i.test(error.message) ? "Username sudah dipakai, coba yang lain." : `Gagal menyimpan: ${error.message}` };
    return { ok: true as const };
  });
