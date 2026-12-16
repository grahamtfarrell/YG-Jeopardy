import { useEffect, useRef } from "react";

const COLORS = ["#ffd166", "#ff6b6b", "#4ecdc4", "#7aa2ff", "#c3f73a", "#ff8fd8", "#ffffff"];

/** Lightweight canvas confetti for the winner screen. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = canvas.offsetWidth * devicePixelRatio;
      h = canvas.height = canvas.offsetHeight * devicePixelRatio;
    };
    resize();
    window.addEventListener("resize", resize);

    const s = devicePixelRatio;
    const pieces = Array.from({ length: 220 }, () => ({
      x: Math.random() * w,
      y: -Math.random() * h,
      vx: (Math.random() - 0.5) * 2 * s,
      vy: (2 + Math.random() * 3.5) * s,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      size: (7 + Math.random() * 9) * s,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let raf = 0;
    const started = performance.now();
    const tick = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const keepFalling = t - started < 9000;
      for (const p of pieces) {
        p.x += p.vx + Math.sin((t / 600) + p.r) * 0.6 * s;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y > h + 20 && keepFalling) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas className="confetti" ref={ref} aria-hidden />;
}
