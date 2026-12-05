-- NEXUS initial private-data schema. Apply with Supabase CLI after reviewing.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income', 'expense')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, kind, name)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  amount numeric(14,2) not null check (amount > 0),
  currency char(3) not null default 'PLN',
  category_id uuid references public.categories(id) on delete set null,
  description text not null default '',
  occurred_on date not null,
  source_shift_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (source_shift_id)
);
create index if not exists transactions_user_date_idx on public.transactions(user_id, occurred_on desc);

create table if not exists public.work_shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  worked_on date not null,
  started_at time not null,
  ended_at time not null,
  earnings numeric(14,2) not null check (earnings >= 0),
  expenses numeric(14,2) not null default 0 check (expenses >= 0),
  orders integer not null default 0 check (orders >= 0),
  note text not null default '',
  transaction_id uuid unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists work_shifts_user_date_idx on public.work_shifts(user_id, worked_on desc);
alter table public.transactions drop constraint if exists transactions_source_shift_id_fkey;
alter table public.transactions add constraint transactions_source_shift_id_fkey foreign key (source_shift_id) references public.work_shifts(id) on delete cascade;
alter table public.work_shifts drop constraint if exists work_shifts_transaction_id_fkey;
alter table public.work_shifts add constraint work_shifts_transaction_id_fkey foreign key (transaction_id) references public.transactions(id) on delete set null;

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null,
  limit_amount numeric(14,2) not null check (limit_amount >= 0),
  currency char(3) not null default 'PLN',
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, month)
);

create table if not exists public.financial_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  currency char(3) not null default 'PLN',
  target_on date,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.scraper_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  label text not null default '',
  last_checked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);
create table if not exists public.scraper_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid not null references public.scraper_sources(id) on delete cascade,
  title text not null default '',
  excerpt text not null default '',
  content_hash text not null default '',
  checked_at timestamptz not null default timezone('utc', now())
);
create index if not exists scraper_results_source_date_idx on public.scraper_results(source_id, checked_at desc);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create table if not exists public.saved_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  title text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'ru', 'pl', 'uk')),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  currency char(3) not null default 'PLN',
  dashboard_widgets text[] not null default array['balance','spending','work','activity'],
  updated_at timestamptz not null default timezone('utc', now())
);

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','categories','transactions','work_shifts','budgets','financial_goals','scraper_sources','scraper_results','notes','saved_links','user_settings'] loop
    execute format('alter table public.%I enable row level security', table_name);
    if table_name = 'profiles' or table_name = 'user_settings' then
      execute format('create policy %I on public.%I for all using (id = auth.uid()) with check (id = auth.uid())', table_name || '_owner_policy', table_name);
    else
      execute format('create policy %I on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', table_name || '_owner_policy', table_name);
    end if;
  end loop;
end $$;

drop trigger if exists transactions_updated_at on public.transactions;
create trigger transactions_updated_at before update on public.transactions for each row execute function public.set_updated_at();
drop trigger if exists work_shifts_updated_at on public.work_shifts;
create trigger work_shifts_updated_at before update on public.work_shifts for each row execute function public.set_updated_at();
