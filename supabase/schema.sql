-- Run once in a dedicated Supabase project. Provision membership via trusted admin only.
create table public.members(id uuid primary key references auth.users on delete cascade, kind text not null check(kind in ('coach','athlete')), coach uuid references public.members);
create table public.plans(id uuid primary key, owner uuid not null default auth.uid() references public.members, body jsonb not null);
create table public.assignments(id uuid primary key, owner uuid not null default auth.uid() references public.members, athlete uuid not null references public.members, body jsonb not null);
create table public.reports(id uuid primary key, assignment uuid not null references public.assignments, athlete uuid not null default auth.uid() references public.members, body jsonb not null);
alter table public.members enable row level security;
alter table public.plans enable row level security;
alter table public.assignments enable row level security;
alter table public.reports enable row level security;
revoke all on public.members,public.plans,public.assignments,public.reports from anon, authenticated;
grant select on public.members,public.plans,public.assignments,public.reports to authenticated;
grant insert on public.plans,public.assignments,public.reports to authenticated;
grant update(body) on public.plans to authenticated;
create policy roster on public.members for select to authenticated using(id=auth.uid() or coach=auth.uid());
create policy own on public.plans for all to authenticated using(owner=auth.uid() and exists(select from public.members where id=auth.uid() and kind='coach'));
create policy publish on public.assignments for insert to authenticated with check(owner=auth.uid() and exists(select from public.members where id=auth.uid() and kind='coach') and exists(select from public.members where id=athlete and coach=auth.uid() and kind='athlete'));
create policy assigned on public.assignments for select to authenticated using((owner=auth.uid() or athlete=auth.uid()) and exists(select from public.members where id=athlete and coach=owner));
create policy respond on public.reports for insert to authenticated with check(athlete=auth.uid() and exists(select from public.assignments a where a.id=assignment and a.athlete=auth.uid()));
create policy history on public.reports for select to authenticated using(exists(select from public.assignments a where a.id=assignment and a.athlete=reports.athlete));
