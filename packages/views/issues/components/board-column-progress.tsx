"use client";

import { useMemo } from "react";
import { NumberFlow } from "@multica/ui/components/ui/number-flow";
import { useT } from "../../i18n";
import { useColumnTaskCounts } from "./use-column-task-counts";

/**
 * Board column task activity: a proportional bar plus the two counts that
 * drive it (running / queued). Rendered under the column heading only while
 * something is actually moving — an idle column keeps its previous height.
 *
 * The bar is a picture of the numbers, never the only carrier of them: the
 * counts sit beside it as text for anyone who cannot read the color split.
 */
export function BoardColumnTaskProgress({ issueIds }: { issueIds: readonly string[] }) {
  const { t } = useT("issues");
  const counts = useColumnTaskCounts(issueIds);
  const denominator = issueIds.length;

  const shares = useMemo(() => {
    if (!counts || denominator === 0) return null;
    const running = (counts.running / denominator) * 100;
    const queued = (counts.queued / denominator) * 100;
    return { running, queued };
  }, [counts, denominator]);

  if (!counts || !shares) return null;
  if (counts.running === 0 && counts.queued === 0) return null;

  const summary = t(($) => $.board.task_activity_summary, {
    running: counts.running,
    queued: counts.queued,
  });

  return (
    <div className="mb-2 px-1">
      <div
        role="img"
        aria-label={summary}
        className="flex h-1 overflow-hidden rounded-full bg-border"
      >
        {shares.running > 0 && (
          <span className="h-full bg-brand" style={{ width: `${shares.running}%` }} />
        )}
        {shares.queued > 0 && (
          <span className="h-full bg-warning" style={{ width: `${shares.queued}%` }} />
        )}
      </div>
      <div className="mt-1 flex items-center gap-3 text-micro text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
          <NumberFlow value={counts.running} format={{ maximumFractionDigits: 0 }} />
          {t(($) => $.board.task_running)}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
          <NumberFlow value={counts.queued} format={{ maximumFractionDigits: 0 }} />
          {t(($) => $.board.task_queued)}
        </span>
      </div>
    </div>
  );
}
