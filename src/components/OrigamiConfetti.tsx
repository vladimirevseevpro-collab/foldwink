import { useEffect, useRef } from "react";

interface Props {
  triggerKey: number;
  colorIndex?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  alpha: number;
}

const PALETTE_GROUPS = [
  ["#f3cb65", "#ffd700", "#fbf5ea", "#c89f38"], // Solved 1 Gold
  ["#7bc88f", "#50a266", "#dff5e4", "#3d7a4f"], // Solved 2 Sage Green
  ["#ea8878", "#f4b1a6", "#fdeae6", "#be5e4e"], // Solved 3 Coral
  ["#bfa7f2", "#8f74cf", "#f3effd", "#6c52ab"], // Solved 4 Lavender
];

export function OrigamiConfetti({ triggerKey, colorIndex = 0 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!triggerKey || typeof window === "undefined") return;

    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width || canvas.clientWidth || 320;
    canvas.height = rect.height || canvas.clientHeight || 320;

    const colors = PALETTE_GROUPS[colorIndex % PALETTE_GROUPS.length];
    const particles: Particle[] = [];
    const count = 32;

    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI) / 2 + Math.PI / 4; // upward spread
      const speed = Math.random() * 4 + 3;
      particles.push({
        x: canvas.width * 0.5 + (Math.random() * 60 - 30),
        y: canvas.height * 0.35 + (Math.random() * 20 - 10),
        vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1),
        vy: -Math.sin(angle) * speed,
        w: Math.random() * 6 + 4,
        h: Math.random() * 4 + 3,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
      });
    }

    let rafId: number | null = null;
    let startTime: number | null = null;
    const duration = 1000;

    const render = (time: number) => {
      if (!startTime) startTime = time;
      const elapsed = time - startTime;
      const progress = Math.min(1, elapsed / duration);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15; // subtle gravity
        p.vx *= 0.98; // air resistance
        p.rot += p.vRot;
        p.alpha = Math.max(0, 1 - progress * 1.2);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        // Draw paper shred
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (progress < 1 && !document.hidden) {
        rafId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(render);
    const stopWhenHidden = () => {
      if (document.hidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    document.addEventListener("visibilitychange", stopWhenHidden);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, [triggerKey, colorIndex]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-30 w-full h-full"
      aria-hidden="true"
    />
  );
}
