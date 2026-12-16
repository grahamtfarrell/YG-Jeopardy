import { useEffect, useRef, useState } from "react";
import type { Fx } from "../types";

/** Milliseconds left until `endsAt` (null when no timer is running). */
export function useCountdown(endsAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  return Math.max(0, endsAt - now);
}

/** Runs `onFx` once per new effect, never for the effect that was current when the page loaded. */
export function useFx(fx: Fx, onFx: (fx: Fx) => void) {
  const seen = useRef(fx.id);
  const cb = useRef(onFx);
  cb.current = onFx;
  useEffect(() => {
    if (fx.id === seen.current) return;
    const forward = fx.id > seen.current;
    seen.current = fx.id;
    if (forward) cb.current(fx);
  }, [fx]);
}

/** Counts smoothly from the previous value to `value`. */
export function useAnimatedNumber(value: number, ms = 700): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === value) return;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(a + (value - a) * eased);
      setShown(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}
