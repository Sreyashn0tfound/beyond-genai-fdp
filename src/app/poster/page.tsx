"use client";

import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";

export default function PosterPage() {
  const [siteUrl, setSiteUrl] = useState("https://beyond-genai-ncet.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSiteUrl(window.location.origin);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#05070b] text-[#f4f6fb]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-5 pb-16 pt-24 sm:px-8">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#8db2ff]">
              Official Publicity Poster
            </p>
            <h1 className="text-xl font-medium text-white">Shareable / Printable FDP Brochure</h1>
          </div>
          <button
            onClick={() => window.print()}
            className="btn-cerulean inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium"
          >
            <Printer className="h-3.5 w-3.5" />
            Save PDF / Print Poster
          </button>
        </div>

        {/* ── OFFICIAL SALTMERE-STYLED POSTER CANVAS ── */}
        <article className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#05070b] shadow-2xl">
          {/* Top atmospheric header */}
          <div className="relative overflow-hidden px-8 pb-10 pt-10 sm:px-12">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
              style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
            />
            <div className="god-rays pointer-events-none absolute inset-0" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05070b]/45 via-[#05070b]/35 to-[#05070b]" />

            <div className="relative grid items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-[11px] text-[#9ec0ff] backdrop-blur-md">
                  <BrandLogo size={18} />
                  FIVE-DAY ONLINE FACULTY DEVELOPMENT PROGRAMME
                </div>
                <p className="mt-4 text-xs font-medium uppercase tracking-widest text-slate-300">
                  {FDP_INFO.institution} · Bengaluru
                </p>
                <p className="text-xs text-slate-400">{FDP_INFO.department}</p>

                <h2 className="heading-saltmere mt-5 text-4xl text-white sm:text-5xl">
                  Beyond{" "}
                  <span className="font-editorial italic text-[#c8daf7]">Generative</span> AI
                </h2>
                <p className="mt-2 max-w-lg text-sm text-slate-200">{FDP_INFO.subtitle}</p>

                <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px]">
                  <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 text-white">
                    {FDP_INFO.dates}
                  </span>
                  <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[#9ec0ff]">
                    {FDP_INFO.time}
                  </span>
                  <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 text-emerald-300">
                    ONLINE · FREE · 80% E-CERT
                  </span>
                </div>
              </div>

              <div className="hidden justify-center sm:col-span-4 sm:flex">
                <img
                  src="/assets/hero-bonsai.jpg"
                  alt="Beyond GenAI Sculpture"
                  className="h-44 w-44 rounded-2xl object-contain mix-blend-lighten"
                />
              </div>
            </div>
          </div>

          {/* 5-Day Confirmed Speaker Schedule */}
          <div className="px-8 pb-8 sm:px-12">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8db2ff]">
              Five-Day Technical Schedule &amp; Resource Persons
            </p>
            <div className="mt-4 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#090c14]">
              {FDP_DAYS.map((d) => (
                <div
                  key={d.day}
                  className="grid items-center gap-2 px-5 py-3.5 sm:grid-cols-12"
                >
                  <div className="font-mono text-xs text-[#8db2ff] sm:col-span-2">
                    DAY 0{d.day}
                    <div className="text-[10px] text-slate-500">{d.shortDate}</div>
                  </div>
                  <div className="sm:col-span-5">
                    <p className="text-sm font-medium text-white">{d.theme}</p>
                  </div>
                  <div className="sm:col-span-5 sm:text-right">
                    <p className="text-xs font-medium text-slate-200">{d.speaker.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {d.speaker.role}, {d.speaker.shortOrg}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer with QR Code & Committee */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <div className="space-y-1.5 text-xs">
                <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Who Should Participate
                </p>
                <p className="max-w-md text-slate-300">
                  Faculty members, research scholars, and academic professionals from CSE, AIML,
                  ISE, ECE, EEE &amp; allied engineering disciplines.
                </p>
                <p className="pt-1 text-[11px] text-slate-400">
                  <strong className="text-white">Patron:</strong> Dr. Thippeswamy ·{" "}
                  <strong className="text-white">Chairperson:</strong> Dr. Rashmi P Karchi ·{" "}
                  <strong className="text-white">Coordinators:</strong> Prof. Vijayakala &amp; Prof.
                  Nithyakalyani
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right text-xs">
                  <p className="font-mono text-[11px] text-[#8db2ff]">SCAN TO REGISTER</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Free · Instant Hub Pass</p>
                </div>
                <div className="rounded-xl bg-white p-2">
                  <QRCodeSVG value={siteUrl} size={76} />
                </div>
              </div>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
