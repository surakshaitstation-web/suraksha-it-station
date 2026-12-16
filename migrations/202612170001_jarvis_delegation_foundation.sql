-- Additive JARVIS delegation foundation. This migration is intentionally NOT applied to Supabase.
-- Keep the existing agent_tasks table and organisation-scoped RLS model.

ALTER TABLE public.agent_tasks
  DROP CONSTRAINT IF EXISTS agent_tasks_status_check;

ALTER TABLE public.agent_tasks
  ADD CONSTRAINT agent_tasks_status_check
  CHECK (status = ANY (ARRAY[
    'queued'::text, 'running'::text, 'failed'::text,
    'in_progress'::text, 'review'::text, 'blocked'::text,
    'completed'::text, 'cancelled'::text
  ]));

ALTER TABLE public.agent_tasks
  ADD COLUMN IF NOT EXISTS parent_task_id uuid REFERENCES public.agent_tasks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS execution_owner text,
  ADD COLUMN IF NOT EXISTS lease_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS idempotency_key text;

-- Prevent an operator from attaching a child task to a parent in another organisation.
CREATE OR REPLACE FUNCTION public.enforce_agent_task_parent_org()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  parent_org uuid;
BEGIN
  IF NEW.parent_task_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT t.org_id INTO parent_org
  FROM public.agent_tasks t
  WHERE t.id = NEW.parent_task_id;
  IF parent_org IS NULL OR parent_org <> NEW.org_id THEN
    RAISE EXCEPTION 'Parent task must belong to the same organisation.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS agent_tasks_parent_org_guard ON public.agent_tasks;
CREATE TRIGGER agent_tasks_parent_org_guard
BEFORE INSERT OR UPDATE OF parent_task_id, org_id ON public.agent_tasks
FOR EACH ROW EXECUTE FUNCTION public.enforce_agent_task_parent_org();

CREATE INDEX IF NOT EXISTS agent_tasks_parent_task_idx
  ON public.agent_tasks (org_id, parent_task_id)
  WHERE parent_task_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS agent_tasks_lease_idx
  ON public.agent_tasks (status, lease_expires_at)
  WHERE status = 'running';

CREATE UNIQUE INDEX IF NOT EXISTS agent_tasks_org_idempotency_idx
  ON public.agent_tasks (org_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.agent_task_delegations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  parent_task_id uuid NOT NULL REFERENCES public.agent_tasks(id) ON DELETE CASCADE,
  child_task_id uuid NOT NULL UNIQUE REFERENCES public.agent_tasks(id) ON DELETE CASCADE,
  orchestrator text NOT NULL DEFAULT 'hermes',
  provider text,
  state text NOT NULL DEFAULT 'queued'
    CHECK (state IN ('queued','dispatched','running','succeeded','failed','cancelled')),
  depth integer NOT NULL DEFAULT 1 CHECK (depth BETWEEN 1 AND 3),
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, idempotency_key),
  CHECK (parent_task_id <> child_task_id)
);

CREATE INDEX IF NOT EXISTS agent_task_delegations_parent_idx
  ON public.agent_task_delegations (org_id, parent_task_id, created_at);

ALTER TABLE public.agent_task_delegations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS agent_task_delegations_operator_access
  ON public.agent_task_delegations;

CREATE POLICY agent_task_delegations_operator_access
  ON public.agent_task_delegations
  FOR ALL TO authenticated
  USING (public.is_org_operator(org_id))
  WITH CHECK (public.is_org_operator(org_id));

COMMENT ON TABLE public.agent_task_delegations IS
  'Organisation-scoped parent/child delegation records. Provider execution is draft-only until separately approved and integrated.';
COMMENT ON COLUMN public.agent_tasks.parent_task_id IS
  'Parent task for a delegated child task; null for top-level tasks.';
COMMENT ON COLUMN public.agent_tasks.execution_owner IS
  'Logical worker or orchestrator owning the current execution lease; never a secret.';
COMMENT ON COLUMN public.agent_tasks.lease_expires_at IS
  'Expiry of a running task lease for safe recovery by a trusted worker.';
COMMENT ON COLUMN public.agent_tasks.idempotency_key IS
  'Organisation-scoped idempotency key preventing duplicate task creation.';
