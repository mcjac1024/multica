import type { AgentTask } from "@multica/core/types";

/**
 * Task states that mean "waiting for a slot" rather than "working".
 * `dispatched` is the daemon-acked sub-state of `queued`, a directory wait is
 * held by another run on the same folder, and `deferred` waits for a human's
 * two-step verification — all three read as queued to the user, matching how
 * the agent-activity surfaces bucket them.
 */
const QUEUED_TASK_STATES: ReadonlySet<AgentTask["status"]> = new Set([
  "queued",
  "dispatched",
  "waiting_local_directory",
  "deferred",
]);

export interface ColumnTaskCounts {
  /** Distinct issues in the column with at least one running task. */
  running: number;
  /** Distinct issues in the column whose tasks are all waiting for a slot. */
  queued: number;
  /** Issues in the column with no active task at all — the remainder that
   *  makes the three counts add up to the column's issue count. */
  pending: number;
}

export const EMPTY_COLUMN_TASK_COUNTS: ColumnTaskCounts = { running: 0, queued: 0, pending: 0 };

/**
 * Counts a board column's task activity by issue, not by task: an issue with
 * three queued tasks is one queued issue. A running task wins over a queued one
 * for the same issue, so `running + queued` never exceeds the issue count.
 */
export function countColumnTaskStates(
  tasks: readonly Pick<AgentTask, "issue_id" | "status">[],
  issueIds: readonly string[],
): ColumnTaskCounts {
  if (issueIds.length === 0) return EMPTY_COLUMN_TASK_COUNTS;
  if (tasks.length === 0) return { ...EMPTY_COLUMN_TASK_COUNTS, pending: issueIds.length };
  const wanted = new Set(issueIds);
  const running = new Set<string>();
  const queued = new Set<string>();
  for (const task of tasks) {
    if (!wanted.has(task.issue_id)) continue;
    if (task.status === "running") running.add(task.issue_id);
    else if (QUEUED_TASK_STATES.has(task.status)) queued.add(task.issue_id);
  }
  for (const issueId of running) queued.delete(issueId);
  return {
    running: running.size,
    queued: queued.size,
    pending: issueIds.length - running.size - queued.size,
  };
}
