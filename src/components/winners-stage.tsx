"use client";

import Image from "next/image";
import { useInView } from "framer-motion";
import { useRef } from "react";
import type { GiveawayWinner } from "@/lib/giveaways";

const initial = (name: string) => (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "K").toUpperCase();

/** Spotlights come on one by one and each KnightFX coin flips to its winner's initial. */
export function WinnersStage({ winners, label }: { winners: GiveawayWinner[]; label: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const lit = useInView(ref, { once: true, amount: 0.35 });
  return (
    <ul ref={ref} className="gw-stage" data-lit={lit} aria-label={label}>
      {winners.map((winner, index) => (
        <li key={index} style={{ "--i": index } as React.CSSProperties}>
          <span className="gw-coin" aria-hidden="true">
            <span className="gw-coin-inner">
              <span className="gw-coin-face"><Image src="/brand/logo.png" alt="" width={112} height={112} /></span>
              <span className="gw-coin-face gw-coin-back">{initial(winner.name)}</span>
            </span>
          </span>
          <span className="gw-winner-name">{winner.name}{winner.prize && <small>{winner.prize}</small>}</span>
        </li>
      ))}
    </ul>
  );
}
