-- ════════════════════════════════════════════════════════════════
-- Engineering Match — schéma initial (PostgreSQL / Supabase)
--
-- Deux blocs :
--   A. CATALOGUE (lecture publique) : écoles, spécialités, sessions
--      d'admission par année, provenance de chaque donnée.
--   B. DONNÉES UTILISATEUR (privées, RLS) : décisions, candidatures,
--      paramètres.
--
-- L'application v1 lit le catalogue depuis src/data (versionné dans Git)
-- et synchronise uniquement le bloc B. Le bloc A est prêt pour la
-- migration du catalogue en base (étape 5).
-- ════════════════════════════════════════════════════════════════

-- ─────────── A. CATALOGUE ───────────

create type verification_status as enum ('verified', 'to_confirm', 'missing', 'demo');
create type entry_level as enum ('BUT2', 'BUT3');
create type selection_mode as enum ('dossier', 'dossier_entretien', 'concours', 'inconnu');

create table schools (
  id                 text primary key,              -- slug stable, ex. 'ensicaen'
  is_demo            boolean not null default false,
  name               text not null,
  short_name         text not null,
  parent_institution text,
  country            text not null,
  region             text not null,
  city               text not null,
  color              text not null default '#6366f1',
  domains            text[] not null default '{}',
  last_reviewed      date not null default current_date,
  created_at         timestamptz not null default now()
);

create table specialties (
  id          bigint generated always as identity primary key,
  school_id   text not null references schools(id) on delete cascade,
  name        text not null,
  domains     text[] not null default '{}',
  tracks      text[] not null default '{}',
  unique (school_id, name)
);

-- Une session = une rentrée. On ajoute une ligne chaque année sans toucher aux fiches.
create table admission_sessions (
  id             bigint generated always as identity primary key,
  school_id      text not null references schools(id) on delete cascade,
  academic_year  text not null check (academic_year ~ '^\d{4}-\d{4}$'),
  published      boolean not null default false,  -- calendrier officiel publié ?
  source_url     text,
  checked_at     date,
  unique (school_id, academic_year)
);

create table admission_routes (
  id            bigint generated always as identity primary key,
  session_id    bigint not null references admission_sessions(id) on delete cascade,
  label         text not null,
  from_level    entry_level not null,             -- BUT2 ≠ BUT3 : jamais confondus
  entry_year    smallint check (entry_year in (1, 2)),
  mode          selection_mode not null default 'inconnu',
  apprenticeship boolean,
  but_mp_eligible boolean,                        -- null = non vérifié
  prerequisites text,
  opens_at      date,
  deadline      date,
  fee           text,
  apply_url     text
);

-- Provenance au niveau du champ : toute valeur affichée peut être tracée.
-- entity = 'school' | 'specialty' | 'route' ; field = chemin (ex. 'tuition', 'deadline').
create table field_provenance (
  id             bigint generated always as identity primary key,
  entity         text not null,
  entity_id      text not null,
  field          text not null,
  value          jsonb,
  status         verification_status not null default 'missing',
  source_url     text,
  checked_at     date,
  academic_year  text,
  note           text,
  updated_at     timestamptz not null default now(),
  unique (entity, entity_id, field),
  -- Règle : une donnée « vérifiée » a obligatoirement une source et une date.
  constraint verified_needs_source check (status <> 'verified' or (source_url is not null and checked_at is not null))
);

alter table schools            enable row level security;
alter table specialties        enable row level security;
alter table admission_sessions enable row level security;
alter table admission_routes   enable row level security;
alter table field_provenance   enable row level security;

create policy "catalogue lisible" on schools            for select using (true);
create policy "catalogue lisible" on specialties        for select using (true);
create policy "catalogue lisible" on admission_sessions for select using (true);
create policy "catalogue lisible" on admission_routes   for select using (true);
create policy "catalogue lisible" on field_provenance   for select using (true);
-- (écriture du catalogue : réservée à la clé service_role, aucune policy d'écriture)

-- ─────────── B. DONNÉES UTILISATEUR ───────────

create table user_decisions (
  user_id     uuid not null references auth.users(id) on delete cascade,
  school_id   text not null,              -- pas de FK : une école retirée du catalogue ne doit jamais effacer un like
  decision    text not null check (decision in ('like', 'dislike')),
  decided_at  timestamptz not null default now(),
  primary key (user_id, school_id)
);

create table user_applications (
  user_id       uuid not null references auth.users(id) on delete cascade,
  school_id     text not null,
  status        text not null check (status in ('favori','prioritaire','a_etudier','a_contacter','a_preparer','envoyee','entretien','admis','refuse')),
  opens_at      date,
  deadline      date,
  sent_at       date,
  interview_at  date,
  result        text,
  documents     text,
  notes         text,
  checklist     jsonb not null default '[]',  -- [{id, label, done}]
  history       jsonb not null default '[]',  -- [{status, at}]
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, school_id)
);

create table user_settings (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  profile     jsonb,
  weights     jsonb,
  updated_at  timestamptz not null default now()
);

alter table user_decisions    enable row level security;
alter table user_applications enable row level security;
alter table user_settings     enable row level security;

create policy "propriétaire" on user_decisions    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "propriétaire" on user_applications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "propriétaire" on user_settings     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
