"use client";

import React, { useEffect, useRef, useState } from "react";

export function CursorAura() {
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;
    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let scale = 1;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("a, button, [data-magnetic='true']");
      scale = interactive ? 1.55 : 1;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${curX - 18}px, ${curY - 18}px, 0) scale(${scale})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[9990] h-9 w-9 rounded-full border border-[#D4AF37]/70 bg-gradient-to-tr from-[#FF85B8]/15 via-white/10 to-[#FFE6A3]/20 shadow-[0_0_20px_rgba(255,133,184,0.35)] transition-[width,height,border-color] duration-200 will-change-transform"
    />
  );
}
