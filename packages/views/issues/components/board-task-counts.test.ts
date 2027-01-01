// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { AgentTask } from "@multica/core/types";
import { countColumnTaskStates } from "./board-task-counts";

function task(issue_id: string, status: AgentTask["status"]): Pick<AgentTask, "issue_id" | "status"> {
  return { issue_id, status };
}

describe("countColumnTaskStates", () => {
  it("counts an issue once however many tasks it owns", () => {
    expect(
      countColumnTaskStates(
        [task("a", "queued"), task("a", "dispatched"), task("a", "queued")],
        ["a"],
      ),
    ).toEqual({ running: 0, queued: 1, pending: 0 });
  });

  it("puts every remaining issue in the pending bucket so the counts reconcile", () => {
    // Two running, one queued, four with no active task: 7 issues, 3 named.
    expect(
      countColumnTaskStates(
        [task("a", "running"), task("b", "running"), task("c", "queued")],
        ["a", "b", "c", "d", "e", "f", "g"],
      ),
    ).toEqual({ running: 2, queued: 1, pending: 4 });
  });

  it("treats every waiting state as queued", () => {
    for (const status of ["queued", "dispatched", "waiting_local_directory", "deferred"] as const) {
      expect(countColumnTaskStates([task("a", status)], ["a"]).queued).toBe(1);
    }
  });

  it("never counts one issue as both running and queued", () => {
    // A running retry must not inflate the column past its issue count.
    expect(
      countColumnTaskStates([task("a", "queued"), task("a", "running")], ["a"]),
    ).toEqual({ running: 1, queued: 0, pending: 0 });
    expect(
      countColumnTaskStates([task("a", "running"), task("a", "queued")], ["a"]),
    ).toEqual({ running: 1, queued: 0, pending: 0 });
  });

  it("ignores tasks for issues outside the column", () => {
    expect(
      countColumnTaskStates([task("a", "running"), task("z", "running")], ["a"]),
    ).toEqual({ running: 1, queued: 0, pending: 0 });
  });

  it("ignores terminal states", () => {
    expect(
      countColumnTaskStates(
        [task("a", "completed"), task("b", "failed"), task("c", "cancelled")],
        ["a", "b", "c"],
      ),
    ).toEqual({ running: 0, queued: 0, pending: 3 });
  });

  it("returns zeros for an empty column and pending for a snapshot-free one", () => {
    expect(countColumnTaskStates([task("a", "running")], [])).toEqual({
      running: 0,
      queued: 0,
      pending: 0,
    });
    expect(countColumnTaskStates([], ["a", "b"])).toEqual({ running: 0, queued: 0, pending: 2 });
  });

  it("counts a chat task with no issue only when its empty id is in the column", () => {
    // Chat-spawned tasks carry issue_id "" — they must not leak into a column.
    expect(countColumnTaskStates([task("", "running")], ["a"])).toEqual({
      running: 0,
      queued: 0,
      pending: 1,
    });
  });
});
