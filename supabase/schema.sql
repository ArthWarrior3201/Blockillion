-- Blockillion: accounts, usernames, cloud saves and the leaderboard.
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- It is safe to run again.

-- Public profile: one row per signed-in player. Readable by everyone (leaderboard).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  username_changed_at timestamptz,
  head_seed bigint not null default 0,
  level int not null default 1,
  stars int not null default 0,
  deepest_dig int not null default 1,
  endless_best int not null default 0,
  total_score bigint not null default 0,
  answers int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[A-Za-z0-9_]{3,16}$')
);

-- Usernames are unique, ignoring case. Only CURRENT names are stored, so a name
-- becomes free again as soon as its owner changes to something else.
create unique index if not exists profiles_username_ci on public.profiles (lower(username));
create index if not exists profiles_level_idx on public.profiles (level desc);
create index if not exists profiles_dig_idx on public.profiles (deepest_dig desc);
create index if not exists profiles_endless_idx on public.profiles (endless_best desc);
create index if not exists profiles_stars_idx on public.profiles (stars desc);

-- Private cloud save: only the owner can read or write it.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Server-side rules: the username can change once every 50 days (the first claim is free),
-- it can't be removed once claimed, and nobody can move a row to another account.
create or replace function public.profiles_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.username_changed_at := case when new.username is null then null else now() end;
    new.created_at := now();
  else
    new.id := old.id;
    new.created_at := old.created_at;
    if new.username is distinct from old.username then
      if new.username is null then
        raise exception 'USERNAME_REQUIRED';
      end if;
      if old.username is not null and lower(new.username) <> lower(old.username)
         and old.username_changed_at > now() - interval '50 days' then
        raise exception 'USERNAME_LOCKED:%', to_char(old.username_changed_at + interval '50 days', 'YYYY-MM-DD');
      end if;
      -- Changing only the capital letters of your own name is free.
      if old.username is null or lower(new.username) <> lower(old.username) then
        new.username_changed_at := now();
      else
        new.username_changed_at := old.username_changed_at;
      end if;
    else
      new.username_changed_at := old.username_changed_at;
    end if;
  end if;
  -- Keep leaderboard numbers in a sane range.
  new.level := least(greatest(new.level, 1), 100000);
  new.stars := least(greatest(new.stars, 0), 1000000);
  new.deepest_dig := least(greatest(new.deepest_dig, 1), 1000000);
  new.endless_best := least(greatest(new.endless_best, 0), 10000000);
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

create or replace function public.saves_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves
  for each row execute function public.saves_touch();

-- Is a username free? (Also true when it is the caller's own current name.)
create or replace function public.username_available(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.profiles
    where lower(username) = lower(name)
      and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  );
$$;

-- Row level security.
alter table public.profiles enable row level security;
alter table public.saves enable row level security;

drop policy if exists "profiles readable by everyone" on public.profiles;
create policy "profiles readable by everyone" on public.profiles for select using (true);
drop policy if exists "players insert own profile" on public.profiles;
create policy "players insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "players update own profile" on public.profiles;
create policy "players update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "players read own save" on public.saves;
create policy "players read own save" on public.saves for select to authenticated using (auth.uid() = user_id);
drop policy if exists "players insert own save" on public.saves;
create policy "players insert own save" on public.saves for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "players update own save" on public.saves;
create policy "players update own save" on public.saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update on public.saves to authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

-- Make the new tables visible to the API right away.
notify pgrst, 'reload schema';
