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
GRANT SELECT, INSERT ON public.agent_task_delegations TO authenticated;
REVOKE ALL ON public.agent_task_delegations FROM anon;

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


-- Worker authentication and narrowly scoped RPCs.
-- The worker token itself is never stored in the database; only its SHA-256 digest is stored.
CREATE SCHEMA IF NOT EXISTS jarvis_private;
REVOKE ALL ON SCHEMA jarvis_private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS jarvis_private.worker_credentials (
  org_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  token_hash bytea NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  rotated_at timestamptz
);
REVOKE ALL ON TABLE jarvis_private.worker_credentials FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION jarvis_private.jarvis_worker_claim_internal(p_worker_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_org constant uuid := '52b5e9bc-0243-468c-85cd-0a03f4952276';
  v_now timestamptz := now();
  v_d public.agent_task_delegations%ROWTYPE;
  v_t public.agent_tasks%ROWTYPE;
  v_agent public.ai_agents%ROWTYPE;
BEGIN
  IF p_worker_token IS NULL OR length(p_worker_token) < 32 OR NOT EXISTS (
    SELECT 1 FROM jarvis_private.worker_credentials c
    WHERE c.org_id = v_org AND c.active
      AND c.token_hash = extensions.digest(convert_to(p_worker_token, 'UTF8'), 'sha256')
  ) THEN
    RAISE EXCEPTION 'Worker authentication failed.' USING ERRCODE = '42501';
  END IF;

  -- Recover expired leases within the one authorised organisation.
  WITH expired AS (
    SELECT t.id, t.execution_attempts
    FROM public.agent_tasks t
    JOIN public.agent_task_delegations d
      ON d.child_task_id = t.id AND d.org_id = t.org_id
    WHERE t.org_id = v_org AND t.status = 'running'
      AND t.parent_task_id IS NOT NULL
      AND t.lease_expires_at < v_now AND d.state = 'running'
    FOR UPDATE OF t SKIP LOCKED
  ), recovered AS (
    UPDATE public.agent_tasks t
    SET status = CASE WHEN e.execution_attempts < 3 THEN 'queued' ELSE 'failed' END,
        execution_owner = NULL, lease_expires_at = NULL,
        error_message = CASE WHEN e.execution_attempts < 3 THEN NULL
          ELSE 'Worker lease expired after the retry limit.' END,
        completed_at = CASE WHEN e.execution_attempts < 3 THEN NULL ELSE v_now END,
        updated_at = v_now
    FROM expired e WHERE t.id = e.id
    RETURNING t.id, t.status
  )
  UPDATE public.agent_task_delegations d
  SET state = CASE WHEN r.status = 'queued' THEN 'queued' ELSE 'failed' END,
      updated_at = v_now
  FROM recovered r
  WHERE d.child_task_id = r.id AND d.org_id = v_org AND d.state = 'running';

  SELECT d.* INTO v_d
  FROM public.agent_task_delegations d
  JOIN public.agent_tasks t
    ON t.id = d.child_task_id AND t.org_id = d.org_id
  JOIN public.agent_tasks p
    ON p.id = d.parent_task_id AND p.org_id = d.org_id
  JOIN public.ai_agents a
    ON a.id = t.agent_id AND a.org_id = d.org_id
  WHERE d.org_id = v_org AND d.state = 'queued'
    AND d.orchestrator = 'hermes'
    AND t.status = 'queued' AND a.status = 'active'
  ORDER BY d.created_at ASC
  LIMIT 1
  FOR UPDATE OF d SKIP LOCKED;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('task', NULL);
  END IF;

  UPDATE public.agent_task_delegations
  SET state = 'running', updated_at = v_now
  WHERE id = v_d.id AND org_id = v_org AND state = 'queued';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('task', NULL);
  END IF;

  UPDATE public.agent_tasks t
  SET status = 'running',
      execution_owner = 'hermes-local-worker',
      started_at = v_now,
      completed_at = NULL,
      error_message = NULL,
      execution_attempts = coalesce(t.execution_attempts, 0) + 1,
      lease_expires_at = v_now + interval '5 minutes',
      updated_at = v_now
  WHERE t.id = v_d.child_task_id AND t.org_id = v_org AND t.status = 'queued'
  RETURNING t.* INTO v_t;

  IF NOT FOUND THEN
    UPDATE public.agent_task_delegations
    SET state = 'queued', updated_at = v_now
    WHERE id = v_d.id AND org_id = v_org AND state = 'running';
    RETURN jsonb_build_object('task', NULL);
  END IF;

  SELECT a.* INTO v_agent
  FROM public.ai_agents a
  WHERE a.id = v_t.agent_id AND a.org_id = v_org AND a.status = 'active';

  RETURN jsonb_build_object('task', jsonb_build_object(
    'id', v_t.id, 'title', v_t.title, 'instructions', v_t.instructions,
    'priority', v_t.priority, 'role_title', v_agent.role_title,
    'purpose', v_agent.purpose
  ));
END;
$$;

CREATE OR REPLACE FUNCTION jarvis_private.jarvis_worker_complete_internal(
  p_worker_token text,
  p_task_id uuid,
  p_status text,
  p_result text DEFAULT NULL,
  p_error text DEFAULT NULL,
  p_execution_model text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_org constant uuid := '52b5e9bc-0243-468c-85cd-0a03f4952276';
  v_now timestamptz := now();
  v_delegation_id uuid;
BEGIN
  IF p_worker_token IS NULL OR length(p_worker_token) < 32 OR NOT EXISTS (
    SELECT 1 FROM jarvis_private.worker_credentials c
    WHERE c.org_id = v_org AND c.active
      AND c.token_hash = extensions.digest(convert_to(p_worker_token, 'UTF8'), 'sha256')
  ) THEN
    RAISE EXCEPTION 'Worker authentication failed.' USING ERRCODE = '42501';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('completed','failed') THEN
    RAISE EXCEPTION 'Invalid worker result status.';
  END IF;
  IF p_status = 'completed' AND (p_result IS NULL OR length(btrim(p_result)) = 0) THEN
    RAISE EXCEPTION 'A non-empty result is required.';
  END IF;

  SELECT d.id INTO v_delegation_id
  FROM public.agent_task_delegations d
  WHERE d.org_id = v_org AND d.child_task_id = p_task_id AND d.state = 'running'
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No running delegation exists for this task.';
  END IF;

  UPDATE public.agent_tasks t
  SET status = p_status,
      result_summary = CASE WHEN p_status = 'completed' THEN left(p_result, 60000) ELSE t.result_summary END,
      execution_model = CASE WHEN p_status = 'completed' THEN left(coalesce(p_execution_model, 'Hermes local API'), 120) ELSE t.execution_model END,
      result_metadata = CASE WHEN p_status = 'completed' THEN
        jsonb_build_object('provider','hermes','orchestrator','hermes',
          'human_review_required',true,'external_actions_performed',false)
        ELSE t.result_metadata END,
      error_message = CASE WHEN p_status = 'failed' THEN left(coalesce(p_error, 'Hermes worker failed.'), 500) ELSE NULL END,
      completed_at = v_now, lease_expires_at = NULL, updated_at = v_now
  WHERE t.id = p_task_id AND t.org_id = v_org AND t.status = 'running';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task is not currently running.';
  END IF;

  UPDATE public.agent_task_delegations
  SET state = CASE WHEN p_status = 'completed' THEN 'succeeded' ELSE 'failed' END,
      updated_at = v_now
  WHERE id = v_delegation_id AND org_id = v_org AND state = 'running';

  RETURN jsonb_build_object('ok', true, 'task_id', p_task_id, 'status', p_status);
END;
$$;

-- Internal privileged routines stay in the non-exposed schema. Public RPCs below
-- are SECURITY INVOKER wrappers; callers cannot reach internal objects via PostgREST.
REVOKE ALL ON FUNCTION jarvis_private.jarvis_worker_claim_internal(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION jarvis_private.jarvis_worker_complete_internal(text, uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA jarvis_private TO anon;
GRANT EXECUTE ON FUNCTION jarvis_private.jarvis_worker_claim_internal(text) TO anon;
GRANT EXECUTE ON FUNCTION jarvis_private.jarvis_worker_complete_internal(text, uuid, text, text, text, text) TO anon;

CREATE OR REPLACE FUNCTION public.jarvis_worker_claim(p_worker_token text)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$ SELECT jarvis_private.jarvis_worker_claim_internal(p_worker_token); $$;

CREATE OR REPLACE FUNCTION public.jarvis_worker_complete(
  p_worker_token text, p_task_id uuid, p_status text,
  p_result text DEFAULT NULL, p_error text DEFAULT NULL, p_execution_model text DEFAULT NULL
)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$
  SELECT jarvis_private.jarvis_worker_complete_internal(
    p_worker_token, p_task_id, p_status, p_result, p_error, p_execution_model
  );
$$;

REVOKE ALL ON FUNCTION public.jarvis_worker_claim(text) FROM PUBLIC, authenticated;
REVOKE ALL ON FUNCTION public.jarvis_worker_complete(text, uuid, text, text, text, text) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.jarvis_worker_claim(text) TO anon;
GRANT EXECUTE ON FUNCTION public.jarvis_worker_complete(text, uuid, text, text, text, text) TO anon;

