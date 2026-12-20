-- =====================================================================
--  Poisson volant : base de données Supabase
--  À coller en entier dans Supabase > SQL Editor > New query, puis "Run".
--  Le script peut être relancé sans risque (il ne supprime aucune donnée).
-- =====================================================================

-- ---------- Joueurs : pseudo visible des autres ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  pseudo     text not null check (pseudo = btrim(pseudo) and pseudo ~ '^[[:alnum:] _.-]{3,16}$'),
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_pseudo_lower on public.profiles (lower(pseudo));

-- ---------- Progression : étoiles de jour / de nuit, record ----------
create table if not exists public.progress (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  stars_day   jsonb not null default '{}'::jsonb,
  stars_night jsonb not null default '{}'::jsonb,
  best        integer not null default 0,
  updated_at  timestamptz not null default now()
);

-- ---------- Visites (une ligne par ouverture du jeu) ----------
create table if not exists public.sessions (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  platform   text,
  standalone boolean,
  screen     text,
  version    text
);
create index if not exists sessions_user on public.sessions (user_id);
create index if not exists sessions_started on public.sessions (started_at);

-- ---------- Parties (une ligne par partie jouée) ----------
create table if not exists public.runs (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  session_id  uuid,
  started_at  timestamptz not null,
  ended_at    timestamptz not null,
  duration_s  real check (duration_s between 0 and 36000),
  chapter     smallint check (chapter between 1 and 5),   -- position dans le menu
  decor       smallint check (decor between 1 and 5),     -- 1 Caraïbes, 2 Californie, 3 Bretagne, 4 Hawaï, 5 Banquise
  night       boolean not null default false,
  level       smallint check (level between 1 and 999),
  score       integer check (score between 0 and 1000000),
  pearls      integer,
  obstacles   integer,
  best_combo  smallint,
  lives_lost  smallint,
  hearts      smallint,
  stars       smallint,
  result      text check (result in ('over', 'win', 'quit')),
  cause       text,
  hits        jsonb,   -- vies perdues par type d'obstacle : {"shark":2,"gull":1}
  level_times jsonb,   -- secondes écoulées à l'arrivée de chaque niveau : [31.2, 58.9, ...]
  version     text
);
create index if not exists runs_user on public.runs (user_id);
create index if not exists runs_ended on public.runs (ended_at);
create index if not exists runs_board on public.runs (decor, night, score desc);

-- ---------- Administrateurs (accès aux statistiques) ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------- Sécurité : chacun ne touche qu'à ses propres données ----------
-- Le jeu continue après le niveau 20 : on accepte les niveaux jusqu'à 999
alter table public.runs drop constraint if exists runs_level_check;
alter table public.runs add constraint runs_level_check check (level between 1 and 999);
-- 5e chapitre (Banquise)
alter table public.runs drop constraint if exists runs_chapter_check;
alter table public.runs add constraint runs_chapter_check check (chapter between 1 and 5);
alter table public.runs drop constraint if exists runs_decor_check;
alter table public.runs add constraint runs_decor_check check (decor between 1 and 5);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.sessions enable row level security;
alter table public.runs     enable row level security;
alter table public.admins   enable row level security;   -- aucune règle : invisible depuis le jeu

drop policy if exists "pseudos visibles" on public.profiles;
create policy "pseudos visibles" on public.profiles for select to authenticated using (true);
drop policy if exists "mon profil (création)" on public.profiles;
create policy "mon profil (création)" on public.profiles for insert to authenticated
  with check (id = auth.uid() and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);  -- pas de pseudo pour les invités
drop policy if exists "mon profil (modification)" on public.profiles;
create policy "mon profil (modification)" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "ma progression" on public.progress;
create policy "ma progression" on public.progress for select to authenticated using (user_id = auth.uid());

drop policy if exists "mes visites (lecture)" on public.sessions;
create policy "mes visites (lecture)" on public.sessions for select to authenticated using (user_id = auth.uid());
drop policy if exists "mes visites (ajout)" on public.sessions;
create policy "mes visites (ajout)" on public.sessions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "mes visites (mise à jour)" on public.sessions;
create policy "mes visites (mise à jour)" on public.sessions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "mes parties (lecture)" on public.runs;
create policy "mes parties (lecture)" on public.runs for select to authenticated using (user_id = auth.uid());
drop policy if exists "mes parties (ajout)" on public.runs;
create policy "mes parties (ajout)" on public.runs for insert to authenticated with check (user_id = auth.uid());

-- ---------- Enregistrer la progression : on garde toujours le meilleur ----------
create or replace function public.save_progress(p_day jsonb, p_night jsonb, p_best integer)
returns public.progress
language plpgsql security definer set search_path = public as $$
declare
  cur public.progress;
  merged_day jsonb;
  merged_night jsonb;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into cur from public.progress where user_id = auth.uid();
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into merged_day from (
    select k, max(least(greatest(v::int, 0), 3)) as v
    from (select key k, value v from jsonb_each_text(coalesce(cur.stars_day, '{}'::jsonb))
          union all select key, value from jsonb_each_text(coalesce(p_day, '{}'::jsonb))) s
    where k in ('1', '2', '3', '4', '5') group by k) t;
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into merged_night from (
    select k, max(least(greatest(v::int, 0), 3)) as v
    from (select key k, value v from jsonb_each_text(coalesce(cur.stars_night, '{}'::jsonb))
          union all select key, value from jsonb_each_text(coalesce(p_night, '{}'::jsonb))) s
    where k in ('1', '2', '3', '4', '5') group by k) t;
  insert into public.progress as p (user_id, stars_day, stars_night, best, updated_at)
  values (auth.uid(), merged_day, merged_night, greatest(coalesce(p_best, 0), coalesce(cur.best, 0)), now())
  on conflict (user_id) do update set stars_day = excluded.stars_day, stars_night = excluded.stars_night,
    best = excluded.best, updated_at = now()
  returning * into cur;
  return cur;
end $$;

-- ---------- Signaler que le joueur est toujours là (durée des visites) ----------
create or replace function public.touch_session(p_id uuid)
returns void language sql security invoker set search_path = public as $$
  update public.sessions set last_seen = now() where id = p_id and user_id = auth.uid();
$$;

-- ---------- Classement : meilleur score de chaque joueur, par décor et jour / nuit ----------
create or replace function public.get_leaderboard(p_decor integer, p_night boolean, p_limit integer default 20)
returns table (rank bigint, pseudo text, score integer, level smallint, is_me boolean)
language sql stable security definer set search_path = public as $$
  with best as (
    select distinct on (r.user_id) r.user_id, r.score, r.level, r.ended_at
    from public.runs r join public.profiles p0 on p0.id = r.user_id  -- seuls les joueurs avec pseudo sont classés
    where r.decor = p_decor and r.night = p_night and r.score > 0
    order by r.user_id, r.score desc, r.ended_at asc
  ), ranked as (
    select b.*, row_number() over (order by b.score desc, b.ended_at asc) as rk from best b
  )
  select x.rk, p.pseudo, x.score, x.level, x.user_id = auth.uid()
  from ranked x join public.profiles p on p.id = x.user_id
  where x.rk <= least(greatest(p_limit, 1), 500) or x.user_id = auth.uid()
  order by x.rk;
$$;

-- ---------- Statistiques (réservées aux administrateurs) ----------
create or replace function public.admin_stats(p_days integer default 30)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  tz constant text := 'Europe/Paris';
  since timestamptz := now() - make_interval(days => greatest(p_days, 1));
  out jsonb;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'réservé aux administrateurs';
  end if;

  with
  -- tous les joueurs : inscrits (avec pseudo) et invités (« Jouer sans compte »)
  u as (select au.id, p.pseudo, coalesce(p.created_at, au.created_at) as created_at,
               coalesce(au.is_anonymous, false) as guest
        from auth.users au left join public.profiles p on p.id = au.id
        where p.id is not null
           or exists (select 1 from public.sessions x where x.user_id = au.id)
           or exists (select 1 from public.runs y where y.user_id = au.id)),
  r as (select * from public.runs),
  rp as (select * from public.runs where started_at >= since),  -- parties de la période
  s as (select *, extract(epoch from (last_seen - started_at)) as secs from public.sessions),
  sp as (select * from s where started_at >= since),
  days as (  -- jours de jeu de chaque joueur (visites + parties)
    select user_id, (started_at at time zone tz)::date as d from s
    union select user_id, (started_at at time zone tz)::date from r
  ),
  firstday as (select user_id, min(d) as d0, count(distinct d) as nd from days group by user_id)
  select jsonb_build_object(
    'generated_at', now(),
    'days', p_days,
    'totals', jsonb_build_object(
      'players',        (select count(*) from u),
      'registered',     (select count(*) from u where not guest),
      'guests',         (select count(*) from u where guest),
      'new_guests',     (select count(*) from u where guest and created_at >= since),
      'new_players',    (select count(*) from u where created_at >= since),
      'active_players', (select count(distinct user_id) from days where d >= (since at time zone tz)::date),
      'runs',           (select count(*) from r),
      'runs_period',    (select count(*) from r where started_at >= since),
      'play_hours',     (select round(coalesce(sum(duration_s), 0)::numeric / 3600, 1) from rp),
      'play_hours_total', (select round(coalesce(sum(duration_s), 0)::numeric / 3600, 1) from r),
      'avg_run_s',      (select round(avg(duration_s)::numeric, 1) from rp),
      'median_run_s',   (select round((percentile_cont(.5) within group (order by duration_s))::numeric, 1) from rp),
      'avg_session_min',(select round((avg(secs) / 60)::numeric, 1) from sp where secs >= 0),
      'sessions_period',(select count(*) from sp),
      'avg_days_played',(select round(avg(nd)::numeric, 2) from firstday),
      'runs_per_player',(select round(count(*)::numeric / nullif((select count(distinct user_id) from rp), 0), 1) from rp)
    ),
    'retention', jsonb_build_object(
      'came_back',  (select round(100.0 * count(*) filter (where nd >= 2) / nullif(count(*), 0), 1) from firstday),
      'd1', (select round(100.0 * count(*) filter (where exists (select 1 from days x where x.user_id = f.user_id and x.d = f.d0 + 1))
                   / nullif(count(*), 0), 1) from firstday f where f.d0 <= (now() at time zone tz)::date - 1),
      'd7', (select round(100.0 * count(*) filter (where exists (select 1 from days x where x.user_id = f.user_id and x.d = f.d0 + 7))
                   / nullif(count(*), 0), 1) from firstday f where f.d0 <= (now() at time zone tz)::date - 7),
      'within7', (select round(100.0 * count(*) filter (where exists (select 1 from days x where x.user_id = f.user_id and x.d between f.d0 + 1 and f.d0 + 7))
                   / nullif(count(*), 0), 1) from firstday f where f.d0 <= (now() at time zone tz)::date - 7)
    ),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('d', g.d::date, 'players', coalesce(a.players, 0), 'new', coalesce(n.new, 0),
                     'runs', coalesce(b.runs, 0), 'minutes', coalesce(b.minutes, 0)) order by g.d), '[]'::jsonb)
              from generate_series((since at time zone tz)::date, (now() at time zone tz)::date, interval '1 day') as g(d)
              left join (select d, count(distinct user_id) players from days group by d) a on a.d = g.d::date
              left join (select (created_at at time zone tz)::date d, count(*) new from u group by 1) n on n.d = g.d::date
              left join (select (started_at at time zone tz)::date d, count(*) runs, round(sum(duration_s)::numeric / 60) minutes from rp group by 1) b on b.d = g.d::date),
    'hours', (select coalesce(jsonb_agg(jsonb_build_object('h', h, 'runs', coalesce(c, 0)) order by h), '[]'::jsonb)
              from generate_series(0, 23) h
              left join (select extract(hour from started_at at time zone tz)::int hh, count(*) c from rp group by 1) x on x.hh = h),
    'weekdays', (select coalesce(jsonb_agg(jsonb_build_object('w', w, 'runs', coalesce(c, 0)) order by w), '[]'::jsonb)
              from generate_series(1, 7) w
              left join (select extract(isodow from started_at at time zone tz)::int ww, count(*) c from rp group by 1) x on x.ww = w),
    'chapters', (select coalesce(jsonb_agg(jsonb_build_object('decor', decor, 'night', night, 'runs', runs, 'players', players,
                     'avg_level', avg_level, 'max_level', max_level, 'avg_s', avg_s, 'best', best,
                     'pct10', pct10, 'pct15', pct15, 'pct20', pct20, 'reach10_s', reach10_s) order by night, decor), '[]'::jsonb)
              from (select decor, night, count(*) runs, count(distinct user_id) players,
                      round(avg(level)::numeric, 1) avg_level, max(level) max_level, round(avg(duration_s)::numeric) avg_s, max(score) best,
                      round(100.0 * count(*) filter (where level >= 10) / count(*), 1) pct10,
                      round(100.0 * count(*) filter (where level >= 15) / count(*), 1) pct15,
                      round(100.0 * count(*) filter (where level >= 20) / count(*), 1) pct20,
                      round(avg((level_times ->> 8)::numeric)) reach10_s
                    from rp group by decor, night) t),
    'deaths', (select coalesce(jsonb_agg(jsonb_build_object('decor', decor, 'night', night, 'cause', cause, 'n', n) order by n desc), '[]'::jsonb)
              from (select decor, night, cause, count(*) n from rp where result = 'over' and cause is not null group by 1, 2, 3) t),
    'hits', (select coalesce(jsonb_agg(jsonb_build_object('decor', decor, 'night', night, 'obstacle', k, 'n', n) order by n desc), '[]'::jsonb)
              from (select r.decor, r.night, h.key k, sum(h.value::int) n from rp r, jsonb_each_text(coalesce(r.hits, '{}'::jsonb)) h group by 1, 2, 3) t),
    'death_levels', (select coalesce(jsonb_agg(jsonb_build_object('decor', decor, 'night', night, 'level', level, 'n', n) order by decor, night, level), '[]'::jsonb)
              from (select decor, night, level, count(*) n from rp where result = 'over' group by 1, 2, 3) t),
    'results', (select coalesce(jsonb_object_agg(result, n), '{}'::jsonb) from (select result, count(*) n from rp group by 1) t),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('platform', platform, 'standalone', standalone, 'n', n) order by n desc), '[]'::jsonb)
              from (select coalesce(platform, '?') platform, coalesce(standalone, false) standalone, count(distinct user_id) n from sp group by 1, 2) t),
    'players_list', (select coalesce(jsonb_agg(x order by x.last_seen desc nulls last), '[]'::jsonb) from (
              select coalesce(u.pseudo, case when u.guest then 'Invité ' else '(sans pseudo) ' end || upper(left(u.id::text, 4))) pseudo,
                u.guest, u.created_at,
                (select max(greatest(s.last_seen, s.started_at)) from s where s.user_id = u.id) last_seen,
                (select count(*) from r where r.user_id = u.id) runs,
                (select round(coalesce(sum(duration_s), 0)::numeric / 60) from r where r.user_id = u.id) minutes,
                (select nd from firstday f where f.user_id = u.id) days_played,
                (select max(score) from r where r.user_id = u.id) best,
                (select stars_day from public.progress pr where pr.user_id = u.id) stars_day,
                (select stars_night from public.progress pr where pr.user_id = u.id) stars_night
              from u) x)
  ) into out;
  return out;
end $$;

-- ---------- Droits d'exécution ----------
revoke all on function public.save_progress(jsonb, jsonb, integer) from public, anon;
revoke all on function public.touch_session(uuid) from public, anon;
revoke all on function public.get_leaderboard(integer, boolean, integer) from public, anon;
revoke all on function public.admin_stats(integer) from public, anon;
-- Accès des joueurs connectés aux tables (les règles RLS ci-dessus limitent chacun à ses propres lignes)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.progress, public.sessions, public.runs to authenticated;
grant execute on function public.save_progress(jsonb, jsonb, integer) to authenticated;
grant execute on function public.touch_session(uuid) to authenticated;
grant execute on function public.get_leaderboard(integer, boolean, integer) to authenticated;
grant execute on function public.admin_stats(integer) to authenticated;
