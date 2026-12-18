-- Persist chapter completion and practice activity for authorised Academy learners.
create table if not exists public.academy_lesson_progress (
  learner_email text not null,
  subject text not null,
  module text not null,
  completed boolean not null default false,
  last_activity text,
  quiz_best_percent numeric(5,2),
  activity_answers jsonb not null default '{}'::jsonb,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (learner_email, subject, module),
  constraint academy_lesson_progress_email_check check (lower(learner_email) in ('suraksha.itstation@gmail.com','pmlpamela6@gmail.com')),
  constraint academy_lesson_progress_score_check check (quiz_best_percent is null or (quiz_best_percent >= 0 and quiz_best_percent <= 100))
);
alter table public.academy_lesson_progress enable row level security;
revoke all on table public.academy_lesson_progress from anon, authenticated;
grant select, insert, update on table public.academy_lesson_progress to authenticated;
drop policy if exists "Authorised learners read own lesson progress" on public.academy_lesson_progress;
create policy "Authorised learners read own lesson progress" on public.academy_lesson_progress for select to authenticated using (
  lower(learner_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  and lower(coalesce((select auth.jwt() ->> 'email'), '')) in ('suraksha.itstation@gmail.com','pmlpamela6@gmail.com')
);
drop policy if exists "Authorised learners insert own lesson progress" on public.academy_lesson_progress;
create policy "Authorised learners insert own lesson progress" on public.academy_lesson_progress for insert to authenticated with check (
  lower(learner_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  and lower(coalesce((select auth.jwt() ->> 'email'), '')) in ('suraksha.itstation@gmail.com','pmlpamela6@gmail.com')
);
drop policy if exists "Authorised learners update own lesson progress" on public.academy_lesson_progress;
create policy "Authorised learners update own lesson progress" on public.academy_lesson_progress for update to authenticated using (
  lower(learner_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  and lower(coalesce((select auth.jwt() ->> 'email'), '')) in ('suraksha.itstation@gmail.com','pmlpamela6@gmail.com')
) with check (
  lower(learner_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  and lower(coalesce((select auth.jwt() ->> 'email'), '')) in ('suraksha.itstation@gmail.com','pmlpamela6@gmail.com')
);
create index if not exists academy_lesson_progress_updated_idx on public.academy_lesson_progress (learner_email, updated_at desc);
