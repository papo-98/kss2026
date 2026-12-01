import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cooperativeAvailableBalance, interestSharePerMember, type KopData } from "./koperasi";

export type TableName = keyof Database["public"]["Tables"];

async function all<T>(table: TableName, order: string): Promise<T[]> {
  const { data, error } = await supabase.from(table).select("*").order(order).range(0, 9999);
  if (error) throw error;
  return data as unknown as T[];
}

// RLS decides what comes back: admins get everything, members only their own rows.
export const kopQuery = queryOptions({
  queryKey: ["koperasi"],
  queryFn: async (): Promise<KopData> => {
    const [members, savings, deposits, loans, payments, history] = await Promise.all([
      all<KopData["members"][number]>("members", "code"),
      all<KopData["savings"][number]>("savings", "month"),
      all<KopData["deposits"][number]>("annual_deposits", "year"),
      all<KopData["loans"][number]>("loans", "loan_date"),
      all<KopData["payments"][number]>("loan_payments", "pay_date"),
      all<KopData["history"][number]>("loan_history", "date"),
    ]);
    return { members, savings, deposits, loans, payments, history };
  },
});

export const cooperativeBalanceQuery = queryOptions({
  queryKey: ["koperasi", "saldo-tersedia"],
  refetchInterval: 30000,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("cooperative_balance");
    if (error) throw error;
    const summary = data?.[0];
    if (!summary) throw new Error("Saldo tersedia gagal dimuat");
    const totalFunds = Number(summary.total_funds);
    const outstanding = Number(summary.outstanding_loans);
    const totalInterest = Number(summary.total_interest);
    return {
      totalFunds,
      outstanding,
      available: cooperativeAvailableBalance(totalFunds, outstanding),
      totalInterest,
      memberCount: summary.member_count,
      interestShare: interestSharePerMember(totalInterest, summary.member_count),
    };
  },
});

export const roleQuery = queryOptions({
  queryKey: ["role"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return { isAdmin: false, userId: null as string | null, email: null as string | null };
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
    return { isAdmin: (data ?? []).some((r) => r.role === "admin"), userId: u.user.id, email: u.user.email ?? null };
  },
});

export async function saveRow(table: TableName, values: Record<string, unknown>, id?: string) {
  const q = id ? supabase.from(table).update(values as never).eq("id", id) : supabase.from(table).insert(values as never);
  const { error } = await q;
  if (error) throw error;
}

export async function deleteRow(table: TableName, id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
}

export async function upsertSaving(values: Record<string, unknown>) {
  const { error } = await supabase.from("savings").upsert(values as never, { onConflict: "member_id,year,month" });
  if (error) throw error;
}
