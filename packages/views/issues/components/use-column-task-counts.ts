"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { agentTaskSnapshotOptions } from "@multica/core/agents";
import { useWorkspaceId } from "@multica/core/hooks";
import { countColumnTaskStates, type ColumnTaskCounts } from "./board-task-counts";

/**
 * Live task activity for the issues in one board column. Reads the same
 * workspace task snapshot the presence chips use, so lifecycle WebSocket events
 * keep both in sync; `undefined` means the snapshot has not resolved yet.
 *
 * `totalIssues` is the column's server-side count: a paginated column renders
 * one page, and the pending bucket has to reconcile with the header number.
 */
export function useColumnTaskCounts(
  issueIds: readonly string[],
  totalIssues?: number,
): ColumnTaskCounts | undefined {
  const wsId = useWorkspaceId();
  const { data } = useQuery({
    ...agentTaskSnapshotOptions(wsId),
    enabled: Boolean(wsId) && issueIds.length > 0,
  });
  return useMemo(
    () => (data ? countColumnTaskStates(data, issueIds, totalIssues) : undefined),
    [data, issueIds, totalIssues],
  );
}
