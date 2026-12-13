alter table public.agent_tasks
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists execution_attempts integer not null default 0,
  add column if not exists error_message text,
  add column if not exists execution_model text,
  add column if not exists result_metadata jsonb not null default '{}'::jsonb;

create index if not exists agent_tasks_queue_idx
  on public.agent_tasks (org_id, status, priority, created_at);

comment on column public.agent_tasks.result_summary is
  'AI-generated task output. Treat as draft content until reviewed by an authorised human.';
comment on column public.agent_tasks.execution_attempts is
  'Number of times the task execution worker has claimed this task.';
