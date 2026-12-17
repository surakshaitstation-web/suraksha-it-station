/**
 * Shared task lifecycle rules used by the JARVIS execution endpoint.
 * Keep these values aligned with the additive Supabase migration.
 */
export const CLAIMABLE_TASK_STATUSES = Object.freeze(["queued", "failed"]);
export const RUNNING_TASK_STATUS = "running";

export function isClaimableTaskStatus(status) {
  return CLAIMABLE_TASK_STATUSES.includes(status);
}

/**
 * A completion/failure write must be conditional on the task still being
 * running. This prevents a late model response from overwriting cancellation
 * or another state transition made while the model request was in flight.
 */
export function runningTaskFilter(taskId, orgId) {
  return [
    "id=eq." + encodeURIComponent(taskId),
    "org_id=eq." + encodeURIComponent(orgId),
    "status=eq." + RUNNING_TASK_STATUS,
    "select=id"
  ].join("&");
}
