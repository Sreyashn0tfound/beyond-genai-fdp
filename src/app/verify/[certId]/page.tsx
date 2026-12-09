"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FDP_INFO } from "@/lib/fdp-data";

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#eef0f5]">
      <Navbar />
      <main className="mx-auto max-w-lg px-5 pb-20 pt-28 sm:px-8">
        <div className="surface-card p-8 text-center">
          <p className="font-mono text-[12px] text-[#767e91]">{FDP_INFO.shortInstitution}</p>
          <h1 className="heading-display mt-2 text-[26px] text-[#eef0f5]">
            Portal opening after programme completion
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-[#a3a9b8]">
            Verification records for {FDP_INFO.title} ({FDP_INFO.dates}) will be published after
            all five evening sessions conclude.
          </p>
          <Link
            href="/"
            className="btn-secondary mt-7 inline-flex h-10 items-center gap-2 px-5 text-[13px] font-medium"
          >
            <ArrowLeft className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
            Back to overview
          </Link>
        </div>
      </main>
    </div>
  );
}
