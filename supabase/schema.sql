-- BLINKITA Academy · Supabase foundation
-- Apply this file in the Supabase SQL Editor before enabling cloud features.
-- Never place a service_role key in browser code.

create extension if not exists pgcrypto;

create table if not exists public.academy_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'learner' check (role in ('learner','reviewer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academy_learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  domain_id text not null check (domain_id in ('body','mind','soul','spirit','time','life','digital','business','circle')),
  record_type text not null,
  record_data jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists academy_learning_progress_user_domain_idx
  on public.academy_learning_progress(user_id, domain_id, occurred_at desc);

create table if not exists public.academy_capstone_submissions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  domain_id text not null check (domain_id in ('body','mind','soul','spirit','time','life','digital','business','circle')),
  project_title text not null,
  presentation_format text not null default '',
  external_link text not null default '',
  project_content jsonb not null default '{}'::jsonb,
  status text not null default 'submitted' check (status in ('submitted','in_review','revision_requested','passed','withdrawn')),
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists academy_capstone_submissions_learner_idx
  on public.academy_capstone_submissions(learner_id, submitted_at desc);
create index if not exists academy_capstone_submissions_review_idx
  on public.academy_capstone_submissions(status, domain_id, submitted_at);

create table if not exists public.academy_capstone_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.academy_capstone_submissions(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  scores jsonb not null,
  feedback text not null,
  passed boolean not null default false,
  reviewed_at timestamptz not null default now(),
  unique (submission_id)
);

create table if not exists public.academy_certificates (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  domain_id text,
  certificate_type text not null check (certificate_type in ('knowledge_completion','demonstrated_competence','nine_domain_knowledge','nine_domain_competence')),
  submission_id uuid references public.academy_capstone_submissions(id),
  review_id uuid references public.academy_capstone_reviews(id),
  certificate_number text not null unique default ('BLK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  issued_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  check (
    (certificate_type in ('knowledge_completion','demonstrated_competence') and domain_id is not null)
    or (certificate_type in ('nine_domain_knowledge','nine_domain_competence') and domain_id is null)
  )
);

create index if not exists academy_certificates_learner_idx
  on public.academy_certificates(learner_id, issued_at desc);

create or replace function public.academy_current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.academy_profiles where id = auth.uid()), 'learner');
$$;

create or replace function public.academy_is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.academy_current_role() in ('reviewer','admin');
$$;

create or replace function public.academy_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists academy_profiles_touch_updated_at on public.academy_profiles;
create trigger academy_profiles_touch_updated_at before update on public.academy_profiles
for each row execute function public.academy_touch_updated_at();

drop trigger if exists academy_submissions_touch_updated_at on public.academy_capstone_submissions;
create trigger academy_submissions_touch_updated_at before update on public.academy_capstone_submissions
for each row execute function public.academy_touch_updated_at();

create or replace function public.academy_create_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.academy_profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists academy_auth_user_created on auth.users;
create trigger academy_auth_user_created after insert on auth.users
for each row execute function public.academy_create_profile();

alter table public.academy_profiles enable row level security;
alter table public.academy_learning_progress enable row level security;
alter table public.academy_capstone_submissions enable row level security;
alter table public.academy_capstone_reviews enable row level security;
alter table public.academy_certificates enable row level security;

drop policy if exists "Learners read own profile" on public.academy_profiles;
create policy "Learners read own profile" on public.academy_profiles
for select to authenticated using (id = auth.uid() or public.academy_is_reviewer());

drop policy if exists "Learners update own display name" on public.academy_profiles;
create policy "Learners update own display name" on public.academy_profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = public.academy_current_role());

drop policy if exists "Learners manage own progress" on public.academy_learning_progress;
create policy "Learners manage own progress" on public.academy_learning_progress
for all to authenticated using (user_id = auth.uid() or public.academy_is_reviewer())
with check (user_id = auth.uid() or public.academy_current_role() = 'admin');

drop policy if exists "Learners read own submissions" on public.academy_capstone_submissions;
create policy "Learners read own submissions" on public.academy_capstone_submissions
for select to authenticated using (learner_id = auth.uid() or public.academy_is_reviewer());

drop policy if exists "Learners create own submissions" on public.academy_capstone_submissions;
create policy "Learners create own submissions" on public.academy_capstone_submissions
for insert to authenticated with check (learner_id = auth.uid() and status = 'submitted');

drop policy if exists "Learners update own unreviewed submissions" on public.academy_capstone_submissions;
create policy "Learners update own unreviewed submissions" on public.academy_capstone_submissions
for update to authenticated using (learner_id = auth.uid() and status in ('submitted','revision_requested'))
with check (learner_id = auth.uid() and status in ('submitted','revision_requested'));

drop policy if exists "Reviewers update submission status" on public.academy_capstone_submissions;
create policy "Reviewers update submission status" on public.academy_capstone_submissions
for update to authenticated using (public.academy_is_reviewer())
with check (public.academy_is_reviewer());

drop policy if exists "Learners read reviews of own submissions" on public.academy_capstone_reviews;
create policy "Learners read reviews of own submissions" on public.academy_capstone_reviews
for select to authenticated using (
  exists (select 1 from public.academy_capstone_submissions s where s.id = submission_id and s.learner_id = auth.uid())
  or public.academy_is_reviewer()
);

drop policy if exists "Reviewers create reviews" on public.academy_capstone_reviews;
create policy "Reviewers create reviews" on public.academy_capstone_reviews
for insert to authenticated with check (reviewer_id = auth.uid() and public.academy_is_reviewer());

drop policy if exists "Learners read own certificates" on public.academy_certificates;
create policy "Learners read own certificates" on public.academy_certificates
for select to authenticated using (learner_id = auth.uid() or public.academy_is_reviewer());

-- Certificates are issued only by trusted server-side logic or an administrator.
drop policy if exists "Admins manage certificates" on public.academy_certificates;
create policy "Admins manage certificates" on public.academy_certificates
for all to authenticated using (public.academy_current_role() = 'admin')
with check (public.academy_current_role() = 'admin');



-- Keep reviewer permissions narrow: reviewers may change a submission's status,
-- but must not rewrite the learner's identity, domain, title, evidence, or content.
create or replace function public.academy_protect_submission_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if public.academy_current_role() = 'reviewer' then
    if new.learner_id is distinct from old.learner_id
      or new.domain_id is distinct from old.domain_id
      or new.project_title is distinct from old.project_title
      or new.presentation_format is distinct from old.presentation_format
      or new.external_link is distinct from old.external_link
      or new.project_content is distinct from old.project_content
      or new.submitted_at is distinct from old.submitted_at then
      raise exception 'Reviewers may update submission status only';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists academy_protect_submission_fields_trigger on public.academy_capstone_submissions;
create trigger academy_protect_submission_fields_trigger
before update on public.academy_capstone_submissions
for each row execute function public.academy_protect_submission_fields();

-- A domain certificate must refer to one of the Academy's nine domains.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'academy_certificates_domain_id_check'
      and conrelid = 'public.academy_certificates'::regclass
  ) then
    alter table public.academy_certificates
      add constraint academy_certificates_domain_id_check
      check (
        domain_id is null or domain_id in
        ('body','mind','soul','spirit','time','life','digital','business','circle')
      );
  end if;
end;
$$;

-- A review can only be created for a submission that is awaiting review
-- or has been returned for revision.
drop policy if exists "Reviewers create reviews" on public.academy_capstone_reviews;
create policy "Reviewers create reviews" on public.academy_capstone_reviews
for insert to authenticated with check (
  reviewer_id = auth.uid()
  and public.academy_is_reviewer()
  and exists (
    select 1 from public.academy_capstone_submissions s
    where s.id = submission_id
      and s.status in ('submitted','in_review','revision_requested')
  )
);

-- Reviewer/admin roles must be assigned deliberately by a trusted administrator
-- in the Supabase dashboard or through a secured administrative workflow.
