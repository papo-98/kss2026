import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { interestSharePerMember, isInterestDistributed, type InterestDistributionPage, type KopData } from "./koperasi";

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
    const [members, savings, deposits, loans, payments, history, distributions] = await Promise.all([
      all<KopData["members"][number]>("members", "code"),
      all<KopData["savings"][number]>("savings", "month"),
      all<KopData["deposits"][number]>("annual_deposits", "year"),
      all<KopData["loans"][number]>("loans", "loan_date"),
      all<KopData["payments"][number]>("loan_payments", "pay_date"),
      all<KopData["history"][number]>("loan_history", "date"),
      all<KopData["distributions"][number]>("interest_distributions", "year"),
    ]);
    return { members, savings, deposits, loans, payments, history, distributions };
  },
});

export const cooperativeBalanceQuery = queryOptions({
  queryKey: ["koperasi", "saldo-tersedia"],
  refetchInterval: 30000,
  queryFn: async () => {
    const [{ data, error }, byYear, kas, distributions] = await Promise.all([
      supabase.rpc("cooperative_balance"),
      supabase.rpc("cooperative_interest_by_year"),
      supabase.rpc("cooperative_kas"),
      supabase.from("interest_distributions").select("year,distributed_at"),
    ]);
    if (error) throw error;
    if (kas.error) throw kas.error;
    if (byYear.error) throw byYear.error;
    if (distributions.error) throw distributions.error;
    const summary = data?.[0];
    if (!summary) throw new Error("Saldo tersedia gagal dimuat");
    const totalFunds = Number(summary.total_funds);
    const outstanding = Number(summary.outstanding_loans);
    const memberCount = summary.member_count;
            const interestByYear = (byYear.data ?? []).map((r) => {
      const total = Number(r.total_interest);
      const distributed = isInterestDistributed(r.year) || (distributions.data ?? []).some((d) => d.year === r.year && d.distributed_at !== null);
      return { year: r.year, total, share: interestSharePerMember(total, memberCount), distributed };
    });
    const totalInterestAllYears = interestByYear.reduce((sum, r) => sum + r.total, 0);
    return {
      totalFunds,
      outstanding,
      // Saldo tersedia = saldo kas di rekening bank.
      available: Number(kas.data ?? 0),
      memberCount,
      interestByYear,
      totalInterestAllYears,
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

export const interestDistributionQuery = (year: number) => queryOptions({
  queryKey: ["koperasi", "pembagian-bunga", year],
  refetchInterval: 30000,
  queryFn: async (): Promise<InterestDistributionPage> => {
    const { data, error } = await supabase.rpc("interest_distribution_page", { p_year: year });
    if (error) throw error;
    if (!data) throw new Error("Data pembagian bunga gagal dimuat");
    const page = data as unknown as InterestDistributionPage;
    return {
      ...page,
      totalInterest: Number(page.totalInterest),
      memberCount: Number(page.memberCount),
      shareAmount: Number(page.shareAmount),
      recipients: (page.recipients ?? []).map((r) => ({ ...r, amount: Number(r.amount) })),
    };
  },
});

export async function setInterestRecipientReceived(year: number, memberId: string, received: boolean) {
  const { error } = await supabase.rpc("set_interest_recipient_received", { p_year: year, p_member_id: memberId, p_received: received });
  if (error) throw error;
}

export async function distributeInterest(year: number) {
  const { error } = await supabase.rpc("distribute_interest", { p_year: year });
  if (error) throw error;
}

export const savingsLeaderboardQuery = queryOptions({
  queryKey: ["koperasi", "papan-juara"],
  refetchInterval: 30000,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("cooperative_savings_leaderboard");
    if (error) throw error;
    return (data ?? []).map((r) => ({ name: r.name, total: Number(r.total_savings), isMe: r.is_me }));
  },
});
