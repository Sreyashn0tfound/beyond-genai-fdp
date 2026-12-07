"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  Megaphone,
  MessageSquare,
  FileText,
  Award,
  Video,
  ArrowUpRight,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CredentialPassCard } from "@/components/CredentialPassCard";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";

interface HeroHubPreviewProps {
  onOpenRegister: () => void;
}

const DAY_DOTS = ["#e5a93c", "#4cc38a", "#6a95e8", "#a882e8", "#e5735c"];

/**
 * Interactive Desktop App Preview of the Faculty Hub rising from the bottom edge
 * of the hero scene (follows unslop/references/visuals.md & unslop-hero-after).
 */
export function HeroHubPreview({ onOpenRegister }: HeroHubPreviewProps) {
  const [previewDay, setPreviewDay] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (["1", "2", "3", "4", "5"].includes(e.key)) {
        setPreviewDay(Number(e.key));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const dayData = FDP_DAYS.find((d) => d.day === previewDay) ?? FDP_DAYS[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="overflow-hidden rounded-t-[16px] border border-b-0 border-[#eef0f5]/[0.1] bg-[#0e1016] shadow-[0_-28px_80px_rgba(0,0,0,0.85)]">
        {/* Subtle Desktop Window Titlebar */}
        <div className="flex items-center justify-between border-b border-[#eef0f5]/[0.07] bg-[#0a0c11] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#262b38]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#262b38]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#262b38]" />
          </div>
          <span className="font-mono text-[11px] text-[#767e91]">
            horizon.veltrex.co.in/hub — Interactive preview (press 1–5)
          </span>
          <Link
            href="/hub"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#a3a9b8] transition-colors hover:text-[#eef0f5]"
          >
            Open hub
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Desktop Shell: 224px Sidebar + Main Workspace */}
        <div className="grid lg:grid-cols-[224px_1fr]">
          {/* Left App Sidebar */}
          <aside className="hidden border-r border-[#eef0f5]/[0.07] bg-[#0b0d12] p-4 lg:block">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-[14px] font-medium text-[#eef0f5]">
                <BrandLogo size={18} />
                <span>NCET Hub</span>
              </div>
              <span className="keycap">1–5</span>
            </div>

            <div className="mt-5">
              <p className="mb-2 px-2 font-mono text-[11px] text-[#767e91]">Workspace</p>
              <div className="space-y-0.5 text-[13px]">
                <div className="flex h-8 items-center justify-between rounded-[8px] bg-[#1a1e29] px-2.5 font-medium text-[#eef0f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <span className="flex items-center gap-2.5">
                    <LayoutGrid className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
                    Overview
                  </span>
                </div>
                <div className="flex h-8 items-center justify-between px-2.5 text-[#a3a9b8]">
                  <span className="flex items-center gap-2.5">
                    <Megaphone className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
                    Broadcasts
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#767e91]">5</span>
                </div>
                <div className="flex h-8 items-center justify-between px-2.5 text-[#a3a9b8]">
                  <span className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
                    Q&amp;A lounge
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#767e91]">Live</span>
                </div>
                <div className="flex h-8 items-center justify-between px-2.5 text-[#a3a9b8]">
                  <span className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
                    Guided tasks
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#767e91]">5</span>
                </div>
                <div className="flex h-8 items-center justify-between px-2.5 text-[#a3a9b8]">
                  <span className="flex items-center gap-2.5">
                    <Award className="h-4 w-4 text-[#767e91]" strokeWidth={1.5} />
                    E-certificate
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#4cc38a]">80%</span>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-[#eef0f5]/[0.07] pt-4">
              <p className="mb-2 px-2 font-mono text-[11px] text-[#767e91]">Resource persons</p>
              <div className="space-y-1">
                {FDP_DAYS.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setPreviewDay(d.day)}
                    className={`flex h-8 w-full items-center justify-between rounded-[8px] px-2 text-left text-[12px] transition-colors ${
                      d.day === previewDay
                        ? "bg-[#1a1e29] font-medium text-[#eef0f5]"
                        : "text-[#a3a9b8] hover:bg-white/[0.04] hover:text-[#eef0f5]"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: DAY_DOTS[i] }}
                      />
                      <span className="truncate">{d.speaker.shortOrg}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#767e91]">
                      D{d.day}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Main Workspace */}
          <div className="p-5 sm:p-7">
            {/* Top Context Header + Day Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[12px] tabular-nums text-[#767e91]">
                  December 2026 · {FDP_INFO.time}
                </p>
                <h2 className="mt-1 text-[22px] font-medium text-[#eef0f5] sm:text-[26px]">
                  {dayData.date}{" "}
                  <span className="font-normal text-[#767e91]">· Day 0{dayData.day}</span>
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#0b0d12] p-1">
                {FDP_DAYS.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setPreviewDay(d.day)}
                    className={`h-8 rounded-[7px] px-3 font-mono text-[12px] tabular-nums transition-colors ${
                      previewDay === d.day
                        ? "bg-[#1a1e29] font-medium text-[#eef0f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        : "text-[#767e91] hover:text-[#eef0f5]"
                    }`}
                  >
                    Day {d.day}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Card Crafted Stat Row (with tilted physical Credential Pass + Single-Accent Cadence Bars) */}
            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-12">
              {/* Card 1: Certificate Rule + Tilted Physical Credential Card */}
              <div className="relative overflow-hidden rounded-[12px] border border-[#eef0f5]/[0.08] bg-[#131720] p-4 xl:col-span-4">
                <div className="relative z-10 max-w-[55%]">
                  <p className="text-[12px] text-[#a3a9b8]">Certificate rule</p>
                  <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    80%
                  </p>
                  <p className="mt-3 font-mono text-[11px] tabular-nums text-[#4cc38a]">
                    4 of 5 <span className="text-[#767e91]">sessions min</span>
                  </p>
                </div>
                <CredentialPassCard
                  holderName="NCET Verified"
                  certId="FDP26"
                  className="absolute -bottom-3 -right-3 -rotate-6"
                />
              </div>

              {/* Card 2: Active Day Speaker */}
              <div className="rounded-[12px] border border-[#eef0f5]/[0.08] bg-[#131720] p-4 xl:col-span-4">
                <p className="text-[12px] text-[#a3a9b8]">Resource person</p>
                <p className="mt-2 truncate text-[19px] font-medium leading-snug text-[#eef0f5]">
                  {dayData.speaker.name}
                </p>
                <p className="mt-2.5 truncate font-mono text-[11px] text-[#4cc38a]">
                  {dayData.speaker.shortOrg}{" "}
                  <span className="text-[#767e91]">· {dayData.speaker.credentials}</span>
                </p>
              </div>

              {/* Card 3: Evening Cadence + Single-Accent Bar Chart */}
              <div className="flex items-end justify-between gap-3 rounded-[12px] border border-[#eef0f5]/[0.08] bg-[#131720] p-4 xl:col-span-4">
                <div>
                  <p className="text-[12px] text-[#a3a9b8]">Evening format</p>
                  <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    120m
                  </p>
                  <p className="mt-3 font-mono text-[11px] text-[#e5884b]">
                    40m <span className="text-[#767e91]">live walkthrough</span>
                  </p>
                </div>

                {/* 5-segment vertical bar chart (10m, 35m, 40m highlighted, 20m, 15m) */}
                <div className="flex h-16 items-end gap-1.5 pr-1" aria-label="120 minute cadence">
                  {[
                    { h: "24%", highlight: false, label: "10m" },
                    { h: "78%", highlight: false, label: "35m" },
                    { h: "100%", highlight: true, label: "40m" },
                    { h: "48%", highlight: false, label: "20m" },
                    { h: "36%", highlight: false, label: "15m" },
                  ].map((b) => (
                    <div
                      key={b.label}
                      style={{ height: b.h }}
                      title={b.label}
                      className={`w-2.5 rounded-t-[3px] ${
                        b.highlight ? "bg-[#e5884b]" : "bg-[#242a38]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Active Session Brief Row */}
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-[12px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#767e91]">
                  <Video className="h-3.5 w-3.5 text-[#6a95e8]" strokeWidth={1.5} />
                  <span>{dayData.theme}</span>
                </div>
                <p className="mt-1 text-[13px] text-[#a3a9b8]">{dayData.demonstration}</p>
              </div>
              <button
                type="button"
                onClick={onOpenRegister}
                className="btn-primary h-9 shrink-0 px-4 text-[13px]"
              >
                Reserve seat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
