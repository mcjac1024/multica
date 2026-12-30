// Frontend analytics — hard-disabled in this distribution.
//
// Every entry point is an unconditional no-op: no posthog-js is loaded, no
// event, identify, pageview or exception ever leaves the client, and a
// server that still sends a non-empty `posthog_key` in `/api/config` cannot
// re-enable reporting. The exported surface is kept so callers (auth store,
// billing helpers, error boundaries, freeze watchdog) compile unchanged and
// local diagnostics keep working — only the outbound wire is gone.
//
// See packages/core/analytics/index.test.ts, which pins the no-op contract
// against a mocked network layer.

/**
 * Shape of the analytics block a server may send in `/api/config`. Accepted
 * and ignored: initialization never happens regardless of its contents.
 */
export interface AnalyticsConfig {
  key: string;
  host: string;
  appVersion?: string;
  environment?: string;
}

export type ClientType = "desktop" | "web";

/**
 * Classify the current runtime as desktop (Electron renderer) or web.
 * Kept as a local utility; it no longer feeds any telemetry.
 */
export function detectClientType(): ClientType {
  if (typeof window === "undefined") return "web";
  const w = window as unknown as { electron?: unknown; desktopAPI?: unknown };
  if (w.electron || w.desktopAPI) return "desktop";
  if (typeof navigator !== "undefined" && /Electron/i.test(navigator.userAgent)) {
    return "desktop";
  }
  return "web";
}

/** Always false: analytics never initializes, even with a server-provided key. */
export function initAnalytics(_config: AnalyticsConfig | null | undefined): boolean {
  return false;
}

export function identify(_userId: string, _userProperties?: Record<string, unknown>): void {}

export function resetAnalytics(): void {}

export interface CaptureEventOptions {
  /** Kept for call-site compatibility; nothing is ever sent. */
  sendInstantly?: boolean;
  /**
   * Never fires: no event is handed off anywhere. Callers must not rely on it
   * to retire persisted state (nothing in this build does).
   */
  onCaptured?: () => void;
}

export function captureEvent(
  _name: string,
  _props?: Record<string, unknown>,
  _options?: CaptureEventOptions,
): void {}

export function captureException(
  _error: unknown,
  _props?: Record<string, unknown>,
): void {}

export function setPersonProperties(_props: Record<string, unknown>): void {}

/** No attribution cookie is written; signup attribution is not collected. */
export function captureSignupSource(): void {}
