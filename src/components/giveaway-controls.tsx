"use client";

import { useSyncExternalStore } from "react";
import { ArrowUpRight } from "lucide-react";
import { OPEN_GIVEAWAY_EVENT } from "@/lib/giveaways";

/** Opens the site-wide entry form for one giveaway. */
export function EnterGiveawayButton({ slug }: { slug: string }) {
  return (
    <button className="button button-silver" type="button" aria-haspopup="dialog" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_GIVEAWAY_EVENT, { detail: slug }))}>
      Enter giveaway <ArrowUpRight size={16} />
    </button>
  );
}

function subscribeToSeconds(tick: () => void) {
  const timer = window.setInterval(tick, 1000);
  return () => window.clearInterval(timer);
}

export function GiveawayCountdown({ endsAt }: { endsAt: string }) {
  // 0 on the server, so the markup matches until the browser clock takes over.
  const now = useSyncExternalStore(subscribeToSeconds, () => Math.floor(Date.now() / 1000), () => 0);
  const left = now ? Math.max(0, Math.floor(Date.parse(endsAt) / 1000) - now) : null;
  if (left === 0) return <p className="gw-closed">Entries have closed.</p>;
  const parts: [string, number | null][] = [
    ["Days", left === null ? null : Math.floor(left / 86400)],
    ["Hours", left === null ? null : Math.floor(left / 3600) % 24],
    ["Minutes", left === null ? null : Math.floor(left / 60) % 60],
    ["Seconds", left === null ? null : left % 60],
  ];
  return (
    <div className="gw-countdown" role="timer" aria-label="Time left to enter">
      {parts.map(([label, value]) => <div key={label}><strong key={value}>{value === null ? "--" : String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
    </div>
  );
}
