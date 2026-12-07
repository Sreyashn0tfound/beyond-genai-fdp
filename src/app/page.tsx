"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Users, ShieldCheck, Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { ParticleArtifact } from "@/components/ParticleArtifact";
import { RegisterModal } from "@/components/RegisterModal";
import { FDP_DAYS, FDP_INFO, HERO_ARTIFACTS } from "@/lib/fdp-data";

function useCountdown(targetIso: string) {
  const [left, setLeft] = useState({ days: 7, hours: 8 });
  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      setLeft({ days, hours });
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
    <div className="min-h-screen bg-[#0b0d14] text-[#eef0f5]">
      <Navbar onOpenRegister={() => setRegisterOpen(true)} />

      {/* ── HERO SCENE (Same Saltmere composition, unslopped chrome & type) ── */}
      <section className="relative overflow-hidden pt-16">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat opacity-80"
          style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
        />
        <div className="god-rays pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0d14]/50 via-transparent to-[#0b0d14]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0b0d14] via-[#0b0d14]/85 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 sm:px-8 lg:pb-24 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="z-10 lg:col-span-5"
            >
              <p className="font-mono text-[12px] text-[#a3a9b8]">
                Five-day online FDP · 14–18 December 2026
              </p>

              <h1 className="heading-display mt-4 text-[40px] text-[#eef0f5] sm:text-[56px] lg:text-[64px]">
                Beyond
                <br />
                Generative AI
              </h1>

              <p className="mt-5 max-w-md text-[16px] leading-[1.6] text-[#a3a9b8]">
                Five evenings on Agentic AI, retrieval-augmented systems, research workflows and
                responsible deployment, hosted by NCET Department of CSE (AI &amp; ML).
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

              <div className="mt-10 flex items-center gap-3 border-t border-[#eef0f5]/[0.08] pt-5 text-[13px] text-[#a3a9b8]">
                <span className="font-mono font-medium tabular-nums text-[#eef0f5]">
                  {countdown.days}d {countdown.hours}h
                </span>
                <span>until Day 1 · 6:00–8:00 PM IST · Microsoft Teams</span>
              </div>
            </motion.div>

            {/* Right Interactive Sculpture + Clean Tabular Stat Overlays */}
            <div className="relative z-10 flex items-center justify-center lg:col-span-7">
              <div className="relative h-[360px] w-[360px] sm:h-[460px] sm:w-[460px] lg:h-[500px] lg:w-[500px]">
                <ParticleArtifact
                  imageSrc={activeArtifact.image}
                  alt={activeArtifact.name}
                  className="h-full w-full"
                />

                <div className="scene-stat pointer-events-none absolute -right-2 top-8 hidden w-48 p-4 sm:block">
                  <p className="text-[12px] text-[#a3a9b8]">{activeArtifact.metric1Label}</p>
                  <p className="mt-2 font-mono text-[22px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {activeArtifact.metric1Value}
                  </p>
                  <p className="mt-2 text-[12px] text-[#7a8296]">{activeArtifact.metric1Sub}</p>
                </div>

                <div className="scene-stat pointer-events-none absolute -right-2 bottom-20 hidden w-48 p-4 sm:block">
                  <p className="text-[12px] text-[#a3a9b8]">{activeArtifact.metric2Label}</p>
                  <p className="mt-2 font-mono text-[22px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {activeArtifact.metric2Value}
                  </p>
                  <p className="mt-2 text-[12px] text-[#7a8296]">{activeArtifact.metric2Sub}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sculpture Switcher + Participating Institutions */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#eef0f5]/[0.08] pt-6 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[12px] text-[#7a8296]">Specimen</span>
              {HERO_ARTIFACTS.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => setArtifactIdx(idx)}
                  className={`rounded-[8px] border px-3 py-1.5 text-[13px] transition-colors duration-150 ${
                    idx === artifactIdx
                      ? "border-[#6a95e8]/60 bg-[#1a1e28] font-medium text-[#eef0f5]"
                      : "border-[#eef0f5]/[0.08] bg-transparent text-[#a3a9b8] hover:border-[#eef0f5]/[0.16] hover:text-[#eef0f5]"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#7a8296]">
              <span>Oracle</span>
              <span>Accenture</span>
              <span>Akamai</span>
              <span>BIT Bengaluru</span>
              <span className="text-[#eef0f5]">NCET AIML</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3-COLUMN PROGRAMME FACTS ── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-8">
        <div className="grid gap-8 border-y border-[#eef0f5]/[0.08] py-12 md:grid-cols-3">
          <div>
            <Clock className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              10 live hours
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Two evening hours each day from 6:00 to 8:00 PM IST, combining 35 minutes of
              concepts, 40 minutes of live demonstrations, 20 minutes of activity and 15 minutes of
              Q&amp;A.
            </p>
          </div>
          <div>
            <Users className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              5 resource persons
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Led by practitioners and faculty from Oracle, Accenture, Akamai Technologies,
              Bangalore Institute of Technology and School of Computing.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
            <h3 className="mt-4 text-[18px] font-medium tabular-nums text-[#eef0f5]">
              80% verified e-certificate
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
              Attendance is tracked in the Faculty hub and verified against Microsoft Teams logs.
              Attending at least 4 of 5 sessions unlocks your QR-verifiable certificate.
            </p>
          </div>
        </div>
      </section>

      {/* ── 5-DAY CURRICULUM BENTO (Varied proportions, crisp solid surfaces) ── */}
      <section id="schedule" className="mx-auto max-w-6xl px-6 py-16 sm:px-8">
        <div className="max-w-xl">
          <p className="font-mono text-[12px] text-[#7a8296]">Curriculum · 14–18 December 2026</p>
          <h2 className="heading-display mt-3 text-[32px] text-[#eef0f5] sm:text-[42px]">
            Five days from foundations to responsible deployment
          </h2>
        </div>

        {/* Row 1: 7/5 asymmetric split */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="surface-card p-6 lg:col-span-7">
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
              <div className="flex h-48 items-center justify-center overflow-hidden rounded-[10px] bg-[#07080d]">
                <img
                  src="/assets/hero-bonsai.jpg"
                  alt="Foundation models specimen"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="space-y-4">
                <div className="rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-4">
                  <p className="text-[12px] text-[#7a8296]">Resource person</p>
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
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#7a8296]"
                        strokeWidth={1.5}
                      />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="surface-card flex flex-col justify-between p-6 lg:col-span-5">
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
              <div className="mt-6 flex h-44 items-center justify-center overflow-hidden rounded-[10px] bg-[#07080d]">
                <img
                  src="/assets/hero-astrolabe.jpg"
                  alt="Research astrolabe specimen"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#eef0f5]/[0.08] pt-4">
              <div>
                <p className="text-[14px] font-medium text-[#eef0f5]">{FDP_DAYS[1].speaker.name}</p>
                <p className="text-[13px] text-[#a3a9b8]">Professor &amp; Dean · BIT Bengaluru</p>
              </div>
              <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">15 Dec</span>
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
                  <div className="my-6 flex h-40 items-center justify-center overflow-hidden rounded-[10px] bg-[#07080d]">
                    <img
                      src={imgs[i]}
                      alt={d.theme}
                      className="h-full w-full object-contain"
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
        <p className="font-mono text-[12px] text-[#7a8296]">Session breakdown</p>
        <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5] sm:text-[36px]">
          Inspect each evening in detail
        </h2>

        <div className="mt-8 flex flex-wrap items-baseline gap-x-10 gap-y-2 border-b border-[#eef0f5]/[0.08] pb-6">
          {FDP_DAYS.map((d) => {
            const active = d.day === selectedDay;
            return (
              <button
                key={d.day}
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
            <p className="font-mono text-[12px] tabular-nums text-[#7a8296]">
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
                  className="flex items-start gap-2.5 rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-3.5 text-[13px] text-[#a3a9b8]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6a95e8]" strokeWidth={1.5} />
                  <span>{topic}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="surface-card p-6">
              <p className="text-[12px] text-[#7a8296]">Resource person</p>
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
                <p className="text-[12px] text-[#7a8296]">120-minute session cadence</p>
                <div className="mt-3 space-y-2.5">
                  {FDP_INFO.sessionFormat.map((s) => (
                    <div key={s.label} className="flex items-center justify-between text-[13px]">
                      <span className="text-[#a3a9b8]">{s.label}</span>
                      <span className="font-mono tabular-nums text-[#eef0f5]">{s.minutes}m</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ORGANISING COMMITTEE & HUB CALLOUT ── */}
      <section className="mx-auto max-w-6xl px-6 py-12 sm:px-8">
        <div className="surface-card p-8 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-[12px] text-[#7a8296]">Participant workspace</p>
              <h3 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                One hub for the entire five-day programme
              </h3>
              <p className="mt-4 text-[14px] leading-relaxed text-[#a3a9b8]">
                Registered participants use the Faculty hub for Microsoft Teams links, coordinator
                broadcasts, speaker Q&amp;A, daily attendance check-in, guided reflections and
                QR-verifiable e-certificate downloads.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="btn-primary h-10 px-5 text-[13px]"
                >
                  Register
                </button>
                <Link
                  href="/poster"
                  className="btn-secondary inline-flex h-10 items-center px-5 text-[13px] font-medium"
                >
                  Official poster
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-[12px] text-[#7a8296]">
                Organising committee · NCET Bengaluru
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {FDP_INFO.committee.map((m) => (
                  <div
                    key={m.role}
                    className="rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] px-4 py-3.5"
                  >
                    <p className="text-[12px] text-[#7a8296]">{m.role}</p>
                    <p className="mt-0.5 text-[14px] font-medium text-[#eef0f5]">{m.name}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SALTMERE WORDMARK FOOTER OVER MIDNIGHT WAVES ── */}
      <footer className="relative mt-16 overflow-hidden border-t border-[#eef0f5]/[0.08] pt-16">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-bottom bg-no-repeat opacity-65"
          style={{ backgroundImage: "url('/assets/footer-waves.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0d14] via-[#0b0d14]/55 to-transparent" />

        <div className="relative mx-auto max-w-6xl px-6 pb-10 sm:px-8">
          <div className="grid gap-10 pb-14 text-[13px] text-[#a3a9b8] md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#eef0f5]">
                <BrandLogo size={20} />
                Department of CSE (AI &amp; ML), NCET
              </div>
              <p className="mt-2.5 max-w-sm leading-relaxed text-[#a3a9b8]">
                Nagarjuna College of Engineering and Technology, Bengaluru. Five-day online
                Faculty Development Programme, 14–18 December 2026.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="font-mono text-[12px] text-[#7a8296]">Platform</p>
              <div className="flex flex-col gap-2">
                <Link href="/hub" className="transition-colors hover:text-[#eef0f5]">
                  Faculty hub
                </Link>
                <Link href="/poster" className="transition-colors hover:text-[#eef0f5]">
                  Official poster
                </Link>
                <Link href="/admin" className="transition-colors hover:text-[#eef0f5]">
                  Coordinator admin
                </Link>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-[12px] text-[#7a8296]">Queries</p>
              <p className="text-[#eef0f5]">Prof. Shivalila</p>
              <p className="font-mono text-[12px] tabular-nums">9008445844</p>
              <p className="font-mono text-[12px]">shivalila@ncetmail.com</p>
            </div>
          </div>

          <div className="select-none overflow-hidden text-center">
            <p className="heading-display text-[15vw] text-[#eef0f5]/85 sm:text-[13vw] lg:text-[148px]">
              Beyond AI
            </p>
          </div>
        </div>
      </footer>

      <RegisterModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
    </div>
  );
}
