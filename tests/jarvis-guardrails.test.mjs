import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("JARVIS browser console sends approval decisions to the server endpoint", () => {
  const ui = read("jarvis-admin/index.html");
  assert.match(ui, /fetch\("\/api\/jarvis\/approval"/);
  assert.doesNotMatch(ui, /client\.from\(["']approvals["']\)\.update/);
});

test("approval controls are restricted to the founder role in the UI", () => {
  const ui = read("jarvis-admin/index.html");
  assert.match(ui, /workspaceRole\s*!==\s*["']founder["']/);
  assert.match(ui, /x\.status===["']pending["']&&workspaceRole===["']founder["']/);
});

test("approval API requires founder role and a pending approval", () => {
  const api = read("functions/api/jarvis/approval.js");
  assert.match(api, /role\s*!==\s*["']founder["']/);
  assert.match(api, /status=eq\.pending/);
  assert.match(api, /decided_by:\s*user\.id/);
  assert.match(api, /decision_note:\s*note\s*\|\|\s*null/);
});

test("delegation API refuses inactive AI employees", () => {
  const api = read("functions/api/jarvis/delegate.js");
  assert.match(api, /agent\.status\s*!==\s*["']active["']/);
  assert.match(api, /Only explicitly activated employees/);
});

test("delegation UI only offers active employees and disables empty assignment", () => {
  const ui = read("jarvis-admin/delegation.html");
  assert.match(ui, /agents\.data\.filter\(a\s*=>\s*a\.status\s*===\s*["']active["']\)/);
  assert.match(ui, /\$\(["']submit["']\)\.disabled\s*=\s*activeAgents\.length\s*===\s*0/);
});

test("task schema supports the execution lifecycle statuses used by the worker", () => {
  const migration = read("migrations/20261217100000_jarvis_delegation_foundation.sql");
  for (const status of ["queued", "running", "failed", "completed", "cancelled"]) {
    assert.match(migration, new RegExp(`'${status}'`));
  }
});
