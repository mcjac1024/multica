"use client";

import { NumberFlow } from "@multica/ui/components/ui/number-flow";
import { useT } from "../../i18n";
import { useColumnTaskCounts } from "./use-column-task-counts";

/**
 * Board column task activity: a proportional bar plus the counts that drive it
 * (running / queued / pending). Rendered under the column heading only while
 * the column has issues — an empty column keeps its previous height.
 *
 * The three counts add up to the column's issue count, so "7 in the header but
 * 3 below" can never happen: the remainder is named rather than left as an
 * unexplained grey segment. The bar is a picture of the numbers, never the only
 * carrier of them; each count sits beside it as text.
 */
export function BoardColumnTaskProgress({ issueIds }: { issueIds: readonly string[] }) {
  const { t } = useT("issues");
  const counts = useColumnTaskCounts(issueIds);
  const total = issueIds.length;

  if (!counts || total === 0) return null;

  const share = (n: number) => `${(n / total) * 100}%`;
  const summary = t(($) => $.board.task_activity_summary, {
    running: counts.running,
    queued: counts.queued,
    pending: counts.pending,
  });

  return (
    <div className="mb-2 px-1">
      <div
        role="img"
        aria-label={summary}
        className="flex h-1 overflow-hidden rounded-full bg-border"
      >
        {counts.running > 0 && (
          <span className="h-full bg-brand" style={{ width: share(counts.running) }} />
        )}
        {counts.queued > 0 && (
          <span className="h-full bg-warning" style={{ width: share(counts.queued) }} />
        )}
        {counts.pending > 0 && (
          <span
            className="h-full bg-muted-foreground/25"
            style={{ width: share(counts.pending) }}
          />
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
        {counts.pending > 0 && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <span className="size-1.5 rounded-full bg-muted-foreground/25" aria-hidden="true" />
            <NumberFlow value={counts.pending} format={{ maximumFractionDigits: 0 }} />
            {t(($) => $.board.task_pending)}
          </span>
        )}
      </div>
    </div>
  );
}
