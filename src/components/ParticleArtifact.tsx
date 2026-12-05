"use client";

import React, { useEffect, useRef, useState } from "react";

interface Particle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  a: number;
  size: number;
  isCore: boolean;
  seed: number;
  driftX: number;
  driftY: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: string;
}

interface ParticleArtifactProps {
  imageSrc: string;
  alt: string;
  className?: string;
}

/**
 * Saltmere-inspired hover-particle-dissolve canvas:
 * - Samples the studio-isolated sculptural image on pitch black and keys out the black backdrop.
 * - Idle: displays the ultra-crisp photorealistic sculpture + gentle floating silver/blue motes.
 * - Hover / Touch / Morph: dissolves smoothly into thousands of micro-particles (smaller outer
 *   mist particles + slightly larger luminous core particles) with wind drift & cursor turbulence,
 *   then reforms seamlessly when the pointer leaves.
 */
export function ParticleArtifact({ imageSrc, alt, className = "" }: ParticleArtifactProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const motesRef = useRef<AmbientMote[]>([]);
  const hoveredRef = useRef(false);
  const dissolveRef = useRef(0); // 0 = crisp sculpture, 1 = full particle cloud
  const morphBurstRef = useRef(0);
  const pointerRef = useRef({ x: -999, y: -999 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const SIZE = 560;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;

    img.onload = () => {
      if (cancelled) return;

      // Offscreen alpha-keyed sculpture canvas
      const off = document.createElement("canvas");
      off.width = SIZE;
      off.height = SIZE;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const pad = 28;
      octx.clearRect(0, 0, SIZE, SIZE);
      octx.drawImage(img, pad, pad, SIZE - pad * 2, SIZE - pad * 2);

      const imgData = octx.getImageData(0, 0, SIZE, SIZE);
      const data = imgData.data;

      // Smooth luminance-key the pure black studio background into transparent alpha
      // while keeping radial soft edge feathering
      const cx = SIZE / 2;
      const cy = SIZE / 2;
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const i = (y * SIZE + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxCh = Math.max(r, g, b);

          // Soft radial vignette to eliminate any stray border pixels
          const dist = Math.hypot((x - cx) / (SIZE * 0.48), (y - cy) / (SIZE * 0.48));
          const radialFade = dist > 0.88 ? Math.max(0, 1 - (dist - 0.88) / 0.14) : 1;

          let alpha = 0;
          if (maxCh > 14) {
            alpha = Math.min(255, Math.max(0, ((maxCh - 12) / 36) * 255));
            if (lum > 40) alpha = 255;
          }
          data[i + 3] = Math.round(alpha * radialFade);
        }
      }
      octx.putImageData(imgData, 0, 0);
      offscreenRef.current = off;

      // Sample particles from the alpha-keyed image
      const particles: Particle[] = [];
      const STEP = 5; // dense fine cloud (~4,000-6,500 particles)
      for (let y = 0; y < SIZE; y += STEP) {
        for (let x = 0; x < SIZE; x += STEP) {
          const i = (y * SIZE + x) * 4;
          const a = data[i + 3];
          if (a < 32) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const distCenter = Math.hypot(x - cx, y - cy) / (SIZE * 0.45);
          const isCore = distCenter < 0.48;
          const seed = Math.random() * Math.PI * 2;
          const angle = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 1.4;
          const spread = (isCore ? 18 : 54) + Math.random() * 68;

          particles.push({
            ox: x,
            oy: y,
            x: x + Math.cos(angle) * spread * 0.35,
            y: y + Math.sin(angle) * spread * 0.35 - 12,
            vx: 0,
            vy: 0,
            r,
            g,
            b,
            a: a / 255,
            // Smaller outer particles, slightly larger core particles (per Saltmere notes)
            size: isCore ? 1.55 + Math.random() * 1.25 : 0.85 + Math.random() * 1.0,
            isCore,
            seed,
            driftX: Math.cos(angle) * spread + (Math.random() - 0.35) * 32,
            driftY: Math.sin(angle) * spread - 24 - Math.random() * 44,
          });
        }
      }

      particlesRef.current = particles;
      morphBurstRef.current = 1; // gentle particle reform entrance when switching artifact

      // Seed ambient floating silver/ice motes
      if (motesRef.current.length === 0) {
        motesRef.current = Array.from({ length: 34 }, () => ({
          x: Math.random() * SIZE,
          y: Math.random() * SIZE,
          vx: (Math.random() - 0.4) * 0.28,
          vy: -0.18 - Math.random() * 0.35,
          size: 0.9 + Math.random() * 1.7,
          alpha: 0.15 + Math.random() * 0.4,
          hue: Math.random() > 0.45 ? "165, 200, 255" : "235, 242, 255",
        }));
      }

      setLoaded(true);
    };

    let raf = 0;
    let t = 0;

    const render = () => {
      raf = requestAnimationFrame(render);
      t += 0.018;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, SIZE, SIZE);

      // Decay morph entrance burst
      if (morphBurstRef.current > 0.002) {
        morphBurstRef.current *= 0.93;
      } else {
        morphBurstRef.current = 0;
      }

      const targetDissolve = hoveredRef.current ? 1 : morphBurstRef.current;
      dissolveRef.current += (targetDissolve - dissolveRef.current) * 0.085;
      const d = dissolveRef.current;

      // Subtle atmospheric glow behind pedestal
      const glow = ctx.createRadialGradient(SIZE * 0.5, SIZE * 0.52, 20, SIZE * 0.5, SIZE * 0.52, SIZE * 0.46);
      glow.addColorStop(0, `rgba(130, 175, 255, ${0.14 + d * 0.14})`);
      glow.addColorStop(0.55, `rgba(75, 124, 243, ${0.04 + d * 0.06})`);
      glow.addColorStop(1, "rgba(5, 7, 11, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, SIZE, SIZE);

      // Draw crisp photorealistic sculpture fading out as dissolve approaches 1
      const off = offscreenRef.current;
      if (off && d < 0.94) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - d * 1.18);
        const bob = Math.sin(t * 0.85) * 3.5;
        ctx.drawImage(off, 0, bob, SIZE, SIZE);
        ctx.restore();
      }

      // Draw interactive particle cloud when hovered or morphing
      const particles = particlesRef.current;
      if (d > 0.015 && particles.length > 0) {
        const px = pointerRef.current.x;
        const py = pointerRef.current.y;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const swirlX = Math.sin(t * 1.3 + p.seed) * 14 * d;
          const swirlY = Math.cos(t * 1.1 + p.seed * 1.3) * 12 * d;

          const tx = p.ox + p.driftX * d + swirlX;
          const ty = p.oy + p.driftY * d + swirlY;

          // Cursor repulsion field
          let fx = (tx - p.x) * 0.11;
          let fy = (ty - p.y) * 0.11;

          if (hoveredRef.current) {
            const dx = p.x - px;
            const dy = p.y - py;
            const distSq = dx * dx + dy * dy;
            if (distSq < 9200 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / 96) * 2.8;
              fx += (dx / dist) * force;
              fy += (dy / dist) * force - 0.6;
            }
          }

          p.vx = (p.vx + fx) * 0.78;
          p.vy = (p.vy + fy) * 0.78;
          p.x += p.vx;
          p.y += p.vy;

          // Brighten particles into shimmering silver/ice mist as they disperse
          const shimmer = 0.65 + 0.35 * Math.sin(t * 3.2 + p.seed);
          const mix = d * 0.58;
          const cr = Math.min(255, Math.round(p.r + (228 - p.r) * mix));
          const cg = Math.min(255, Math.round(p.g + (238 - p.g) * mix));
          const cb = Math.min(255, Math.round(p.b + (255 - p.b) * mix));
          const alpha = Math.min(1, p.a * Math.min(1, d * 1.65) * shimmer);

          ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.85 + d * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Always render subtle floating ambient mist motes
      const motes = motesRef.current;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx + Math.sin(t + i) * 0.12;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = SIZE + 10;
          m.x = Math.random() * SIZE;
        }
        if (m.x < -10) m.x = SIZE + 10;
        if (m.x > SIZE + 10) m.x = -10;

        ctx.fillStyle = `rgba(${m.hue}, ${(m.alpha * (0.65 + d * 0.6)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [imageSrc]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 560 / rect.width;
    const scaleY = 560 / rect.height;
    pointerRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  return (
    <div className={`relative select-none ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label={alt}
        onPointerEnter={() => {
          hoveredRef.current = true;
        }}
        onPointerLeave={() => {
          hoveredRef.current = false;
          pointerRef.current = { x: -999, y: -999 };
        }}
        onPointerMove={handlePointerMove}
        className={`h-full w-full cursor-crosshair transition-opacity duration-700 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/45 px-3 py-1 font-mono text-[11px] tracking-wide text-slate-300/80 backdrop-blur-md">
        Hover sculpture to dissolve into particles
      </div>
    </div>
  );
}
