// @vitest-environment jsdom
//
// Analytics is hard-disabled in this distribution. These tests pin the
// contract at the network layer: no entry point may initialize posthog or
// put a request on the wire — even when the server's /api/config hands down
// a non-empty posthog_key — and the attribution cookie is never written.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  captureEvent,
  captureException,
  captureSignupSource,
  detectClientType,
  identify,
  initAnalytics,
  resetAnalytics,
  setPersonProperties,
} from "./index";

const fetchSpy = vi.fn(() => Promise.reject(new Error("network must stay silent")));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchSpy);
  // posthog-js falls back to XHR when fetch is unavailable; stub both so any
  // accidental SDK revival shows up as a failed assertion, not a real request.
  vi.stubGlobal(
    "XMLHttpRequest",
    vi.fn(() => {
      throw new Error("XHR must stay silent");
    }),
  );
  document.cookie = "multica_signup_source=; path=/; max-age=0";
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("hard-disabled analytics", () => {
  it("never initializes, even with a server-provided posthog key", () => {
    expect(
      initAnalytics({
        key: "phc_live_key_from_server",
        host: "https://us.i.posthog.com",
        appVersion: "0.19.0",
        environment: "production",
      }),
    ).toBe(false);
    expect(initAnalytics({ key: "phc_other", host: "" })).toBe(false);
    expect(initAnalytics(null)).toBe(false);
    expect(initAnalytics(undefined)).toBe(false);
  });

  it("puts nothing on the wire across the full session lifecycle", () => {
    initAnalytics({ key: "phc_live_key_from_server", host: "https://us.i.posthog.com" });
    identify("user-1", { email: "a@example.test", name: "A" });
    captureEvent("pricing_viewed", { surface: "billing_tab" });
    captureEvent("client_unresponsive", { duration_ms: 3000 }, { sendInstantly: true });
    setPersonProperties({ role: "engineer" });
    captureException(new Error("boom"), { source: "test" });
    resetAnalytics();
    identify("user-2");
    captureEvent("after_switch");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(XMLHttpRequest).not.toHaveBeenCalled();
  });

  it("never fires onCaptured, so callers cannot mistake it for delivery", () => {
    const onCaptured = vi.fn();
    captureEvent("client_unresponsive", {}, { sendInstantly: true, onCaptured });
    expect(onCaptured).not.toHaveBeenCalled();
  });

  it("writes no signup attribution cookie", () => {
    window.history.replaceState({}, "", "/?utm_source=newsletter&utm_medium=email");
    captureSignupSource();
    expect(document.cookie).not.toContain("multica_signup_source");
  });

  it("still classifies the client locally without telemetry", () => {
    // jsdom's Window has no `electron`; the preload bridge is the signal
    // detectClientType probes, so simulate it with a widened handle.
    const w = window as unknown as { electron?: unknown };
    expect(detectClientType()).toBe("web");
    w.electron = {};
    expect(detectClientType()).toBe("desktop");
    delete w.electron;
  });
});
