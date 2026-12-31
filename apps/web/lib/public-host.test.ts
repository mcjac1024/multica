// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";

import { isLandingOnlyHost, isOfficialMarketingHost } from "./public-host";

describe("isOfficialMarketingHost", () => {
  it.each(["multica.ai", "www.multica.ai", "MULTICA.AI", "multica.ai."])(
    "recognizes %s as an official marketing host",
    (host) => {
      expect(isOfficialMarketingHost(host)).toBe(true);
    },
  );

  it.each(["app.multica.ai", "api.multica.ai", "localhost", "multica.test"])(
    "does not treat %s as the public marketing host",
    (host) => {
      expect(isOfficialMarketingHost(host)).toBe(false);
    },
  );
});

describe("isLandingOnlyHost", () => {
  const previous = process.env.MULTICA_MARKETING_HOSTS;
  const previousPublic = process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS;

  afterEach(() => {
    if (previous === undefined) delete process.env.MULTICA_MARKETING_HOSTS;
    else process.env.MULTICA_MARKETING_HOSTS = previous;
    if (previousPublic === undefined)
      delete process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS;
    else process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS = previousPublic;
  });

  it("keeps official marketing hosts landing-only without configuration", () => {
    delete process.env.MULTICA_MARKETING_HOSTS;
    delete process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS;
    expect(isLandingOnlyHost("multica.ai")).toBe(true);
    expect(isLandingOnlyHost("app.multica.test")).toBe(false);
    expect(isLandingOnlyHost("0.0.0.0")).toBe(false);
  });

  it("treats configured self-hosted hosts as landing-only, case- and dot-insensitive", () => {
    process.env.MULTICA_MARKETING_HOSTS = "multica.yunlizhi.net, Other.Example.Com.";
    expect(isLandingOnlyHost("MULTICA.YUNLIZHI.NET")).toBe(true);
    expect(isLandingOnlyHost("other.example.com.")).toBe(true);
    expect(isLandingOnlyHost("app.multica.test")).toBe(false);
    expect(isLandingOnlyHost("multica.ai")).toBe(true);
  });

  it("matches the bind-address hostname Next reports for next start", () => {
    process.env.MULTICA_MARKETING_HOSTS = "multica.yunlizhi.net";
    expect(isLandingOnlyHost("0.0.0.0")).toBe(true);
    expect(isLandingOnlyHost("::")).toBe(true);
  });

  it("prefers the NEXT_PUBLIC alias so the browser bundle can read it", () => {
    delete process.env.MULTICA_MARKETING_HOSTS;
    process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS = "multica.yunlizhi.net";
    expect(isLandingOnlyHost("multica.yunlizhi.net")).toBe(true);
    expect(isLandingOnlyHost("app.multica.test")).toBe(false);
  });
});
