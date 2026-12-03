do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_stories'
  ) then
    alter publication supabase_realtime add table public.social_stories;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_notifications'
  ) then
    alter publication supabase_realtime add table public.social_notifications;
  end if;
end $$;
