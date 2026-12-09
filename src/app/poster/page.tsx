"use client";

import React from "react";
import { Download, ExternalLink } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FDP_INFO } from "@/lib/fdp-data";

const BROCHURE_PDF = "/NCET-Beyond-Generative-AI-Brochure.pdf";
const BROCHURE_PAGES = [
  { num: 1, src: "/brochure/page-1.webp", alt: "Official Brochure Page 1 — Cover & Programme Title" },
  { num: 2, src: "/brochure/page-2.webp", alt: "Official Brochure Page 2 — About NCET, Highlights & 5-Day Schedule" },
  { num: 3, src: "/brochure/page-3.webp", alt: "Official Brochure Page 3 — Programme Details & Resource Persons" },
  { num: 4, src: "/brochure/page-4.webp", alt: "Official Brochure Page 4 — FDP Coordinators & Registration QR" },
];

export default function BrochurePage() {
  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#eef0f5]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-5 pb-20 pt-24 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[12px] text-[#767e91]">
              {FDP_INFO.shortInstitution} · {FDP_INFO.dates}
            </p>
            <h1 className="heading-display mt-1.5 text-[28px] text-[#eef0f5] sm:text-[34px]">
              Official FDP brochure
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={BROCHURE_PDF}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary inline-flex h-10 items-center gap-2 px-4 text-[13px] font-medium"
            >
              <ExternalLink className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
              Open PDF
            </a>
            <a
              href={BROCHURE_PDF}
              download="NCET-Beyond-Generative-AI-Brochure.pdf"
              className="btn-primary inline-flex h-10 items-center gap-2 px-5 text-[13px]"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Download PDF
            </a>
          </div>
        </div>

        <div className="space-y-6">
          {BROCHURE_PAGES.map((p) => (
            <figure
              key={p.num}
              className="overflow-hidden rounded-[16px] border border-[#eef0f5]/[0.1] bg-[#11141c] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
            >
              <img
                src={p.src}
                alt={p.alt}
                loading={p.num === 1 ? "eager" : "lazy"}
                className="block h-auto w-full"
              />
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}
