-- RUHUB Flow: PostgreSQL schema compatible with the self-hosted SQLite schema.
-- Use a DEDICATED Supabase project. All application data is accessed by a server-side Edge Function.
-- Direct Data API access by anon/authenticated is explicitly denied.
create table if not exists public.presence (
 id text primary key, project text not null, name text not null, updated double precision not null
);
create table if not exists public.projects (
 id text primary key, owner text not null, editor text not null, viewer text not null,
 document text not null, revision integer not null default 0, updated text not null
);
create table if not exists public.revisions (
 id text primary key, project text not null, document text not null,
 revision integer not null, author text not null, created text not null
);
create table if not exists public.flow_users (
 id text primary key, google_sub text unique not null,
 email text not null, name text not null, created text not null
);
create table if not exists public.local_credentials (
 user_id text primary key references public.flow_users(id),
 username text unique not null, password_hash text not null, recovery_hash text not null,
 version integer not null default 0
);
create table if not exists public.account_sessions (
 token_hash text primary key, user_id text not null references public.flow_users(id),
 expires double precision not null, credential_version integer not null default 0
);
create table if not exists public.oauth_exchanges (
 code_hash text primary key, user_id text not null references public.flow_users(id),
 challenge text not null, expires double precision not null
);
create table if not exists public.oauth_pending (
 state_hash text primary key, nonce text not null, verifier text not null,
 return_url text not null, challenge text not null, expires double precision not null
);
create table if not exists public.project_accounts (
 project text not null references public.projects(id),
 user_id text not null references public.flow_users(id),
 access_key text not null, created text not null,
 primary key(project, user_id)
);
create table if not exists public.account_owned_projects (
 project text primary key references public.projects(id),
 user_id text not null references public.flow_users(id)
);
create table if not exists public.auth_throttle (
 key text primary key, hits integer not null, expires double precision not null
);
create table if not exists public.flow_library (
 id text primary key, document text,
 version integer not null default 1, updated text not null, updated_by text not null
);
create index if not exists presence_project_updated on public.presence(project,updated);
create index if not exists revisions_project_revision on public.revisions(project,revision);
create index if not exists project_accounts_user on public.project_accounts(user_id);
create index if not exists account_sessions_user on public.account_sessions(user_id);
create index if not exists auth_throttle_expires on public.auth_throttle(expires);

-- The app does NOT use Supabase anonymous database access or expose service role keys.
-- Authentication remains the existing scrypt + token-based RUHUB Flow system.
do $$
declare name text;
begin
 foreach name in array array['presence','projects','revisions','flow_users','local_credentials',
 'account_sessions','oauth_exchanges','oauth_pending','project_accounts','account_owned_projects',
 'auth_throttle','flow_library']
 loop
  execute format('alter table public.%I enable row level security',name);
  execute format('revoke all on table public.%I from anon, authenticated',name);
 end loop;
end $$;
