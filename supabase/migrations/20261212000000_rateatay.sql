-- =====================================================================
--  RateAtay : schéma complet de la base Supabase
--
--  Comment l'utiliser : Supabase > SQL Editor > New query, colle TOUT ce
--  fichier puis appuie sur "Run". Tu peux le relancer sans risque : il ne
--  supprime aucune donnée.
--
--  Contenu :
--    1. Tables (profiles, sessions, kas) + index
--    2. Triggers (numéro du kas, moyennes de la session, dates)
--    3. Droits par colonne (ce qu'on a le droit de modifier)
--    4. Row Level Security sur toutes les tables
--    5. Bucket "photos" privé + ses règles d'accès
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

-- Un profil par personne inscrite.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null,
  avatar_path text,
  created_at  timestamptz not null default now(),
  constraint profiles_username_format
    check (username ~ '^[A-Za-z0-9_.]{2,20}$'),
  -- la photo de profil doit être rangée dans le dossier de la personne
  constraint profiles_avatar_in_own_folder
    check (avatar_path is null or split_part(avatar_path, '/', 1) = id::text)
);

-- Pseudo unique, sans tenir compte des majuscules ("Wassim" = "wassim").
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));


-- Une session = une théière = toujours 3 kas maximum.
create table if not exists public.sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid(),
  tea_type       text not null,
  tea_other      text,
  made_by        text,
  made_by_gender text not null default 'm',
  caption        text,
  -- champs calculés automatiquement par les triggers (pas modifiables à la main)
  kas_count      smallint not null default 0,
  avg_rating     numeric(3, 2),
  avg_details    numeric(3, 2),
  last_kas_at    timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint sessions_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade,
  constraint sessions_tea_type_check
    check (tea_type in ('mqerqeb', 'cha3ra', 'autre')),
  constraint sessions_tea_other_check
    check (tea_other is null or char_length(tea_other) between 1 and 40),
  constraint sessions_tea_other_required
    check (tea_type <> 'autre' or tea_other is not null),
  constraint sessions_made_by_check
    check (made_by is null or char_length(made_by) between 1 and 60),
  constraint sessions_made_by_gender_check
    check (made_by_gender in ('m', 'f')),
  constraint sessions_caption_check
    check (caption is null or char_length(caption) <= 280),
  constraint sessions_kas_count_check
    check (kas_count between 0 and 3)
);

create index if not exists sessions_feed_idx
  on public.sessions (last_kas_at desc);
create index if not exists sessions_user_idx
  on public.sessions (user_id, created_at desc);
create index if not exists sessions_ranking_idx
  on public.sessions (created_at desc) where kas_count = 3;


-- Un kas = un verre : photo du verre + selfie + notes.
create table if not exists public.kas (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null,
  user_id     uuid not null default auth.uid(),
  num         smallint not null default 1,
  back_path   text not null,
  front_path  text not null,
  rating      smallint not null,
  rghwa       smallint,
  sokkar      smallint,
  m9as7       smallint,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint kas_session_id_fkey
    foreign key (session_id) references public.sessions (id) on delete cascade,
  constraint kas_session_num_key unique (session_id, num),
  constraint kas_num_check     check (num between 1 and 3),
  constraint kas_rating_check  check (rating between 1 and 5),
  constraint kas_rghwa_check   check (rghwa  is null or rghwa  between 1 and 5),
  constraint kas_sokkar_check  check (sokkar is null or sokkar between 1 and 5),
  constraint kas_m9as7_check   check (m9as7  is null or m9as7  between 1 and 5),
  -- les photos doivent être rangées dans le dossier de la personne
  constraint kas_photos_in_own_folder check (
    split_part(back_path, '/', 1) = user_id::text
    and split_part(front_path, '/', 1) = user_id::text
  )
);

create index if not exists kas_user_idx on public.kas (user_id);


-- ---------------------------------------------------------------------
-- 2. TRIGGERS
-- ---------------------------------------------------------------------

-- Met à jour "updated_at" à chaque modification.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists sessions_touch_updated_at on public.sessions;
create trigger sessions_touch_updated_at
  before update on public.sessions
  for each row execute function public.touch_updated_at();

drop trigger if exists kas_touch_updated_at on public.kas;
create trigger kas_touch_updated_at
  before update on public.kas
  for each row execute function public.touch_updated_at();


-- Avant d'ajouter un kas : on le rattache au propriétaire de la session,
-- on lui donne son numéro (1, 2 ou 3) et on refuse un 4e kas.
create or replace function public.kas_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_num   smallint;
begin
  -- verrouille la session pour éviter deux kas avec le même numéro
  select s.user_id into v_owner
  from public.sessions s
  where s.id = new.session_id
  for update;

  if v_owner is null then
    raise exception 'Session introuvable' using errcode = 'P0002';
  end if;

  -- premier numéro libre entre 1 et 3
  select min(n)::smallint into v_num
  from generate_series(1, 3) as n
  where not exists (
    select 1 from public.kas k
    where k.session_id = new.session_id and k.num = n
  );

  if v_num is null then
    raise exception 'Cette session a déjà ses 3 kas' using errcode = 'P0001';
  end if;

  new.user_id    := v_owner;  -- la RLS vérifie ensuite que c'est bien toi
  new.num        := v_num;
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists kas_before_insert on public.kas;
create trigger kas_before_insert
  before insert on public.kas
  for each row execute function public.kas_before_insert();


-- Recalcule le nombre de kas, la note moyenne de la session (pour le
-- classement) et la moyenne Rghwa/Sokkar/M9as7 (pour départager).
create or replace function public.refresh_session_stats(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sessions s
  set kas_count   = stats.cnt,
      avg_rating  = stats.avg_rating,
      avg_details = stats.avg_details,
      last_kas_at = coalesce(stats.last_at, s.created_at)
  from (
    select
      count(*)::smallint                                as cnt,
      round(avg(k.rating), 2)                           as avg_rating,
      (
        select round(avg(v), 2)
        from public.kas k2,
             unnest(array[k2.rghwa, k2.sokkar, k2.m9as7]) as v
        where k2.session_id = p_session_id
      )                                                 as avg_details,
      max(k.created_at)                                 as last_at
    from public.kas k
    where k.session_id = p_session_id
  ) as stats
  where s.id = p_session_id;
end;
$$;

create or replace function public.kas_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_session_stats(old.session_id);
    return old;
  end if;
  perform public.refresh_session_stats(new.session_id);
  return new;
end;
$$;

drop trigger if exists kas_after_change on public.kas;
create trigger kas_after_change
  after insert or update or delete on public.kas
  for each row execute function public.kas_after_change();

-- Ces fonctions internes ne doivent pas être appelables depuis l'API.
revoke execute on function public.refresh_session_stats(uuid) from public, anon, authenticated;
revoke execute on function public.kas_before_insert()          from public, anon, authenticated;
revoke execute on function public.kas_after_change()           from public, anon, authenticated;
revoke execute on function public.touch_updated_at()           from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. DROITS PAR COLONNE
--    Les visiteurs non connectés (anon) n'ont accès à rien.
--    Les connectés ne peuvent écrire que certaines colonnes : impossible
--    par exemple de changer les photos d'un kas ou sa moyenne à la main.
-- ---------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on table public.profiles, public.sessions, public.kas from anon;
revoke all on table public.profiles, public.sessions, public.kas from authenticated;

grant select on table public.profiles, public.sessions, public.kas to authenticated;

grant insert (id, username, avatar_path) on table public.profiles to authenticated;
grant update (username, avatar_path)     on table public.profiles to authenticated;

grant insert (id, tea_type, tea_other, made_by, made_by_gender, caption)
  on table public.sessions to authenticated;
grant update (tea_type, tea_other, made_by, made_by_gender, caption)
  on table public.sessions to authenticated;
grant delete on table public.sessions to authenticated;

grant insert (id, session_id, back_path, front_path, rating, rghwa, sokkar, m9as7)
  on table public.kas to authenticated;
grant update (rating, rghwa, sokkar, m9as7)
  on table public.kas to authenticated;
grant delete on table public.kas to authenticated;


-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
--    Lecture : tous les utilisateurs connectés.
--    Écriture : seulement ses propres lignes.
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.kas      enable row level security;

-- profiles
drop policy if exists "profiles: lecture par les connectés" on public.profiles;
create policy "profiles: lecture par les connectés"
  on public.profiles for select to authenticated
  using (true);

drop policy if exists "profiles: création de son profil" on public.profiles;
create policy "profiles: création de son profil"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "profiles: modification de son profil" on public.profiles;
create policy "profiles: modification de son profil"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- sessions
drop policy if exists "sessions: lecture par les connectés" on public.sessions;
create policy "sessions: lecture par les connectés"
  on public.sessions for select to authenticated
  using (true);

drop policy if exists "sessions: création de ses sessions" on public.sessions;
create policy "sessions: création de ses sessions"
  on public.sessions for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "sessions: modification de ses sessions" on public.sessions;
create policy "sessions: modification de ses sessions"
  on public.sessions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "sessions: suppression de ses sessions" on public.sessions;
create policy "sessions: suppression de ses sessions"
  on public.sessions for delete to authenticated
  using (user_id = (select auth.uid()));

-- kas
drop policy if exists "kas: lecture par les connectés" on public.kas;
create policy "kas: lecture par les connectés"
  on public.kas for select to authenticated
  using (true);

drop policy if exists "kas: ajout dans ses sessions" on public.kas;
create policy "kas: ajout dans ses sessions"
  on public.kas for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "kas: modification de ses kas" on public.kas;
create policy "kas: modification de ses kas"
  on public.kas for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "kas: suppression de ses kas" on public.kas;
create policy "kas: suppression de ses kas"
  on public.kas for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 5. STOCKAGE DES PHOTOS
--    Bucket PRIVÉ : les photos ne sont lisibles qu'avec une URL signée,
--    que seuls les utilisateurs connectés peuvent obtenir.
--    Chaque personne n'écrit que dans son dossier : <son id>/...
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "rateatay photos: lecture par les connectés" on storage.objects;
create policy "rateatay photos: lecture par les connectés"
  on storage.objects for select to authenticated
  using (bucket_id = 'photos');

drop policy if exists "rateatay photos: envoi dans son dossier" on storage.objects;
create policy "rateatay photos: envoi dans son dossier"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "rateatay photos: modification dans son dossier" on storage.objects;
create policy "rateatay photos: modification dans son dossier"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "rateatay photos: suppression dans son dossier" on storage.objects;
create policy "rateatay photos: suppression dans son dossier"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Fini ! Bssa7tek.
