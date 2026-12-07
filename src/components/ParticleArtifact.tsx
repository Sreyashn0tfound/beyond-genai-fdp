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
  light: number;
  size: number;
  seed: number;
  driftX: number;
  driftY: number;
}

interface GlyphCell {
  gx: number;
  gy: number;
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  light: number;
  r: number;
  g: number;
  b: number;
  seed: number;
  driftX: number;
  driftY: number;
}

export interface ArtifactPin {
  label: string;
  anchorX: number; // 0-100%
  anchorY: number; // 0-100%
  tagX: number; // 0-100%
  tagY: number; // 0-100%
  accent?: boolean;
}

interface ParticleArtifactProps {
  imageSrc: string;
  alt: string;
  mode?: "sculpture" | "glyphs";
  pins?: ArtifactPin[];
  className?: string;
}

const GLYPH_CHARS = " .·:/<>+{}=▪";

/**
 * Dual-mode interactive hero specimen:
 * - "sculpture": Studio-lit photorealistic render on the misty water that disperses into
 *   thousands of wind-drifting micro-particles on cursor hover.
 * - "glyphs": Draws the exact specimen out of living AI/code monospace glyphs (unslop effects.md
 *   offscreen atlas technique, zero per-frame getImageData) and ALSO disperses on cursor hover.
 * - Optional pinned leader-line callouts anchored directly to the specimen silhouette.
 */
export function ParticleArtifact({
  imageSrc,
  alt,
  mode = "sculpture",
  pins = [],
  className = "",
}: ParticleArtifactProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const glyphAtlasRef = useRef<HTMLCanvasElement | null>(null);
  const glyphTintRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const glyphCellsRef = useRef<GlyphCell[]>([]);
  const hoveredRef = useRef(false);
  const dissolveRef = useRef(0);
  const morphBurstRef = useRef(0);
  const modeRef = useRef(mode);
  const pointerRef = useRef({ x: -999, y: -999 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
    morphBurstRef.current = Math.max(morphBurstRef.current, 0.55);
  }, [mode]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const SIZE = 540;
    const CELL = 8;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;

    // Pre-bake monospace glyph atlas once (per unslop/references/effects.md)
    const atlas = document.createElement("canvas");
    atlas.width = CELL * GLYPH_CHARS.length;
    atlas.height = CELL;
    const actx = atlas.getContext("2d");
    if (actx) {
      actx.font = `500 ${CELL + 1}px "IBM Plex Mono", monospace`;
      actx.textAlign = "center";
      actx.textBaseline = "middle";
      actx.fillStyle = "#ffffff";
      [...GLYPH_CHARS].forEach((ch, idx) => {
        actx.fillText(ch, idx * CELL + CELL / 2, CELL / 2);
      });
    }
    glyphAtlasRef.current = atlas;

    const tintCanvas = document.createElement("canvas");
    tintCanvas.width = CELL;
    tintCanvas.height = CELL;
    glyphTintRef.current = tintCanvas;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;

    img.onload = () => {
      if (cancelled) return;

      const off = document.createElement("canvas");
      off.width = SIZE;
      off.height = SIZE;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const pad = 26;
      octx.clearRect(0, 0, SIZE, SIZE);
      octx.drawImage(img, pad, pad, SIZE - pad * 2, SIZE - pad * 2);

      const imgData = octx.getImageData(0, 0, SIZE, SIZE);
      const data = imgData.data;

      const cx = SIZE / 2;
      const cy = SIZE / 2;
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const i = (y * SIZE + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          const maxCh = Math.max(r, g, b);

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

      // Sample fine particles once
      const particles: Particle[] = [];
      const STEP = 5;
      for (let y = 0; y < SIZE; y += STEP) {
        for (let x = 0; x < SIZE; x += STEP) {
          const i = (y * SIZE + x) * 4;
          const a = data[i + 3];
          if (a < 34) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          const distCenter = Math.hypot(x - cx, y - cy) / (SIZE * 0.45);
          const isCore = distCenter < 0.48;
          const seed = Math.random() * Math.PI * 2;
          const angle = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 1.3;
          const spread = (isCore ? 20 : 56) + Math.random() * 64;

          particles.push({
            ox: x,
            oy: y,
            x: x + Math.cos(angle) * spread * 0.3,
            y: y + Math.sin(angle) * spread * 0.3 - 10,
            vx: 0,
            vy: 0,
            r,
            g,
            b,
            a: a / 255,
            light,
            size: isCore ? 1.5 + Math.random() * 1.15 : 0.85 + Math.random() * 0.95,
            seed,
            driftX: Math.cos(angle) * spread + (Math.random() - 0.35) * 28,
            driftY: Math.sin(angle) * spread - 22 - Math.random() * 40,
          });
        }
      }
      particlesRef.current = particles;

      // Sample 8px glyph grid once for Glyph Matrix mode
      const cells: GlyphCell[] = [];
      const cols = Math.floor(SIZE / CELL);
      const rows = Math.floor(SIZE / CELL);
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const px = gx * CELL + Math.floor(CELL / 2);
          const py = gy * CELL + Math.floor(CELL / 2);
          const i = (py * SIZE + px) * 4;
          const a = data[i + 3];
          if (a < 38) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          if (light < 0.055) continue;

          const seed = Math.random() * Math.PI * 2;
          const angle = Math.atan2(py - cy, px - cx) + (Math.random() - 0.5) * 1.1;
          const spread = 26 + Math.random() * 58;

          cells.push({
            gx,
            gy,
            ox: gx * CELL,
            oy: gy * CELL,
            x: gx * CELL,
            y: gy * CELL,
            vx: 0,
            vy: 0,
            light,
            r: Math.min(255, Math.round(r * 1.18 + 24)),
            g: Math.min(255, Math.round(g * 1.18 + 28)),
            b: Math.min(255, Math.round(b * 1.2 + 34)),
            seed,
            driftX: Math.cos(angle) * spread,
            driftY: Math.sin(angle) * spread - 18,
          });
        }
      }
      glyphCellsRef.current = cells;
      morphBurstRef.current = 0.85;
      setLoaded(true);
    };

    let raf = 0;
    let t = 0;
    let glyphTick = 0;
    let visible = true;

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (!visible) return;

      t += 0.017;
      glyphTick = Math.floor(now / 110); // ~9 fps subtle glyph shimmer per unslop effects.md

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, SIZE, SIZE);

      if (morphBurstRef.current > 0.002) {
        morphBurstRef.current *= 0.93;
      } else {
        morphBurstRef.current = 0;
      }

      const targetDissolve = hoveredRef.current ? 1 : morphBurstRef.current;
      dissolveRef.current += (targetDissolve - dissolveRef.current) * 0.085;
      const d = dissolveRef.current;
      const isGlyphMode = modeRef.current === "glyphs";

      if (isGlyphMode) {
        // Draw living code-glyph matrix
        const cells = glyphCellsRef.current;
        const gAtlas = glyphAtlasRef.current;
        const gTint = glyphTintRef.current;
        const tctx = gTint?.getContext("2d");

        if (gAtlas && gTint && tctx && cells.length > 0) {
          const px = pointerRef.current.x;
          const py = pointerRef.current.y;

          for (let i = 0; i < cells.length; i++) {
            const c = cells[i];
            const swirlX = Math.sin(t * 1.2 + c.seed) * 10 * d;
            const swirlY = Math.cos(t * 1.05 + c.seed) * 9 * d;
            const tx = c.ox + c.driftX * d + swirlX;
            const ty = c.oy + c.driftY * d + swirlY;

            let fx = (tx - c.x) * 0.13;
            let fy = (ty - c.y) * 0.13;

            if (hoveredRef.current) {
              const dx = c.x - px;
              const dy = c.y - py;
              const distSq = dx * dx + dy * dy;
              if (distSq < 8400 && distSq > 1) {
                const dist = Math.sqrt(distSq);
                const force = (1 - dist / 92) * 3.1;
                fx += (dx / dist) * force;
                fy += (dy / dist) * force - 0.5;
              }
            }

            c.vx = (c.vx + fx) * 0.76;
            c.vy = (c.vy + fy) * 0.76;
            c.x += c.vx;
            c.y += c.vy;

            const jitter = Math.sin(c.seed * 999 + glyphTick) > 0.91 ? 1 : 0;
            const pick = Math.min(
              GLYPH_CHARS.length - 1,
              Math.max(1, Math.floor(c.light * GLYPH_CHARS.length) + jitter)
            );

            tctx.globalCompositeOperation = "copy";
            tctx.drawImage(gAtlas, pick * CELL, 0, CELL, CELL, 0, 0, CELL, CELL);
            tctx.globalCompositeOperation = "source-in";
            tctx.fillStyle = `rgb(${c.r},${c.g},${c.b})`;
            tctx.fillRect(0, 0, CELL, CELL);

            ctx.drawImage(gTint, Math.round(c.x), Math.round(c.y));
          }
        }
      } else {
        // Photorealistic studio sculpture + particle dissolve
        const off = offscreenRef.current;
        if (off && d < 0.94) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - d * 1.18);
          ctx.drawImage(off, 0, 0, SIZE, SIZE);
          ctx.restore();
        }

        const particles = particlesRef.current;
        if (d > 0.015 && particles.length > 0) {
          const px = pointerRef.current.x;
          const py = pointerRef.current.y;

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const swirlX = Math.sin(t * 1.25 + p.seed) * 13 * d;
            const swirlY = Math.cos(t * 1.05 + p.seed * 1.3) * 11 * d;

            const tx = p.ox + p.driftX * d + swirlX;
            const ty = p.oy + p.driftY * d + swirlY;

            let fx = (tx - p.x) * 0.11;
            let fy = (ty - p.y) * 0.11;

            if (hoveredRef.current) {
              const dx = p.x - px;
              const dy = p.y - py;
              const distSq = dx * dx + dy * dy;
              if (distSq < 9000 && distSq > 1) {
                const dist = Math.sqrt(distSq);
                const force = (1 - dist / 95) * 2.8;
                fx += (dx / dist) * force;
                fy += (dy / dist) * force - 0.55;
              }
            }

            p.vx = (p.vx + fx) * 0.78;
            p.vy = (p.vy + fy) * 0.78;
            p.x += p.vx;
            p.y += p.vy;

            const shimmer = 0.7 + 0.3 * Math.sin(t * 3.0 + p.seed);
            const mix = d * 0.55;
            const cr = Math.min(255, Math.round(p.r + (228 - p.r) * mix));
            const cg = Math.min(255, Math.round(p.g + (236 - p.g) * mix));
            const cb = Math.min(255, Math.round(p.b + (252 - p.b) * mix));
            const alpha = Math.min(1, p.a * Math.min(1, d * 1.65) * shimmer);

            ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.85 + d * 0.32), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelled = true;
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [imageSrc]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 540 / rect.width;
    const scaleY = 540 / rect.height;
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
        className={`h-full w-full cursor-crosshair transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Pinned Technical Leader-Line Callouts (inspired by unslop-hero-after) */}
      {loaded && pins.length > 0 && (
        <div className="pointer-events-none absolute inset-0 hidden sm:block">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {pins.map((pin) => (
              <g key={pin.label}>
                <line
                  x1={pin.anchorX}
                  y1={pin.anchorY}
                  x2={pin.tagX}
                  y2={pin.tagY}
                  stroke={pin.accent ? "rgba(76, 195, 138, 0.7)" : "rgba(238, 240, 245, 0.32)"}
                  strokeWidth="0.32"
                />
                <rect
                  x={pin.anchorX - 0.7}
                  y={pin.anchorY - 0.7}
                  width="1.4"
                  height="1.4"
                  fill={pin.accent ? "#4cc38a" : "#eef0f5"}
                />
              </g>
            ))}
          </svg>

          {pins.map((pin) => (
            <div
              key={pin.label}
              style={{ left: `${pin.tagX}%`, top: `${pin.tagY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[6px] px-2.5 py-1 font-mono text-[11px] tabular-nums shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${
                pin.accent
                  ? "bg-[#4cc38a] font-medium text-[#07150e]"
                  : "border border-[#eef0f5]/[0.14] bg-[#12151d]/92 text-[#eef0f5]"
              }`}
            >
              {pin.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
