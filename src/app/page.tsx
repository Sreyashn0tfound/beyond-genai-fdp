"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Award,
  Radio,
  Users,
  BookOpen,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { ParticleArtifact } from "@/components/ParticleArtifact";
import { RegisterModal } from "@/components/RegisterModal";
import { FDP_DAYS, FDP_INFO, HERO_ARTIFACTS } from "@/lib/fdp-data";

function useCountdown(targetIso: string) {
  const [left, setLeft] = useState({ days: 9, hours: 7, mins: 30 });
  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      setLeft({ days, hours, mins });
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [targetIso]);
  return left;
}

export default function HomePage() {
  const [registerOpen, setRegisterOpen] = useState(false);
  const [artifactIdx, setArtifactIdx] = useState(0);
  const [selectedDay, setSelectedDay] = useState(1);
  const countdown = useCountdown(FDP_INFO.startIso);

  const activeArtifact = HERO_ARTIFACTS[artifactIdx];
  const currentDay = FDP_DAYS.find((d) => d.day === selectedDay) ?? FDP_DAYS[0];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("register") === "1") {
        setRegisterOpen(true);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#060910] text-[#edf1f7]">
      <Navbar onOpenRegister={() => setRegisterOpen(true)} />

      {/* ── HERO SECTION ── */}
      <section className="relative overflow-hidden pt-20">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat opacity-80"
          style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
        />
        <div className="god-rays pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060910]/55 via-transparent to-[#060910]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#060910] via-[#060910]/85 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-14 sm:px-10 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="z-10 lg:col-span-5"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#bcd1f5]/15 bg-[#060910]/45 px-3.5 py-1 font-mono text-[11px] tracking-wide text-[#a6c1ee] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8cb5ff]" />
                FIVE-DAY ONLINE FDP · 14–18 DEC 2026
              </div>

              <h1 className="heading-saltmere text-[44px] text-[#f4f7fc] sm:text-[54px] lg:text-[62px]">
                Beyond
                <br />
                <span className="font-editorial italic font-normal text-[#c8daf7]">
                  Generative
                </span>{" "}
                AI
              </h1>

              <p className="mt-6 max-w-md text-[15px] font-light leading-relaxed text-[#b2bfd4]">
                Exploring Agentic AI, RAG pipelines, AI-assisted research workflows, and
                trustworthy systems — five evenings of live talks and demos hosted by{" "}
                <span className="font-normal text-[#edf1f7]">NCET Dept. of CSE (AI &amp; ML)</span>.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="btn-cerulean inline-flex items-center gap-2 rounded-full px-6 py-3 text-[13px] font-medium"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Register Free
                </button>
                <Link
                  href="/hub"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#bcd1f5]/15 bg-[#bcd1f5]/[0.04] px-5 py-3 text-[13px] text-[#d3ddef] backdrop-blur-md transition hover:border-[#bcd1f5]/30 hover:bg-[#bcd1f5]/[0.08]"
                >
                  Open Faculty Hub
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-10 flex items-center gap-4 border-t border-[#bcd1f5]/10 pt-5 text-xs text-[#8d9ab0]">
                <span className="font-mono text-sm text-[#edf1f7]">
                  {countdown.days}d {countdown.hours}h
                </span>
                <span>until Day 01 · 6:00 PM IST · Online on Microsoft Teams</span>
              </div>
            </motion.div>

            {/* Right Interactive Sculpture + Floating Frosted Telemetry Cards */}
            <div className="relative z-10 flex items-center justify-center lg:col-span-7">
              <div className="relative h-[370px] w-[370px] sm:h-[460px] sm:w-[460px] lg:h-[510px] lg:w-[510px]">
                <ParticleArtifact
                  imageSrc={activeArtifact.image}
                  alt={activeArtifact.name}
                  className="h-full w-full"
                />

                <motion.div
                  key={`${activeArtifact.id}-m1`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-telemetry pointer-events-none absolute -right-2 top-6 hidden w-48 rounded-2xl p-4 sm:block"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#b8c6de]">
                    <span>{activeArtifact.metric1Label}</span>
                    <Calendar className="h-3.5 w-3.5 text-[#a6c1ee]" />
                  </div>
                  <div className="mt-2.5 h-8 w-full">
                    <svg viewBox="0 0 140 32" className="h-full w-full">
                      <path
                        d="M2 24 C 24 22, 34 8, 56 14 C 78 20, 96 6, 118 11 C 128 13, 134 9, 138 7"
                        fill="none"
                        stroke="#8cb2f0"
                        strokeWidth="1.4"
                      />
                      <circle cx="138" cy="7" r="2.2" fill="#d5e4ff" />
                    </svg>
                  </div>
                  <p className="mt-1 text-lg font-normal tracking-tight text-white">
                    {activeArtifact.metric1Value}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8d9ab0]">
                    {activeArtifact.metric1Sub}
                  </p>
                </motion.div>

                <motion.div
                  key={`${activeArtifact.id}-m2`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 }}
                  className="glass-telemetry pointer-events-none absolute -right-3 bottom-16 hidden w-48 rounded-2xl p-4 sm:block"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#b8c6de]">
                    <span>{activeArtifact.metric2Label}</span>
                    <Award className="h-3.5 w-3.5 text-[#a6c1ee]" />
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`h-1 flex-1 rounded-full ${
                          n <= 4 ? "bg-[#7da5e8]" : "bg-white/15"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-xl font-normal tracking-tight text-white">
                      {activeArtifact.metric2Value}
                    </span>
                    <span className="font-mono text-[11px] text-[#8d9ab0]">verified</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8d9ab0]">
                    {activeArtifact.metric2Sub}
                  </p>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Sculpture Morph Switcher + Partner Institutions Bar */}
          <div className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-[#bcd1f5]/[0.08] pt-7 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-[#6e7c94]">
                Artifact:
              </span>
              {HERO_ARTIFACTS.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => setArtifactIdx(idx)}
                  className={`rounded-full border px-3.5 py-1 text-[12px] transition ${
                    idx === artifactIdx
                      ? "border-[#a6c1ee]/45 bg-[#a6c1ee]/12 text-[#edf1f7]"
                      : "border-[#bcd1f5]/10 bg-transparent text-[#8d9ab0] hover:border-[#bcd1f5]/25 hover:text-[#edf1f7]"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[11px] font-mono tracking-widest text-[#7f8da6]">
              <span>ORACLE</span>
              <span>ACCENTURE</span>
              <span>AKAMAI</span>
              <span>BIT BENGALURU</span>
              <span className="text-[#c8daf7]">NCET AIML</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3-COLUMN MACRO METRICS ── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-10">
        <div className="grid gap-10 border-y border-[#bcd1f5]/[0.08] py-14 md:grid-cols-3">
          <div>
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] text-[#a6c1ee]">
              <Clock className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-normal text-[#edf1f7]">10 live guided hours</h3>
            <p className="mt-2 text-[13px] font-light leading-relaxed text-[#8d9ab0]">
              Two focused evening hours (6:00–8:00 PM IST) across five days: 35m concepts, 40m live
              demos, 20m activity, and 15m Q&amp;A.
            </p>
          </div>
          <div>
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] text-[#a6c1ee]">
              <Users className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-normal text-[#edf1f7]">5 industry &amp; academic leaders</h3>
            <p className="mt-2 text-[13px] font-light leading-relaxed text-[#8d9ab0]">
              Sessions led by practitioners and faculty from Oracle, Accenture, Akamai Technologies,
              BIT Bengaluru, and School of Computing.
            </p>
          </div>
          <div>
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] text-[#a6c1ee]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-normal text-[#edf1f7]">80% QR-verified e-certificate</h3>
            <p className="mt-2 text-[13px] font-light leading-relaxed text-[#8d9ab0]">
              Automatic attendance tracking inside the Faculty Hub. Complete at least 4 of 5
              sessions to unlock your verifiable NCET certificate.
            </p>
          </div>
        </div>
      </section>

      {/* ── BENTO GRID ── */}
      <section id="schedule" className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
        <div className="mx-auto max-w-xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
            Curriculum · 14–18 Dec 2026
          </p>
          <h2 className="heading-saltmere mt-3 text-3xl text-white sm:text-5xl">
            Five Days,{" "}
            <span className="font-editorial italic text-[#c8daf7]">Built for Practice</span>
          </h2>
          <p className="mt-4 text-sm font-light leading-relaxed text-[#8d9ab0]">
            A calm, structured progression from foundation models and research integrity to RAG
            systems, autonomous multi-agent workflows, and explainable AI.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          {/* Day 1 */}
          <div className="bento-card group relative overflow-hidden rounded-2xl p-7 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] text-[#8cb2f0]">
                  DAY 01 · {FDP_DAYS[0].shortDate}
                </span>
                <h3 className="mt-1.5 text-xl font-normal text-white">{FDP_DAYS[0].theme}</h3>
                <p className="mt-2 max-w-md text-[13px] font-light leading-relaxed text-[#8d9ab0]">
                  {FDP_DAYS[0].demonstration}
                </p>
              </div>
              <Link
                href="/hub"
                className="rounded-lg border border-[#bcd1f5]/12 p-2 text-[#8d9ab0] transition group-hover:border-[#bcd1f5]/30 group-hover:text-white"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 grid items-center gap-6 sm:grid-cols-2">
              <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-xl bg-black">
                <img
                  src="/assets/hero-bonsai.jpg"
                  alt="Day 1 Foundation Models"
                  className="h-full w-full object-contain transition duration-700 group-hover:scale-105"
                />
              </div>
              <div className="space-y-4">
                <div className="rounded-xl border border-[#bcd1f5]/[0.08] bg-[#bcd1f5]/[0.02] p-4">
                  <p className="font-mono text-[10px] text-[#6e7c94]">RESOURCE PERSON</p>
                  <p className="mt-1 text-sm font-medium text-white">{FDP_DAYS[0].speaker.name}</p>
                  <p className="text-xs text-[#8d9ab0]">
                    {FDP_DAYS[0].speaker.role}, {FDP_DAYS[0].speaker.organization}
                  </p>
                </div>
                <ul className="space-y-2 text-xs font-light text-[#b8c6de]">
                  {FDP_DAYS[0].topics.slice(0, 3).map((t) => (
                    <li key={t} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#8cb2f0]" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Day 2 */}
          <div className="bento-card group relative overflow-hidden rounded-2xl p-7 lg:col-span-5">
            <span className="font-mono text-[11px] text-[#8cb2f0]">
              DAY 02 · {FDP_DAYS[1].shortDate}
            </span>
            <h3 className="mt-1.5 text-xl font-normal text-white">{FDP_DAYS[1].shortTheme}</h3>
            <p className="mt-2 text-[13px] font-light leading-relaxed text-[#8d9ab0]">
              {FDP_DAYS[1].demonstration}
            </p>
            <div className="relative mt-6 flex h-44 items-center justify-center overflow-hidden rounded-xl bg-black">
              <img
                src="/assets/hero-astrolabe.jpg"
                alt="Day 2 AI for Research"
                className="h-full w-full object-contain transition duration-700 group-hover:scale-105"
              />
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#bcd1f5]/[0.08] pt-4">
              <div>
                <p className="text-sm font-medium text-white">{FDP_DAYS[1].speaker.name}</p>
                <p className="text-xs text-[#8d9ab0]">Professor &amp; Dean · BIT Bengaluru</p>
              </div>
              <span className="rounded-full border border-[#bcd1f5]/12 px-2.5 py-0.5 font-mono text-[10px] text-[#a6c1ee]">
                15 DEC
              </span>
            </div>
          </div>
        </div>

        {/* Row 2: Days 3, 4, 5 */}
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[FDP_DAYS[2], FDP_DAYS[3], FDP_DAYS[4]].map((d, i) => {
            const imgs = ["/assets/bento-gauge.jpg", "/assets/hero-crane.jpg", "/assets/bento-compass.jpg"];
            return (
              <div key={d.day} className="bento-card group overflow-hidden rounded-2xl p-7">
                <span className="font-mono text-[11px] text-[#8cb2f0]">
                  DAY 0{d.day} · {d.shortDate}
                </span>
                <h3 className="mt-1.5 text-lg font-normal text-white">{d.shortTheme}</h3>
                <p className="mt-2 text-[13px] font-light leading-relaxed text-[#8d9ab0]">
                  {d.outcome}
                </p>
                <div className="my-6 flex h-40 items-center justify-center overflow-hidden rounded-xl bg-[#070a11]">
                  <img
                    src={imgs[i]}
                    alt={d.theme}
                    className="h-full w-full object-contain transition duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="border-t border-[#bcd1f5]/[0.08] pt-4">
                  <p className="text-sm font-medium text-white">{d.speaker.name}</p>
                  <p className="text-xs text-[#8d9ab0]">
                    {d.speaker.role} · {d.speaker.shortOrg}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── GIANT TYPOGRAPHIC TIMELINE ── */}
      <section id="speakers" className="mx-auto max-w-6xl px-6 py-24 sm:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#6e7c94]">
          Session Deep-Dive
        </p>
        <h2 className="heading-saltmere mt-2 text-2xl text-white sm:text-4xl">
          Five Evenings on the{" "}
          <span className="font-editorial italic text-[#c8daf7]">Frontier</span>
        </h2>

        <div className="mt-10 flex flex-wrap items-baseline gap-x-10 gap-y-2 border-b border-[#bcd1f5]/[0.08] pb-7">
          {FDP_DAYS.map((d) => {
            const active = d.day === selectedDay;
            return (
              <button
                key={d.day}
                onClick={() => setSelectedDay(d.day)}
                className={`heading-saltmere text-5xl transition sm:text-7xl ${
                  active
                    ? "text-[#a6c1ee]"
                    : "text-[#bcd1f5]/15 hover:text-[#bcd1f5]/40"
                }`}
              >
                0{d.day}
              </button>
            );
          })}
        </div>

        <motion.div
          key={currentDay.day}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-10 grid gap-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <p className="font-mono text-xs text-[#8cb2f0]">
              DAY 0{currentDay.day} · {currentDay.date} · {FDP_INFO.time}
            </p>
            <h3 className="mt-2.5 text-2xl font-normal text-white sm:text-3xl">
              {currentDay.theme}
            </h3>
            <p className="mt-4 text-sm font-light leading-relaxed text-[#c7d3e6]">
              <span className="font-normal text-white">Live Demonstration:</span>{" "}
              {currentDay.demonstration}
            </p>
            <p className="mt-2.5 text-sm font-light leading-relaxed text-[#8d9ab0]">
              <span className="font-normal text-[#c7d3e6]">Expected Outcome:</span>{" "}
              {currentDay.outcome}
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {currentDay.topics.map((topic) => (
                <div
                  key={topic}
                  className="flex items-start gap-2.5 rounded-xl border border-[#bcd1f5]/[0.08] bg-[#bcd1f5]/[0.02] p-3.5 text-xs font-light text-[#c7d3e6]"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8cb2f0]" />
                  <span>{topic}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bento-card rounded-2xl p-7">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                Resource Person
              </p>
              <h4 className="mt-2 text-xl font-normal text-white">{currentDay.speaker.name}</h4>
              <p className="font-mono text-xs text-[#8cb2f0]">{currentDay.speaker.credentials}</p>
              <p className="mt-2.5 text-sm font-light text-[#c7d3e6]">{currentDay.speaker.role}</p>
              <p className="text-sm font-light text-[#8d9ab0]">
                {currentDay.speaker.organization}, {currentDay.speaker.location}
              </p>

              <div className="mt-7 border-t border-[#bcd1f5]/[0.08] pt-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                  120-Minute Session Cadence
                </p>
                <div className="mt-3.5 space-y-2.5">
                  {FDP_INFO.sessionFormat.map((s) => (
                    <div key={s.label} className="flex items-center justify-between text-xs">
                      <span className="font-light text-[#8d9ab0]">{s.label}</span>
                      <span className="font-mono text-[#c7d3e6]">{s.minutes}m</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── ORGANIZING COMMITTEE & HUB CALLOUT ── */}
      <section className="mx-auto max-w-6xl px-6 py-14 sm:px-10">
        <div className="bento-card rounded-3xl p-8 sm:p-12">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#8cb2f0]">
                <BookOpen className="h-3.5 w-3.5" />
                One Calm Digital Hub
              </div>
              <h3 className="heading-saltmere mt-3 text-3xl text-white">
                Built for Focus,{" "}
                <span className="font-editorial italic text-[#c8daf7]">Zero Clutter</span>
              </h3>
              <p className="mt-4 text-sm font-light leading-relaxed text-[#8d9ab0]">
                One dedicated workspace for Microsoft Teams links, coordinator announcements, live
                Q&amp;A, 4-digit attendance check-in, guided activities, and instant QR-verified
                E-Certificate download.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="btn-cerulean rounded-full px-5 py-2.5 text-xs font-medium"
                >
                  Register Now
                </button>
                <Link
                  href="/poster"
                  className="rounded-full border border-[#bcd1f5]/15 px-5 py-2.5 text-xs text-[#c7d3e6] transition hover:border-[#bcd1f5]/35 hover:text-white"
                >
                  Official Poster
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#6e7c94]">
                Organising Committee · NCET Bengaluru
              </p>
              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {FDP_INFO.committee.map((m) => (
                  <div
                    key={m.role}
                    className="rounded-xl border border-[#bcd1f5]/[0.07] bg-[#bcd1f5]/[0.02] px-4 py-3.5"
                  >
                    <p className="font-mono text-[10px] text-[#6e7c94]">{m.role}</p>
                    <p className="mt-1 text-sm font-normal text-[#edf1f7]">{m.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MASSIVE WORDMARK FOOTER ── */}
      <footer className="relative mt-16 overflow-hidden border-t border-[#bcd1f5]/[0.06] pt-20">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-bottom bg-no-repeat opacity-70"
          style={{ backgroundImage: "url('/assets/footer-waves.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060910] via-[#060910]/45 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6 pb-12 sm:px-10">
          <div className="grid gap-10 pb-16 text-xs text-[#8d9ab0] md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <BrandLogo size={24} />
                Department of CSE (AI &amp; ML), NCET
              </div>
              <p className="mt-2.5 max-w-sm font-light leading-relaxed text-[#8d9ab0]">
                Nagarjuna College of Engineering and Technology, Bengaluru. Five-Day Online Faculty
                Development Programme · 14–18 December 2026.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                Platform
              </p>
              <div className="flex flex-col gap-2">
                <Link href="/hub" className="hover:text-white">
                  Faculty Hub
                </Link>
                <Link href="/poster" className="hover:text-white">
                  Official Poster
                </Link>
                <Link href="/admin" className="hover:text-white">
                  Coordinator Admin
                </Link>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                Coordinators
              </p>
              <p className="text-[#c7d3e6]">Prof. Vijayakala</p>
              <p className="text-[#c7d3e6]">Prof. Nithyakalyani</p>
              <p className="text-[#6e7c94]">80% Attendance → E-Certificate</p>
            </div>
          </div>

          <div className="select-none overflow-hidden text-center">
            <p className="heading-saltmere text-[15vw] font-medium tracking-tighter text-white/85 sm:text-[13vw] lg:text-[148px]">
              Beyond AI
            </p>
          </div>
        </div>
      </footer>

      <RegisterModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
    </div>
  );
}
