create table if not exists public.profiles (
    user_id uuid primary key references auth.users (id) on delete cascade,
    github_username text not null,
    github_url text not null,
    interests text[] not null default '{}',
    skills text[] not null default '{}',
    readiness_score smallint not null check (readiness_score between 0 and 100),
    readiness_level text not null,
    readiness_breakdown jsonb not null default '{}'::jsonb
        check (jsonb_typeof(readiness_breakdown) = 'object'),
    public_repositories integer not null default 0
        check (public_repositories >= 0),
    analyzed_repositories integer not null default 0
        check (analyzed_repositories >= 0),
    languages text[] not null default '{}',
    matched_skills text[] not null default '{}',
    matched_interests text[] not null default '{}',
    recommendations text[] not null default '{}',
    target_role text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
    on public.profiles for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
    on public.profiles for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
    on public.profiles for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own profile" on public.profiles;
create policy "Users can delete their own profile"
    on public.profiles for delete
    to authenticated
    using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles to authenticated;

create table if not exists public.learning_roadmaps (
    user_id uuid primary key references auth.users (id) on delete cascade,
    target_role text not null,
    roadmap_content text not null,
    updated_at timestamptz not null default now()
);

alter table public.learning_roadmaps enable row level security;

drop policy if exists "Users can read their own roadmap" on public.learning_roadmaps;
create policy "Users can read their own roadmap"
    on public.learning_roadmaps for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own roadmap" on public.learning_roadmaps;
create policy "Users can create their own roadmap"
    on public.learning_roadmaps for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own roadmap" on public.learning_roadmaps;
create policy "Users can update their own roadmap"
    on public.learning_roadmaps for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own roadmap" on public.learning_roadmaps;
create policy "Users can delete their own roadmap"
    on public.learning_roadmaps for delete
    to authenticated
    using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.learning_roadmaps to authenticated;
