import { useEffect, useRef } from "react";

const COLORS = ["#ffb15a", "#ff6a1a", "#ff3b12", "#ffe0b8"];

type Ember = {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  life: number;
  fade: number;
  color: string;
};

function spawn(width: number, height: number, anywhere: boolean): Ember {
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height * (0.72 + Math.random() * 0.28),
    vy: 0.28 + Math.random() * 0.85,
    vx: (Math.random() - 0.5) * 0.3,
    r: 0.7 + Math.random() * 2.1,
    life: 0.35 + Math.random() * 0.65,
    fade: 0.004 + Math.random() * 0.008,
    color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? COLORS[0],
  };
}

export function SparkField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const embers = Array.from({ length: 32 }, () => spawn(width, height, true));
    let frame = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const ember of embers) {
        ctx.globalAlpha = Math.max(ember.life, 0) * 0.85;
        ctx.fillStyle = ember.color;
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.r * 2.4, 0, Math.PI * 2);
        ctx.globalAlpha = Math.max(ember.life, 0) * 0.18;
        ctx.fill();
        ctx.globalAlpha = Math.max(ember.life, 0);
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      for (const ember of embers) {
        ember.y -= ember.vy;
        ember.x += ember.vx + Math.sin(ember.y * 0.02) * 0.15;
        ember.life -= ember.fade;
        if (ember.life <= 0 || ember.y < -8) {
          const next = spawn(width, height, false);
          ember.x = next.x;
          ember.y = height + 4;
          ember.vy = next.vy;
          ember.vx = next.vx;
          ember.r = next.r;
          ember.life = next.life;
          ember.fade = next.fade;
          ember.color = next.color;
        }
      }
      draw();
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduce) {
      draw();
      return () => window.removeEventListener("resize", resize);
    }

    const onHide = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        frame = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  return <canvas ref={ref} className="spark-field" aria-hidden="true" />;
}
