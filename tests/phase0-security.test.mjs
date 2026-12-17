import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CLAIMABLE_TASK_STATUSES,
  RUNNING_TASK_STATUS,
  isClaimableTaskStatus,
  runningTaskFilter
} from "../functions/api/jarvis/task-lifecycle.mjs";

const migration = await readFile(
  new URL("../migrations/202612170001_phase0_task_and_approval_security.sql", import.meta.url),
  "utf8"
);
const executor = await readFile(
  new URL("../functions/api/jarvis/execute.js", import.meta.url),
  "utf8"
);
const consolePage = await readFile(
  new URL("../jarvis-admin/index.html", import.meta.url),
  "utf8"
);

test("only queued and failed tasks may be claimed", () => {
  assert.deepEqual(CLAIMABLE_TASK_STATUSES, ["queued", "failed"]);
  assert.equal(isClaimableTaskStatus("queued"), true);
  assert.equal(isClaimableTaskStatus("failed"), true);
  for (const status of ["running", "in_progress", "review", "blocked", "completed", "cancelled", "planned"]) {
    assert.equal(isClaimableTaskStatus(status), false, status);
  }
});

test("final task writes are scoped to the running state", () => {
  assert.equal(RUNNING_TASK_STATUS, "running");
  assert.equal(
    runningTaskFilter("task/id", "org id"),
    "id=eq.task%2Fid&org_id=eq.org%20id&status=eq.running&select=id"
  );
  assert.match(executor, /runningTaskFilter\(taskId, ORG_ID\)/);
  assert.match(executor, /function updateRunningTask/);
});

test("database migration admits executor lifecycle states", () => {
  assert.match(migration, /'running'::text/);
  assert.match(migration, /'failed'::text/);
  assert.match(migration, /agent_tasks_status_check/);
});

test("approval decisions are founder-only and action payload is immutable", () => {
  assert.match(migration, /function public\.is_org_founder/);
  assert.match(migration, /create policy approvals_founder_decide[\s\S]*?using \(public\.is_org_founder\(org_id\)\)/i);
  assert.match(migration, /revoke update, delete on public\.approvals from public, anon, authenticated/i);
  assert.match(migration, /grant update \(status, decided_by, decided_at, decision_note\)/i);
  assert.match(migration, /new\.payload is distinct from old\.payload/i);
  assert.match(migration, /function public\.audit_approval_decision/);
});

test("console exposes approval controls only to the founder", () => {
  assert.match(consolePage, /currentRole === "founder"/);
  assert.match(consolePage, /activeAgents = agents\.filter\(x => x\.status === "active"\)/);
});
