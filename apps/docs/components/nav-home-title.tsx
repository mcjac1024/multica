"use client";

import type { ComponentProps } from "react";
import { MulticaWordmark } from "@multica/ui/components/common/multica-wordmark";

// The stock fumadocs nav title renders through its Link, which forces
// target="_blank" on absolute URLs and prefixes basePath onto relative
// ones. A plain client anchor keeps the wordmark a same-tab return to the
// landing page.
export function NavHomeTitle({ className, ...props }: ComponentProps<"a">) {
  return (
    <a {...props} className={className} href="https://multica.yunlizhi.net/">
      <span className="inline-flex items-center gap-2 font-semibold text-base">
        <MulticaWordmark className="h-4" />
        Docs
      </span>
    </a>
  );
}
