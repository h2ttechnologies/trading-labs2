"use client";

import { useSyncExternalStore } from "react";

const fallbackYear = 2026;
const subscribe = () => () => {};

export function CopyrightNotice() {
  // Server render uses the fallback; the client swaps in the real year without a hydration mismatch.
  const year = useSyncExternalStore(subscribe, () => new Date().getFullYear(), () => fallbackYear);

  return <span>© {year} KNIGHTFX TRADING LABS. ALL RIGHTS RESERVED.</span>;
}
