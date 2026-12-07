"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FDP_INFO } from "@/lib/fdp-data";
import { getParticipantByCertId, type Participant } from "@/lib/store";

export default function VerifyCertificatePage() {
  const params = useParams<{ certId: string }>();
  const certId = params?.certId ?? "";
  const [record, setRecord] = useState<Participant | null | undefined>(undefined);

  useEffect(() => {
    if (!certId) return;
    getParticipantByCertId(certId).then((res) => setRecord(res));
  }, [certId]);

  const pct = record ? Math.round((record.attendedDays.length / 5) * 100) : 0;
  const verified = Boolean(record && record.attendedDays.length >= 4);

  return (
    <div className="min-h-screen bg-[#05070b] text-[#f4f6fb]">
      <Navbar />
      <main className="mx-auto max-w-xl px-5 pb-20 pt-28 sm:px-8">
        <div className="surface-card p-8 text-center">
          {record === undefined ? (
            <p className="font-mono text-xs text-slate-400">Verifying credential {certId}...</p>
          ) : record ? (
            <>
              <div
                className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border ${
                  verified
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                    : "border-amber-400/40 bg-amber-400/10 text-amber-300"
                }`}
              >
                {verified ? (
                  <CheckCircle2 className="h-7 w-7" />
                ) : (
                  <AlertCircle className="h-7 w-7" />
                )}
              </div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#8db2ff]">
                {verified ? "Verified NCET Credential" : "Registered · Attendance In Progress"}
              </p>
              <h1 className="heading-display mt-2 text-3xl text-[#eef0f5]">
                {record.certificateName || record.name}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                {record.designation} · {record.department} · {record.institution}
              </p>

              <div className="mt-6 space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-left font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Certificate ID</span>
                  <span className="text-[#9ec0ff]">{record.certId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Programme</span>
                  <span className="text-white">{FDP_INFO.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dates</span>
                  <span className="text-slate-300">{FDP_INFO.dates}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verified Attendance</span>
                  <span className={verified ? "text-emerald-300" : "text-amber-300"}>
                    {pct}% ({record.attendedDays.length}/5 days)
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              <AlertCircle className="mx-auto mb-3 h-10 w-10 text-slate-500" />
              <h1 className="text-xl font-medium text-white">Certificate Not Found</h1>
              <p className="mt-2 text-xs text-slate-400">
                No matching record was found for{" "}
                <code className="font-mono text-slate-200">{certId}</code> in the active store.
              </p>
            </>
          )}

          <Link
            href="/"
            className="mt-7 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Beyond Generative AI FDP
          </Link>
        </div>
      </main>
    </div>
  );
}
