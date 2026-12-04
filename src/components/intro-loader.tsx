"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/*
 * Opening animation: a trading grid, candlesticks that grow in sequence, a
 * price line drawing up through them, a market-symbol strip and rising "$"
 * particles, then the KnightFX mark before the screen splits open.
 *
 * It is rendered on the server so it covers the page from the first paint.
 * The inline script in the root layout (introBootScript) decides before paint
 * whether it plays: once per browser session, and never with reduced motion.
 */

export const INTRO_SEEN_KEY = "knightfx-intro-seen";
export const INTRO_DONE_EVENT = "knightfx:intro-done";
const PLAY_MS = 3600;
const SKIP_MS = 650;

/** Runs before first paint: marks the document so CSS shows or hides the intro. */
export const introBootScript = `(function(){try{var d=document.documentElement;if(sessionStorage.getItem("${INTRO_SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches){d.setAttribute("data-intro","skip");return}d.setAttribute("data-intro","playing");setTimeout(function(){if(d.getAttribute("data-intro")==="playing")d.setAttribute("data-intro","done")},6000)}catch(e){}})();`;

// ---- Deterministic chart (same on server and client, no real prices) ----
type Candle = { x: number; open: number; close: number; high: number; low: number };
const VIEW_W = 720;
const VIEW_H = 300;

function buildChart() {
  let seed = 20261204;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const raw: Omit<Candle, "x">[] = [];
  let price = 100;
  for (let i = 0; i < 26; i++) {
    const trend = 0.55 + i * 0.07;
    const open = price;
    const close = open + (rand() - 0.36) * 7 + trend;
    const high = Math.max(open, close) + rand() * 3.2;
    const low = Math.min(open, close) - rand() * 3.2;
    raw.push({ open, close, high, low });
    price = close;
  }
  const min = Math.min(...raw.map((c) => c.low));
  const max = Math.max(...raw.map((c) => c.high));
  const y = (value: number) => VIEW_H - 34 - ((value - min) / (max - min)) * (VIEW_H - 70);
  const step = VIEW_W / raw.length;
  const candles: Candle[] = raw.map((c, i) => ({
    x: step * i + step / 2,
    open: y(c.open),
    close: y(c.close),
    high: y(c.high),
    low: y(c.low),
  }));
  const line = candles.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)} ${c.close.toFixed(1)}`).join(" ");
  const area = `${line} L${candles[candles.length - 1].x.toFixed(1)} ${VIEW_H} L${candles[0].x.toFixed(1)} ${VIEW_H} Z`;
  return { candles, line, area, bodyWidth: step * 0.46 };
}

const chart = buildChart();
const symbols = ["XAUUSD", "EURUSD", "NAS100", "BTCUSD", "GBPJPY", "US30", "USDJPY", "SPX500"];
const particles = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  delay: `${(i * 0.23) % 2.2}s`,
  duration: `${2.4 + ((i * 7) % 10) / 10}s`,
  size: `${10 + ((i * 5) % 9)}px`,
}));
const wordmark = Array.from("KNIGHTFX");

export function IntroLoader() {
  const [state, setState] = useState<"playing" | "leaving" | "gone">("playing");
  const counterRef = useRef<HTMLSpanElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute("data-intro") !== "playing") {
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      return;
    }
    try { window.sessionStorage.setItem(INTRO_SEEN_KEY, "1"); } catch { /* still plays */ }

    // Counter 0 → 100.00 over the chart-drawing phase.
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2100);
      const eased = 1 - Math.pow(1 - t, 3);
      if (counterRef.current) counterRef.current.textContent = (eased * 100).toFixed(2);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const timer = window.setTimeout(() => finish(), PLAY_MS);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") skip(); };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    document.documentElement.setAttribute("data-intro", "done");
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    setState("gone");
  }

  function skip() {
    if (finishedRef.current) return;
    setState("leaving");
    window.setTimeout(finish, SKIP_MS);
  }

  if (state === "gone") return null;

  return (
    <div className={`intro-loader${state === "leaving" ? " is-leaving" : ""}`} role="presentation" data-lenis-prevent>
      <div className="intro-panel intro-panel-top" />
      <div className="intro-panel intro-panel-bottom" />

      <div className="intro-stage" aria-hidden="true">
        <div className="intro-grid" />
        <div className="intro-particles">
          {particles.map((p, i) => (
            <span key={i} style={{ left: p.left, animationDelay: p.delay, animationDuration: p.duration, fontSize: p.size }}>$</span>
          ))}
        </div>

        <div className="intro-ticker">
          <div className="intro-ticker-track">
            {[0, 1].map((copy) => (
              <span className="intro-ticker-group" key={copy}>
                {symbols.map((symbol, i) => (
                  <span key={symbol} className={i % 3 === 1 ? "is-down" : "is-up"}>{symbol}<i>{i % 3 === 1 ? "▼" : "▲"}</i></span>
                ))}
              </span>
            ))}
          </div>
        </div>

        <div className="intro-chart-wrap">
          <svg className="intro-chart" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="intro-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e8e8e2" stopOpacity=".18" />
                <stop offset="100%" stopColor="#e8e8e2" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.candles.map((c, i) => {
              const up = c.close <= c.open;
              const top = Math.min(c.open, c.close);
              const height = Math.max(2, Math.abs(c.close - c.open));
              return (
                <g key={i} className={`intro-candle ${up ? "is-up" : "is-down"}`} style={{ "--i": i } as CSSProperties}>
                  <line x1={c.x} x2={c.x} y1={c.high} y2={c.low} />
                  <rect x={c.x - chart.bodyWidth / 2} y={top} width={chart.bodyWidth} height={height} rx="1" />
                </g>
              );
            })}
            <path className="intro-area" d={chart.area} fill="url(#intro-area)" />
            <path className="intro-line" d={chart.line} pathLength={1} />
          </svg>
          <div className="intro-readout">
            <span>LOADING MARKET DATA</span>
            <strong><span ref={counterRef}>0.00</span>%</strong>
          </div>
          <div className="intro-progress"><i /></div>
        </div>

        <div className="intro-brand">
          <Image src="/brand/logo.png" alt="" width={120} height={120} priority className="intro-logo" />
          <div className="intro-wordmark">
            {wordmark.map((letter, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{letter}</span>)}
          </div>
          <p className="intro-tagline">TRADING LABS <i>•</i> DISCIPLINE <i>•</i> STRATEGY <i>•</i> GROWTH</p>
        </div>
      </div>

      <button className="intro-skip" type="button" onClick={skip}>Skip intro</button>
    </div>
  );
}
