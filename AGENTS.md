<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Read cooperative balance through the authenticated aggregate-only `cooperative_balance` RPC, never by widening member detail RLS, so all members see the same total without seeing other members' records.
- Keep the balance query under the koperasi cache key so existing edit invalidations refresh the aggregate; available balance equals cash (`cooperative_kas` RPC, same flows as computeKas) because users want it to match the bank.
- Mark correction/dummy members with members.is_dummy; exclude them from outstanding loans and interest in both cooperative_balance and the dashboard, but keep them in computeKas so cash balance matches the bank.

- Read the savings leaderboard via the authenticated aggregate-only RPC; return only names, savings totals and self markers, never accounts or transaction rows, to preserve member privacy.
- Use the shared LoanCard and LoanActions for all loan surfaces; management controls require the verified admin role and database RLS remains the write boundary.
- Build loan-request templates only from the authenticated user's own member row; never select another member as a fallback.
- Use LoanRequestButton on every loan-request surface so both member modes share the same direct, encoded WhatsApp link without clipboard access.
- Keep interest payouts in the authenticated distribution RPCs with integer-rupiah allocations ordered by member code; this preserves totals and server-verified admin access.
- Record interest distributions separately in cash reporting and invalidate the koperasi cache after changes; member savings credits are not external cash deposits.
- Render the dashboard with the shared DashboardSummary; keep the admin member list inside its details dialog so the main view stays minimal.
- Historical distribution totals come from existing dummy loan amounts for prior years through the RLS-scoped koperasi query; never infer unrecorded recipient allocations or change cash records to move their presentation.
