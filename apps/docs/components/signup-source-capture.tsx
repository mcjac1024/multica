"use client";

import { useEffect } from "react";
// The distribution's analytics index hard-disables attribution capture;
// importing the real cookie writer here would bypass that switch.
import { captureSignupSource } from "@multica/core/analytics";

/**
 * Records first-touch acquisition attribution (UTM, external referrer, landing
 * path) when a visitor enters via `/docs/*`, before they navigate to signup.
 */
export function SignupSourceCapture() {
  useEffect(() => {
    captureSignupSource();
  }, []);

  return null;
}
