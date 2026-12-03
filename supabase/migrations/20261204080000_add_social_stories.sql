create table if not exists public.social_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',
  media_url text,
  media_type text check (media_type in ('image','video')),
  visibility text not null default 'public' check (visibility in ('public','followers')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint social_stories_content_check check (
    char_length(body) <= 500 and (char_length(body) > 0 or media_url is not null)
  ),
  constraint social_stories_expiry_check check (expires_at > created_at and expires_at <= created_at + interval '24 hours 5 minutes')
);
create index if not exists social_stories_active_idx on public.social_stories (expires_at desc, created_at desc);
create index if not exists social_stories_user_active_idx on public.social_stories (user_id, expires_at desc);
alter table public.social_stories enable row level security;
drop policy if exists "Active stories visible to their audience" on public.social_stories;
create policy "Active stories visible to their audience" on public.social_stories
for select to authenticated using (
  expires_at > now()
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = social_stories.user_id and b.blocked_user_id = (select auth.uid()))
       or (b.blocker_id = (select auth.uid()) and b.blocked_user_id = social_stories.user_id)
  )
  and (
    visibility = 'public'
    or user_id = (select auth.uid())
    or exists (
      select 1 from public.social_follows f
      where f.follower_id = (select auth.uid()) and f.following_id = social_stories.user_id
    )
  )
);
drop policy if exists "Users create their own stories" on public.social_stories;
create policy "Users create their own stories" on public.social_stories
for insert to authenticated with check (
  user_id = (select auth.uid())
  and expires_at > now()
  and expires_at <= now() + interval '24 hours 5 minutes'
);
drop policy if exists "Users delete their own stories" on public.social_stories;
create policy "Users delete their own stories" on public.social_stories
for delete to authenticated using (user_id = (select auth.uid()));
