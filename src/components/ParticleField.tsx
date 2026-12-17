import { useEffect, useRef } from 'react';
import type { ThemeConfig } from '../shared/eggData';

interface ParticleFieldProps {
  mode: ThemeConfig['particleMode'];
  enabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

export function ParticleField({ mode, enabled }: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = mode === 'snow' ? 68 : mode === 'frost' ? 52 : 44;
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * (mode === 'snow' ? 0.55 : 0.4),
      vy:
        mode === 'embers' || mode === 'fireflies'
          ? -(0.3 + Math.random() * 0.7)
          : 0.45 + Math.random() * 1.15,
      radius: mode === 'snow' ? 1.2 + Math.random() * 2.4 : 1.1 + Math.random() * 2.0,
      alpha: 0.16 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
    }));

    const colorForMode = () => {
      switch (mode) {
        case 'snow':
          return '219, 234, 254';
        case 'frost':
          return '186, 230, 253';
        case 'embers':
          return '251, 146, 60';
        case 'fireflies':
          return '110, 231, 183';
      }
    };

    const rgb = colorForMode();

    const tick = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        const sway = Math.sin(time * 0.0012 + p.phase) * 0.28;
        p.x += p.vx + sway;
        p.y += p.vy;

        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        } else if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }

        if (p.x > width + 10) p.x = -10;
        if (p.x < -10) p.x = width + 10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(tick);
    };

    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
