"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Users, ShieldCheck, Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { ParticleArtifact, type ArtifactPin } from "@/components/ParticleArtifact";
import { HeroHubPreview } from "@/components/HeroHubPreview";
import { RegisterModal } from "@/components/RegisterModal";
import { FDP_DAYS, FDP_INFO, HERO_ARTIFACTS } from "@/lib/fdp-data";

const KineticArmillary3D = dynamic(
  () => import("@/components/KineticArmillary3D").then((m) => m.KineticArmillary3D),
  { ssr: false }
);

const ARTIFACT_PINS: Record<string, ArtifactPin[]> = {
  bonsai: [
    { label: "Day 1 · 14 Dec · 18:00 IST", anchorX: 34, anchorY: 27, tagX: 16, tagY: 16, accent: true },
    { label: "Dr. Kumaran U. · Amrita", anchorX: 66, anchorY: 32, tagX: 84, tagY: 20 },
    { label: "Transformers & Multimodal AI", anchorX: 30, anchorY: 56, tagX: 15, tagY: 66 },
    { label: "Small Language Models", anchorX: 68, anchorY: 74, tagX: 84, tagY: 82 },
  ],
  astrolabe: [
    { label: "Day 2 · 15 Dec · Research AI", anchorX: 36, anchorY: 26, tagX: 16, tagY: 16, accent: true },
    { label: "Dr. T. Vijaya Kumar · BIT", anchorX: 67, anchorY: 32, tagX: 85, tagY: 22 },
    { label: "Consensus · NotebookLM · Zotero", anchorX: 31, anchorY: 58, tagX: 15, tagY: 68 },
    { label: "Verified academic synthesis", anchorX: 66, anchorY: 74, tagX: 83, tagY: 83 },
  ],
  gauge: [
    { label: "Day 3 · 16 Dec · RAG Systems", anchorX: 35, anchorY: 28, tagX: 16, tagY: 17, accent: true },
    { label: "Achuthananda M P · Akamai", anchorX: 66, anchorY: 32, tagX: 85, tagY: 21 },
    { label: "Chunking & Vector Retrieval", anchorX: 32, anchorY: 58, tagX: 15, tagY: 68 },
    { label: "Citation-grounded Q&A", anchorX: 67, anchorY: 73, tagX: 84, tagY: 82 },
  ],
  crane: [
    { label: "Day 4 · 17 Dec · Agentic AI", anchorX: 38, anchorY: 30, tagX: 17, tagY: 17, accent: true },
    { label: "Paneendra Mankale · Oracle", anchorX: 68, anchorY: 34, tagX: 85, tagY: 22 },
    { label: "LangGraph · CrewAI · AutoGen", anchorX: 32, anchorY: 58, tagX: 15, tagY: 68 },
    { label: "Bounded multi-agent loops", anchorX: 66, anchorY: 74, tagX: 83, tagY: 83 },
  ],
  compass: [
    { label: "Day 5 · 18 Dec · Responsible AI", anchorX: 35, anchorY: 28, tagX: 16, tagY: 17, accent: true },
    { label: "Rajesh Katta · Accenture MD", anchorX: 67, anchorY: 33, tagX: 85, tagY: 21 },
    { label: "Explainability · SHAP & LIME", anchorX: 32, anchorY: 58, tagX: 15, tagY: 68 },
    { label: "Governance & Physical AI", anchorX: 67, anchorY: 74, tagX: 84, tagY: 82 },
  ],
};

function getAutoStageForIstDate(): { stage: "armillary" | number; day: number } {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 5.5 * 3600000);
  const iso = `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(2, "0")}-${String(
    ist.getDate()
  ).padStart(2, "0")}`;

  const matched = HERO_ARTIFACTS.find((a) => a.isoDate === iso);
  if (matched) {
    return { stage: matched.day, day: matched.day };
  }
  return { stage: "armillary", day: 1 };
}

export default function HomePage() {
  const [registerOpen, setRegisterOpen] = useState(false);
  // "armillary" (flagship 3D kinetic 5-ring monument before Dec 14) OR 1..5 (auto-switches on 14–18 Dec!)
  const [heroStage, setHeroStage] = useState<"armillary" | number>("armillary");
  const [selectedDay, setSelectedDay] = useState(1);

  const activeArtifact =
    typeof heroStage === "number"
      ? HERO_ARTIFACTS.find((a) => a.day === heroStage) ?? HERO_ARTIFACTS[0]
      : HERO_ARTIFACTS[0];
  const currentDay = FDP_DAYS.find((d) => d.day === selectedDay) ?? FDP_DAYS[0];

  useEffect(() => {
    const auto = getAutoStageForIstDate();
    setHeroStage(auto.stage);
    setSelectedDay(auto.day);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("register") === "1") {
        setRegisterOpen(true);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#eef0f5]">
      <Navbar onOpenRegister={() => setRegisterOpen(true)} />

      {/* ── FULL-BLEED SCENE HERO (hero-backdrop.jpg in full glory + Rising Product Window) ── */}
      <section className="relative overflow-hidden border-b border-[#eef0f5]/[0.08] pt-20">
        {/* Actual atmospheric pine & midnight water photograph */}
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-top bg-no-repeat"
          style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
        />
        {/* Subtle reading-zone vignette on left + bottom blend into #0b0d12 */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 56% 62% at 24% 38%, rgba(11,13,18,0.68) 0%, rgba(11,13,18,0.18) 70%, transparent 100%), linear-gradient(180deg, rgba(11,13,18,0.28) 0%, rgba(11,13,18,0.12) 48%, rgba(11,13,18,0.86) 84%, #0b0d12 100%)",
          }}
        />

        {/* Upper Hero Split: Calm Headline on Left, Interactive Glyph/Sculpture on Right */}
        <div className="relative z-10 mx-auto max-w-6xl px-6 pb-10 pt-10 sm:px-8 lg:pb-14 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Optical Center — Zero badge clutter, two crisp actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <h1 className="heading-display text-[42px] text-[#eef0f5] sm:text-[58px] lg:text-[66px]">
                Beyond
                <br />
                Generative AI
              </h1>

              <p className="mt-5 max-w-[27rem] text-[17px] leading-[1.6] text-[#c3c9d6]">
                Five evenings of live architecture, retrieval-augmented systems, multi-agent
                workflows and research practice by NCET CSE (AI &amp; ML).
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="btn-primary h-11 px-5 text-[14px]"
                >
                  Register free
                </button>
                <Link
                  href="/hub"
                  className="btn-secondary inline-flex h-11 items-center gap-2 px-5 text-[14px] font-medium"
                >
                  Open faculty hub
                  <ArrowUpRight className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
                </Link>
              </div>
            </motion.div>

            {/* Right Signature Visual: Oversized 3D 5-Ring Armillary Monument + 5 Auto-Switching Day Sculptures */}
            <div className="flex flex-col items-center lg:col-span-7">
              <div className="relative h-[380px] w-full max-w-[440px] sm:h-[500px] sm:max-w-[540px] lg:h-[540px] lg:max-w-[580px]">
                {heroStage === "armillary" ? (
                  <KineticArmillary3D
                    onSelectDay={(day) => {
                      setHeroStage(day);
                      setSelectedDay(day);
                    }}
                    className="h-full w-full"
                  />
                ) : (
                  <ParticleArtifact
                    imageSrc={activeArtifact.image}
                    alt={activeArtifact.name}
                    pins={ARTIFACT_PINS[activeArtifact.id] ?? []}
                    className="h-full w-full"
                  />
                )}
              </div>

              {/* Quiet Monument + 5-Day Sculpture Switcher (Auto-switches on 14–18 Dec IST) */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1 rounded-[10px] border border-[#eef0f5]/[0.1] bg-[#0d1017]/88 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setHeroStage("armillary")}
                  className={`h-7 rounded-[7px] px-2.5 text-[12px] transition-colors duration-150 ${
                    heroStage === "armillary"
                      ? "bg-[#1c212e] font-medium text-[#eef0f5]"
                      : "text-[#a3a9b8] hover:text-[#eef0f5]"
                  }`}
                >
                  Horizon monument
                </button>
                {HERO_ARTIFACTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setHeroStage(item.day);
                      setSelectedDay(item.day);
                    }}
                    className={`h-7 rounded-[7px] px-2.5 font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                      heroStage === item.day
                        ? "bg-[#1c212e] font-medium text-[#eef0f5]"
                        : "text-[#a3a9b8] hover:text-[#eef0f5]"
                    }`}
                  >
                    Day {item.day}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Product Window Rising From Bottom Edge of the Misty Scene */}
        <div className="relative z-10 pt-2">
          <HeroHubPreview onOpenRegister={() => setRegisterOpen(true)} />
        </div>
      </section>

      {/* ── PARTICIPATING INSTITUTIONS & PROGRAMME FACTS ── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-12 text-[13px] text-[#767e91]">
          <span>Resource persons representing</span>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 font-medium text-[#a3a9b8]">
            <span>Oracle</span>
            <span>Accenture</span>
            <span>Akamai Technologies</span>
            <span>BIT Bengaluru</span>
            <span>Amrita Bengaluru</span>
            <span className="text-[#eef0f5]">NCET AIML</span>
          </div>
        </div>

        <div className="grid gap-8 border-y border-[#eef0f5]/[0.08] py-12 md:grid-cols-3">
          <div>
            <Clock className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              10 live guided hours
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Two evening hours each day from 6:00 to 8:00 PM IST: 35 minutes of concepts, 40
              minutes of live demonstrations, 20 minutes of activity and 15 minutes of Q&amp;A.
            </p>
          </div>
          <div>
            <Users className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              Open across engineering disciplines
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Designed for faculty members, research scholars and academic professionals across CSE,
              AIML, ISE, ECE, EEE and allied departments.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              80% verified attendance
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Daily check-ins in the Faculty hub are cross-verified against Microsoft Teams
              attendance exports across at least 4 of the 5 live evening sessions.
            </p>
          </div>
        </div>
      </section>

      {/* ── 5-DAY CURRICULUM BENTO (Edge-feathered studio specimens, varied grid rhythm) ── */}
      <section id="schedule" className="mx-auto max-w-6xl px-6 py-14 sm:px-8">
        <div className="max-w-xl">
          <p className="font-mono text-[12px] tabular-nums text-[#767e91]">
            Curriculum · 14–18 December 2026
          </p>
          <h2 className="heading-display mt-3 text-[32px] text-[#eef0f5] sm:text-[42px]">
            Five days from foundation models to trustworthy deployment
          </h2>
        </div>

        {/* Row 1: 7 / 5 asymmetric split */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="surface-card p-6 sm:p-7 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[12px] tabular-nums text-[#6a95e8]">
                  Day 1 · 14 Dec 2026
                </p>
                <h3 className="mt-1.5 text-[20px] font-medium text-[#eef0f5]">
                  {FDP_DAYS[0].theme}
                </h3>
                <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#a3a9b8]">
                  {FDP_DAYS[0].demonstration}
                </p>
              </div>
              <Link
                href="/hub"
                aria-label="Open Faculty hub"
                className="rounded-[8px] border border-[#eef0f5]/[0.08] p-2 text-[#a3a9b8] transition-colors duration-150 hover:border-[#eef0f5]/[0.16] hover:text-[#eef0f5]"
              >
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

            <div className="mt-6 grid items-center gap-6 sm:grid-cols-2">
              <div className="flex h-52 items-center justify-center">
                <img
                  src="/assets/hero-bonsai.jpg"
                  alt="Foundation models bonsai specimen"
                  className="specimen-mask h-full w-full object-contain"
                />
              </div>
              <div className="space-y-4">
                <div className="nebula-tile p-4">
                  <p className="text-[12px] text-[#767e91]">Resource person</p>
                  <p className="mt-1 text-[14px] font-medium text-[#eef0f5]">
                    {FDP_DAYS[0].speaker.name}
                  </p>
                  <p className="text-[13px] text-[#a3a9b8]">
                    {FDP_DAYS[0].speaker.role}, {FDP_DAYS[0].speaker.organization}
                  </p>
                </div>
                <ul className="space-y-2 text-[13px] text-[#a3a9b8]">
                  {FDP_DAYS[0].topics.slice(0, 3).map((t) => (
                    <li key={t} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#767e91]"
                        strokeWidth={1.5}
                      />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="surface-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
            <div>
              <p className="font-mono text-[12px] tabular-nums text-[#6a95e8]">
                Day 2 · 15 Dec 2026
              </p>
              <h3 className="mt-1.5 text-[20px] font-medium text-[#eef0f5]">
                {FDP_DAYS[1].shortTheme}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
                {FDP_DAYS[1].demonstration}
              </p>
              <div className="mt-5 flex h-44 items-center justify-center">
                <img
                  src="/assets/hero-astrolabe.jpg"
                  alt="Research astrolabe specimen"
                  className="specimen-mask h-full w-full object-contain"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#eef0f5]/[0.08] pt-4">
              <div>
                <p className="text-[14px] font-medium text-[#eef0f5]">{FDP_DAYS[1].speaker.name}</p>
                <p className="text-[13px] text-[#a3a9b8]">Professor &amp; Dean · BIT Bengaluru</p>
              </div>
              <span className="font-mono text-[12px] tabular-nums text-[#767e91]">15 Dec</span>
            </div>
          </div>
        </div>

        {/* Row 2: Days 3, 4, 5 */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[FDP_DAYS[2], FDP_DAYS[3], FDP_DAYS[4]].map((d, i) => {
            const imgs = [
              "/assets/bento-gauge.jpg",
              "/assets/hero-crane.jpg",
              "/assets/bento-compass.jpg",
            ];
            return (
              <div key={d.day} className="surface-card flex flex-col justify-between p-6">
                <div>
                  <p className="font-mono text-[12px] tabular-nums text-[#6a95e8]">
                    Day {d.day} · {d.date}
                  </p>
                  <h3 className="mt-1.5 text-[18px] font-medium text-[#eef0f5]">{d.shortTheme}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">{d.outcome}</p>
                  <div className="my-5 flex h-40 items-center justify-center">
                    <img
                      src={imgs[i]}
                      alt={d.theme}
                      className="specimen-mask h-full w-full object-contain"
                    />
                  </div>
                </div>
                <div className="border-t border-[#eef0f5]/[0.08] pt-4">
                  <p className="text-[14px] font-medium text-[#eef0f5]">{d.speaker.name}</p>
                  <p className="text-[13px] text-[#a3a9b8]">
                    {d.speaker.role} · {d.speaker.shortOrg}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── INTERACTIVE DAY DEEP-DIVE (Giant tabular numerals 01–05) ── */}
      <section id="speakers" className="mx-auto max-w-6xl px-6 py-24 sm:px-8">
        <p className="font-mono text-[12px] text-[#767e91]">Session syllabus</p>
        <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5] sm:text-[36px]">
          Inspect each evening in detail
        </h2>

        <div className="mt-8 flex flex-wrap items-baseline gap-x-10 gap-y-2 border-b border-[#eef0f5]/[0.08] pb-6">
          {FDP_DAYS.map((d) => {
            const active = d.day === selectedDay;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`heading-display font-mono text-[44px] tabular-nums transition-colors duration-150 sm:text-[64px] ${
                  active ? "text-[#6a95e8]" : "text-[#eef0f5]/15 hover:text-[#eef0f5]/45"
                }`}
              >
                0{d.day}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-[12px] tabular-nums text-[#767e91]">
              Day {currentDay.day} · {currentDay.date} · {FDP_INFO.time}
            </p>
            <h3 className="mt-2 text-[24px] font-medium text-[#eef0f5] sm:text-[28px]">
              {currentDay.theme}
            </h3>
            <p className="mt-4 text-[15px] leading-relaxed text-[#a3a9b8]">
              <span className="font-medium text-[#eef0f5]">Live demonstration:</span>{" "}
              {currentDay.demonstration}
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#a3a9b8]">
              <span className="font-medium text-[#eef0f5]">Learning outcome:</span>{" "}
              {currentDay.outcome}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {currentDay.topics.map((topic) => (
                <div
                  key={topic}
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#12151d] p-3.5 text-[13px] text-[#a3a9b8]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6a95e8]" strokeWidth={1.5} />
                  <span>{topic}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="surface-card p-6">
              <p className="text-[12px] text-[#767e91]">Resource person</p>
              <h4 className="mt-2 text-[20px] font-medium text-[#eef0f5]">
                {currentDay.speaker.name}
              </h4>
              <p className="mt-0.5 font-mono text-[12px] text-[#6a95e8]">
                {currentDay.speaker.credentials}
              </p>
              <p className="mt-2 text-[14px] text-[#eef0f5]">{currentDay.speaker.role}</p>
              <p className="text-[14px] text-[#a3a9b8]">
                {currentDay.speaker.organization}, {currentDay.speaker.location}
              </p>

              <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-5">
                <p className="text-[12px] text-[#767e91]">120-minute session cadence</p>
                <div className="mt-3 space-y-2.5">
                  {FDP_INFO.sessionFormat.map((s) => {
                    const isDemo = s.minutes === 40;
                    return (
                      <div key={s.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className={isDemo ? "font-medium text-[#eef0f5]" : "text-[#a3a9b8]"}>
                            {s.label}
                          </span>
                          <span className="font-mono tabular-nums text-[#eef0f5]">
                            {s.minutes}m
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[#1a1e29]">
                          <div
                            style={{ width: `${(s.minutes / 40) * 100}%` }}
                            className={`h-full rounded-full ${
                              isDemo ? "bg-[#e5884b]" : "bg-[#31384a]"
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ORGANISING COMMITTEE ── */}
      <section className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
        <div className="surface-card p-8 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-[12px] tabular-nums text-[#767e91]">
                Deadline · 12 Dec 2026, 5:00 PM
              </p>
              <h3 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                One workspace for all five evenings
              </h3>
              <p className="mt-4 text-[14px] leading-relaxed text-[#a3a9b8]">
                Registered participants use the Faculty hub for Microsoft Teams links, coordinator
                broadcasts, speaker Q&amp;A, daily 4-digit attendance check-in and guided evening
                reflections.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="btn-primary h-10 px-5 text-[13px]"
                >
                  Register free
                </button>
                <Link
                  href="/poster"
                  className="btn-secondary inline-flex h-10 items-center px-5 text-[13px] font-medium"
                >
                  Official brochure
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-[12px] text-[#767e91]">
                Organising committee · NCET Bengaluru
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {FDP_INFO.committee.map((m) => (
                  <div key={m.role} className="nebula-tile px-4 py-3.5">
                    <p className="text-[12px] text-[#767e91]">{m.role}</p>
                    <p className="mt-0.5 text-[14px] font-medium text-[#eef0f5]">{m.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HORIZON MONOLITH FOOTER OVER MOONLIT OCEAN WAVES ── */}
      <footer className="relative mt-16 overflow-hidden border-t border-[#eef0f5]/[0.08]">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-bottom bg-no-repeat"
          style={{ backgroundImage: "url('/assets/footer-waves.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0d12] via-transparent to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6 pb-8 pt-16 sm:px-8">
          <div className="grid gap-10 pb-12 text-[13px] text-[#a3a9b8] md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#eef0f5]">
                <BrandLogo size={20} />
                Department of CSE (AI &amp; ML), NCET
              </div>
              <p className="mt-2.5 max-w-sm leading-relaxed text-[#a3a9b8]">
                Nagarjuna College of Engineering and Technology, Bengaluru (An Autonomous Institute
                under VTU). Five-day online FDP, 14–18 December 2026.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="font-mono text-[12px] text-[#767e91]">Platform</p>
              <div className="flex flex-col gap-2">
                <Link href="/hub" className="transition-colors hover:text-[#eef0f5]">
                  Faculty hub
                </Link>
                <Link href="/poster" className="transition-colors hover:text-[#eef0f5]">
                  Official brochure
                </Link>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-[12px] text-[#767e91]">Queries</p>
              <p className="text-[#eef0f5]">Prof. Shivalila</p>
              <p className="font-mono text-[12px] tabular-nums">9008445844</p>
              <p className="font-mono text-[12px]">shivalila@ncetmail.com</p>
            </div>
          </div>

          {/* Monolith wordmark emerging from the misty sea horizon */}
          <div className="select-none overflow-hidden pt-4 text-center">
            <p className="horizon-wordmark heading-display text-[16vw] text-[#eef0f5] sm:text-[14vw] lg:text-[156px]">
              Beyond AI
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#a3a9b8]/80">
            <span>© 2026 NCET Department of CSE (AI &amp; ML)</span>
            <span className="font-mono tabular-nums">14–18 Dec 2026 · 6:00–8:00 PM IST</span>
          </div>
        </div>
      </footer>

      <RegisterModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
    </div>
  );
}
