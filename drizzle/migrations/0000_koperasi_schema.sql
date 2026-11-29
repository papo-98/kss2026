create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create table public.members (id uuid primary key default gen_random_uuid(), code int not null unique, name text not null, username text unique, user_id uuid unique, created_at timestamptz not null default now());
grant select, insert, update, delete on public.members to authenticated; grant all on public.members to service_role;
alter table public.members enable row level security;
create policy "members select" on public.members for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "members insert" on public.members for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "members update" on public.members for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "members delete" on public.members for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.my_member_ids() returns setof uuid language sql stable security definer set search_path = public as $$ select id from public.members where user_id = auth.uid() $$;
revoke execute on function public.my_member_ids() from public, anon;
grant execute on function public.my_member_ids() to authenticated, service_role;

create table public.savings (id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade, year int not null, month int not null, paid_date date, wajib numeric not null default 0, tabungan numeric not null default 0, deposit numeric not null default 0, method text, note text, unique(member_id, year, month));
create table public.annual_deposits (id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade, year int not null, paid_date date, amount numeric not null default 0, status text, method text);
create table public.loans (id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade, amount numeric not null default 0, tenor_months int not null default 1, loan_date date, start_date date, end_date date, note text, created_at timestamptz not null default now());
create table public.loan_payments (id uuid primary key default gen_random_uuid(), loan_id uuid not null references public.loans(id) on delete cascade, member_id uuid not null references public.members(id) on delete cascade, pay_date date, pokok numeric not null default 0, bunga numeric not null default 0, denda numeric not null default 0, method text, note text);
create table public.loan_history (id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade, date date not null, amount numeric not null default 0, bunga numeric not null default 0, denda numeric not null default 0, note text);
create index on public.annual_deposits(member_id); create index on public.loans(member_id); create index on public.loan_payments(loan_id); create index on public.loan_payments(member_id); create index on public.loan_history(member_id);

do $$ declare t text; begin
foreach t in array array['savings','annual_deposits','loans','loan_payments','loan_history'] loop
  execute format('grant select, insert, update, delete on public.%I to authenticated; grant all on public.%I to service_role; alter table public.%I enable row level security;', t,t,t);
  execute format('create policy "sel" on public.%I for select to authenticated using (member_id in (select public.my_member_ids()) or (select public.has_role((select auth.uid()),''admin'')))', t);
  execute format('create policy "ins" on public.%I for insert to authenticated with check ((select public.has_role((select auth.uid()),''admin'')))', t);
  execute format('create policy "upd" on public.%I for update to authenticated using ((select public.has_role((select auth.uid()),''admin'')))', t);
  execute format('create policy "del" on public.%I for delete to authenticated using ((select public.has_role((select auth.uid()),''admin'')))', t);
end loop; end $$;

create or replace function public.admin_exists() returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where role='admin') $$;
grant execute on function public.admin_exists() to anon, authenticated;