"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FDP_DAYS } from "@/lib/fdp-data";

interface KineticArmillary3DProps {
  onSelectDay?: (day: number) => void;
  className?: string;
}

const PIN_LAYOUT: {
  day: number;
  shortLabel: string;
  subLabel: string;
  tagX: number;
  tagY: number;
}[] = [
  { day: 1, shortLabel: "Day 1 · 14 Dec", subLabel: "Dr. Kumaran U.", tagX: 14, tagY: 16 },
  { day: 2, shortLabel: "Day 2 · 15 Dec", subLabel: "Dr. T. Vijaya Kumar", tagX: 86, tagY: 18 },
  { day: 3, shortLabel: "Day 3 · 16 Dec", subLabel: "Achuthananda M P", tagX: 12, tagY: 52 },
  { day: 4, shortLabel: "Day 4 · 17 Dec", subLabel: "Paneendra Mankale", tagX: 88, tagY: 54 },
  { day: 5, shortLabel: "Day 5 · 18 Dec", subLabel: "Rajesh Katta", tagX: 84, tagY: 84 },
];

export function KineticArmillary3D({ onSelectDay, className = "" }: KineticArmillary3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const dotRefs = useRef<(SVGRectElement | null)[]>([]);
  const focusedDayRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [focusedDay, setFocusedDay] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<string>("14–18 Dec 2026 · 6:00 PM IST");

  useEffect(() => {
    focusedDayRef.current = focusedDay;
  }, [focusedDay]);

  // Live countdown to 14 Dec 2026, 18:00 IST
  useEffect(() => {
    const target = new Date("2026-12-14T18:00:00+05:30").getTime();
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdown("Live · 14–18 Dec 2026 · 18:00 IST");
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hrs = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      setCountdown(`T-${days}d ${hrs}h ${mins}m · 14 Dec, 18:00 IST`);
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.35, 9.6);
    camera.lookAt(0, -0.05, 0);

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 540;
      const h = container.clientHeight || 540;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Studio & Coastal Moonlight Lighting
    const warmKey = new THREE.DirectionalLight(0xffe6c2, 2.5);
    warmKey.position.set(5, 6, 6);
    scene.add(warmKey);

    const coolMoonRim = new THREE.DirectionalLight(0x88b2ff, 2.2);
    coolMoonRim.position.set(-6, 4, -4);
    scene.add(coolMoonRim);

    const bottomBounce = new THREE.DirectionalLight(0x364a6e, 0.9);
    bottomBounce.position.set(0, -5, 3);
    scene.add(bottomBounce);

    const coreGlowLight = new THREE.PointLight(0xe59a4b, 2.4, 7, 1.6);
    coreGlowLight.position.set(0, 0.15, 0);
    scene.add(coreGlowLight);

    // Physical Observatory Materials (no neon — real brushed brass, dark titanium, gunmetal, amber bronze)
    const darkTitanium = new THREE.MeshStandardMaterial({
      color: 0x1c212c,
      metalness: 0.88,
      roughness: 0.28,
    });

    const gunmetal = new THREE.MeshStandardMaterial({
      color: 0x2a3140,
      metalness: 0.85,
      roughness: 0.34,
    });

    const brushedBrass = new THREE.MeshStandardMaterial({
      color: 0xc89b54,
      metalness: 0.92,
      roughness: 0.22,
    });

    const highlightBrass = new THREE.MeshStandardMaterial({
      color: 0xf0c274,
      emissive: 0x3b2408,
      emissiveIntensity: 0.55,
      metalness: 0.94,
      roughness: 0.16,
    });

    const warmCopperCore = new THREE.MeshStandardMaterial({
      color: 0xe5954b,
      emissive: 0x5c2808,
      emissiveIntensity: 0.65,
      metalness: 0.78,
      roughness: 0.2,
    });

    // Root Monument Assembly
    const monument = new THREE.Group();
    monument.position.y = 0.12;
    scene.add(monument);

    // 1. Heavy Observatory Pedestal Base & Meridian Yoke Cradle
    const baseGroup = new THREE.Group();
    baseGroup.position.y = -2.55;

    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.42, 0.22, 48),
      darkTitanium
    );
    baseGroup.add(basePlinth);

    const baseBrassTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.026, 16, 64),
      brushedBrass
    );
    baseBrassTrim.rotation.x = Math.PI / 2;
    baseBrassTrim.position.y = 0.11;
    baseGroup.add(baseBrassTrim);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.44, 32), gunmetal);
    stem.position.y = 0.31;
    baseGroup.add(stem);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 32), brushedBrass);
    collar.position.y = 0.5;
    baseGroup.add(collar);

    monument.add(baseGroup);

    // Outer Semi-Circular Cradle Arc supporting the tilted Armillary Sphere
    const cradleArc = new THREE.Mesh(
      new THREE.TorusGeometry(2.52, 0.055, 20, 96, Math.PI * 1.18),
      darkTitanium
    );
    cradleArc.rotation.z = Math.PI * 0.91;
    cradleArc.position.y = 0.15;
    monument.add(cradleArc);

    const cradleBrassInlay = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.016, 12, 96, Math.PI * 1.16),
      brushedBrass
    );
    cradleBrassInlay.rotation.z = Math.PI * 0.92;
    cradleBrassInlay.position.y = 0.15;
    monument.add(cradleBrassInlay);

    // Tilted Equatorial Sphere Assembly (23.5 deg axial tilt)
    const sphereGroup = new THREE.Group();
    sphereGroup.position.y = 0.15;
    sphereGroup.rotation.z = -0.38; // ~22 degrees
    monument.add(sphereGroup);

    // Polar Spindle Shaft piercing all rings
    const spindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 4.92, 20),
      brushedBrass
    );
    sphereGroup.add(spindle);

    // North & South Finial Caps on Spindle
    const finialGeo = new THREE.ConeGeometry(0.075, 0.22, 16);
    const northFinial = new THREE.Mesh(finialGeo, brushedBrass);
    northFinial.position.y = 2.52;
    sphereGroup.add(northFinial);

    const southFinial = new THREE.Mesh(finialGeo, brushedBrass);
    southFinial.rotation.x = Math.PI;
    southFinial.position.y = -2.52;
    sphereGroup.add(southFinial);

    // Outer Fixed Graduated Meridian Ring with 72 Machined Degree Ticks
    const outerMeridian = new THREE.Group();
    const meridianBand = new THREE.Mesh(
      new THREE.TorusGeometry(2.32, 0.042, 18, 112),
      gunmetal
    );
    outerMeridian.add(meridianBand);

    const tickGeo = new THREE.BoxGeometry(0.018, 0.085, 0.024);
    const majorTickGeo = new THREE.BoxGeometry(0.028, 0.145, 0.036);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const tick = new THREE.Mesh(
        isMajor ? majorTickGeo : tickGeo,
        isMajor ? brushedBrass : darkTitanium
      );
      tick.position.set(Math.cos(a) * 2.32, Math.sin(a) * 2.32, 0);
      tick.rotation.z = a + Math.PI / 2;
      outerMeridian.add(tick);
    }
    sphereGroup.add(outerMeridian);

    // 2. Five Concentric Counter-Rotating Gimbal Rings (Days 1–5)
    const ringSpecs = [
      { day: 1, radius: 2.06, tube: 0.044, primaryBrass: false, speedX: 0.22, speedY: 0.34, nodeAngle: 2.35 },
      { day: 2, radius: 1.80, tube: 0.040, primaryBrass: true, speedX: -0.28, speedY: 0.24, nodeAngle: 0.62 },
      { day: 3, radius: 1.54, tube: 0.038, primaryBrass: false, speedX: 0.31, speedY: -0.29, nodeAngle: 3.35 },
      { day: 4, radius: 1.28, tube: 0.036, primaryBrass: true, speedX: -0.24, speedY: -0.36, nodeAngle: -0.35 },
      { day: 5, radius: 1.02, tube: 0.034, primaryBrass: false, speedX: 0.38, speedY: 0.27, nodeAngle: -0.95 },
    ];

    const ringObjs: {
      day: number;
      group: THREE.Group;
      mainMesh: THREE.Mesh;
      trimMesh: THREE.Mesh;
      nodeMesh: THREE.Mesh;
      baseMat: THREE.Material;
      speedX: number;
      speedY: number;
    }[] = [];

    ringSpecs.forEach((spec, idx) => {
      const g = new THREE.Group();
      // Initial distinct gimbal orientations so all 5 rings form a rich 3D volume immediately
      g.rotation.set(0.42 * (idx + 1), 0.65 * idx, 0.22 * idx);

      const baseMat = spec.primaryBrass ? brushedBrass : darkTitanium;
      const trimMat = spec.primaryBrass ? gunmetal : brushedBrass;

      const mainMesh = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius, spec.tube, 20, 96),
        baseMat
      );
      g.add(mainMesh);

      // Precision Chamfered Inner Rim
      const trimMesh = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius - spec.tube * 1.15, 0.012, 12, 96),
        trimMat
      );
      g.add(trimMesh);

      // Opposite Gimbal Pivot Pins
      const pinGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.16, 12);
      const pinA = new THREE.Mesh(pinGeo, brushedBrass);
      pinA.position.set(0, spec.radius, 0);
      g.add(pinA);

      const pinB = new THREE.Mesh(pinGeo, brushedBrass);
      pinB.position.set(0, -spec.radius, 0);
      g.add(pinB);

      // Engraved Day Beacon Node (tracked in 3D space for live callout leader lines!)
      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(
        Math.cos(spec.nodeAngle) * spec.radius,
        Math.sin(spec.nodeAngle) * spec.radius,
        0
      );

      const nodeMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 1), brushedBrass);
      nodeGroup.add(nodeMesh);

      const nodeHaloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.012, 10, 32),
        brushedBrass
      );
      nodeGroup.add(nodeHaloRing);
      g.add(nodeGroup);

      sphereGroup.add(g);
      ringObjs.push({
        day: spec.day,
        group: g,
        mainMesh,
        trimMesh,
        nodeMesh,
        baseMat,
        speedX: spec.speedX,
        speedY: spec.speedY,
      });
    });

    // 3. Central Faceted Horizon Core & Delicate Geodesic Cage
    const coreGroup = new THREE.Group();
    const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), warmCopperCore);
    coreGroup.add(innerCore);

    const coreCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.58, 1),
      new THREE.MeshStandardMaterial({
        color: 0xc89b54,
        metalness: 0.9,
        roughness: 0.25,
        wireframe: true,
      })
    );
    coreGroup.add(coreCage);

    const coreEquator = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.018, 14, 64),
      brushedBrass
    );
    coreEquator.rotation.x = Math.PI / 2;
    coreGroup.add(coreEquator);
    sphereGroup.add(coreGroup);

    // 4. Subtle 3D Orbital Brass Dust Motes
    const moteCount = 75;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const r = 2.6 + Math.random() * 1.15;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      motePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      motePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.85;
      motePositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xd8b47c,
      size: 0.032,
      transparent: true,
      opacity: 0.5,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    monument.add(motes);

    // Pointer Tilt & Drag Interaction
    let targetRotX = 0.08;
    let targetRotY = -0.18;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let isDragging = false;
    let lastClientX = 0;
    let lastClientY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = nx * 0.34;
      targetRotX = ny * 0.22;

      if (isDragging) {
        dragOffsetY += (e.clientX - lastClientX) * 0.007;
        dragOffsetX += (e.clientY - lastClientY) * 0.005;
        dragOffsetX = Math.max(-0.6, Math.min(0.6, dragOffsetX));
        lastClientX = e.clientX;
        lastClientY = e.clientY;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let visible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const worldVec = new THREE.Vector3();
    let raf = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (!visible) return;

      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const focused = focusedDayRef.current;
      const speedScale = focused ? 0.28 : 1.0;

      // Counter-rotate all 5 concentric gimbal rings smoothly
      for (const r of ringObjs) {
        r.group.rotation.x += r.speedX * dt * speedScale;
        r.group.rotation.y += r.speedY * dt * speedScale;

        const isFocused = focused === r.day;
        r.mainMesh.material = isFocused ? highlightBrass : r.baseMat;
        r.nodeMesh.material = isFocused ? highlightBrass : brushedBrass;
        const targetNodeScale = isFocused ? 1.55 : 1.0;
        r.nodeMesh.scale.lerp(
          new THREE.Vector3(targetNodeScale, targetNodeScale, targetNodeScale),
          0.12
        );
      }

      innerCore.rotation.y += dt * 0.55;
      innerCore.rotation.x += dt * 0.32;
      coreCage.rotation.y -= dt * 0.35;
      motes.rotation.y += dt * 0.06;

      // Damped spring parallax on the entire monument
      const goalY = targetRotY + dragOffsetY;
      const goalX = targetRotX + dragOffsetX;
      monument.rotation.y += (goalY - monument.rotation.y) * 0.075;
      monument.rotation.x += (goalX - monument.rotation.x) * 0.075;

      renderer.render(scene, camera);

      // Update live 3D-to-2D SVG leader lines directly in DOM (zero React re-renders per frame!)
      for (let i = 0; i < ringObjs.length; i++) {
        const r = ringObjs[i];
        r.nodeMesh.getWorldPosition(worldVec);
        worldVec.project(camera);
        const sx = Math.max(8, Math.min(92, (worldVec.x * 0.5 + 0.5) * 100));
        const sy = Math.max(8, Math.min(92, (-worldVec.y * 0.5 + 0.5) * 100));

        const lineEl = lineRefs.current[i];
        const dotEl = dotRefs.current[i];
        if (lineEl) {
          lineEl.setAttribute("x1", sx.toFixed(2));
          lineEl.setAttribute("y1", sy.toFixed(2));
        }
        if (dotEl) {
          dotEl.setAttribute("x", (sx - 0.65).toFixed(2));
          dotEl.setAttribute("y", (sy - 0.65).toFixed(2));
        }
      }
    };

    setReady(true);
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const focusedDayInfo = focusedDay ? FDP_DAYS.find((d) => d.day === focusedDay) : null;

  return (
    <div
      ref={containerRef}
      className={`relative select-none ${className}`}
      onPointerLeave={() => setFocusedDay(null)}
    >
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D five-ring observatory armillary monument"
        className={`h-full w-full cursor-grab active:cursor-grabbing transition-opacity duration-500 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Live 3D-Tracked Leader Lines & 5 Evening Ring Callouts */}
      {ready && (
        <div className="pointer-events-none absolute inset-0 hidden sm:block">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {PIN_LAYOUT.map((pin, idx) => {
              const active = focusedDay === pin.day;
              return (
                <g key={pin.day}>
                  <line
                    ref={(el) => {
                      lineRefs.current[idx] = el;
                    }}
                    x1="50"
                    y1="50"
                    x2={pin.tagX}
                    y2={pin.tagY}
                    stroke={
                      active ? "rgba(229, 154, 75, 0.85)" : "rgba(238, 240, 245, 0.24)"
                    }
                    strokeWidth={active ? "0.42" : "0.28"}
                  />
                  <rect
                    ref={(el) => {
                      dotRefs.current[idx] = el;
                    }}
                    x="49.35"
                    y="49.35"
                    width="1.3"
                    height="1.3"
                    fill={active ? "#e59a4b" : "#eef0f5"}
                  />
                </g>
              );
            })}
          </svg>

          {PIN_LAYOUT.map((pin) => {
            const active = focusedDay === pin.day;
            return (
              <button
                key={pin.day}
                type="button"
                onPointerEnter={() => setFocusedDay(pin.day)}
                onClick={() => onSelectDay?.(pin.day)}
                style={{ left: `${pin.tagX}%`, top: `${pin.tagY}%` }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[8px] border px-2.5 py-1.5 text-left transition-colors duration-150 ${
                  active
                    ? "border-[#e59a4b]/60 bg-[#181510]/95 text-[#eef0f5]"
                    : "border-[#eef0f5]/[0.12] bg-[#0e1118]/90 text-[#eef0f5] hover:border-[#eef0f5]/[0.24]"
                }`}
              >
                <span className="block font-mono text-[10px] tabular-nums text-[#e59a4b]">
                  {pin.shortLabel}
                </span>
                <span className="block text-[11px] font-medium text-[#eef0f5]">
                  {pin.subLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle Bottom Telemetry Readout Bar on the Monument */}
      <div className="pointer-events-none absolute inset-x-4 bottom-1 flex justify-center">
        <div className="rounded-[8px] border border-[#eef0f5]/[0.1] bg-[#0b0d14]/88 px-3.5 py-1.5 font-mono text-[11px] tabular-nums text-[#a3a9b8] backdrop-blur-md">
          {focusedDayInfo ? (
            <span>
              <span className="text-[#e59a4b]">Ring {focusedDayInfo.day}</span> ·{" "}
              <span className="text-[#eef0f5]">{focusedDayInfo.shortTheme}</span> ·{" "}
              {focusedDayInfo.speaker.shortOrg}
            </span>
          ) : (
            <span>{countdown} · Drag to inspect 5-ring armillary</span>
          )}
        </div>
      </div>
    </div>
  );
}
