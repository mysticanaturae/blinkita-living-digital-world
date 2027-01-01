-- Enable Supabase Realtime delivery for private Circle discussion changes.
-- Row Level Security on blinkita_circle_messages remains the access boundary.

alter table public.blinkita_circle_messages replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'blinkita_circle_messages'
  ) then
    alter publication supabase_realtime
      add table public.blinkita_circle_messages;
  end if;
end;
$$;
