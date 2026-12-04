"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";
import { scrollToTop } from "@/components/reveal";

/**
 * Footer shell: reveals its content when it scrolls into view and feeds the
 * pointer position to CSS (--mx / --my) for the spotlight glow.
 */
export function FooterMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const footer = ref.current;
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, { threshold: 0.08 });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  function trackPointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
  }

  return (
    <footer ref={ref} className="site-footer" data-inview={inView ? "true" : "false"} onPointerMove={trackPointer}>
      <div className="footer-spotlight" aria-hidden="true" />
      {children}
    </footer>
  );
}

/** Back-to-top button with a ring that fills as the page is scrolled. Works on every page. */
export function BackToTop() {
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      ringRef.current?.style.setProperty("stroke-dashoffset", String(1 - progress));
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <button className="back-to-top" type="button" aria-label="Back to top" onClick={scrollToTop}>
      <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className="back-to-top-track" cx="18" cy="18" r="16" pathLength={1} />
        <circle ref={ringRef} className="back-to-top-ring" cx="18" cy="18" r="16" pathLength={1} />
      </svg>
      <ArrowUp size={14} aria-hidden="true" />
    </button>
  );
}
