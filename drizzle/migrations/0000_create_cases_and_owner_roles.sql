create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Owner allowlist: emails that become admin when they sign in. No app access at all.
create table public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.grant_admin_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.email is not null and exists (
      select 1 from public.admin_emails where lower(email) = lower(new.email)
    ) then
      insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict do nothing;
    end if;
  exception when others then
    raise warning 'grant_admin_on_signup failed: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke execute on function public.grant_admin_on_signup() from public, anon, authenticated;

create trigger on_auth_user_created_grant_admin
  after insert on auth.users
  for each row execute function public.grant_admin_on_signup();

create table public.cases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  company text not null,
  industry text not null,
  difficulty text not null default 'Intermediate',
  summary text not null default '',
  background text not null default '',
  problem text not null default '',
  key_numbers jsonb not null default '[]'::jsonb,
  competitors jsonb not null default '[]'::jsonb,
  source_links jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cases_published_created_idx on public.cases (is_published, created_at desc);

grant select on public.cases to anon;
grant select, insert, update, delete on public.cases to authenticated;
grant all on public.cases to service_role;
alter table public.cases enable row level security;

create policy "Anyone can read published cases" on public.cases
  for select to anon, authenticated using (is_published = true);
create policy "Admins can read all cases" on public.cases
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can add cases" on public.cases
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can edit cases" on public.cases
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete cases" on public.cases
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger cases_set_updated_at before update on public.cases
  for each row execute function public.set_updated_at();

insert into public.cases (slug, title, company, industry, difficulty, summary, background, problem, key_numbers, competitors, source_links)
values (
  'brewline-cafes',
  'Should Brewline open physical cafés?',
  'Brewline (example company)',
  'Food & Beverage',
  'Intermediate',
  'An online coffee subscription brand is slowing down. Should it spend its cash on opening cafés?',
  E'Brewline is a made-up company used as a practice example. It sells freshly roasted specialty coffee through a monthly online subscription in India. It started in Bengaluru in 2020 and now ships to six large cities.\n\nCustomers pick a plan, and Brewline delivers 500 g of coffee every month. The brand is known for good taste and friendly packaging. Almost all new customers come from paid ads on Instagram and Google.\n\nGrowth was fast for three years, but over the last 12 months new sign-ups have slowed and ads have become more expensive. The founders have about ₹6 crore in the bank after their last funding round.',
  E'The founders are considering opening 5 Brewline cafés in Bengaluru and Mumbai over the next 12 months. They believe cafés will bring in new customers more cheaply than ads and make the brand stronger.\n\nThe board is not sure. Cafés need a lot of money up front and the team has never run a physical store.\n\nYour task: should Brewline open the 5 cafés, do something else, or do nothing? Give a clear recommendation and the main reasons.',
  '[
    {"label": "Active subscribers", "value": "40,000"},
    {"label": "Subscription price", "value": "₹900 per month"},
    {"label": "Gross margin on a subscription", "value": "55%"},
    {"label": "Monthly churn (subscribers who cancel)", "value": "6%"},
    {"label": "Cost to win one new subscriber through ads", "value": "₹2,400 (was ₹1,500 a year ago)"},
    {"label": "New subscribers per month", "value": "2,600 (was 3,800 a year ago)"},
    {"label": "Cash in the bank", "value": "₹6 crore"},
    {"label": "Cost to set up one café", "value": "₹80 lakh"},
    {"label": "Expected café revenue", "value": "₹9 lakh per month per café"},
    {"label": "Expected café operating margin", "value": "12% after rent and staff"},
    {"label": "Café visitors expected to become subscribers", "value": "150 per café per month"},
    {"label": "Specialty coffee market in India", "value": "about ₹2,500 crore, growing roughly 20% a year"}
  ]'::jsonb,
  '[
    {"name": "Blue Tokai", "note": "Largest specialty coffee brand, sells online and runs 100+ cafés. Strong brand in big cities."},
    {"name": "Third Wave Coffee", "note": "Café-first chain with heavy funding. Focused on the in-store experience, small online business."},
    {"name": "Sleepy Owl", "note": "Online-first brand selling cold brew and ready-to-drink coffee at lower prices through supermarkets."},
    {"name": "Starbucks", "note": "Global chain with premium locations. Not focused on home brewing or subscriptions."}
  ]'::jsonb,
  '[]'::jsonb
);