"use client";

import React, { useEffect, useState } from "react";
import {
  Radio,
  Users,
  Megaphone,
  FileCheck2,
  Download,
  RefreshCw,
  Printer,
  Shield,
  CheckCircle2,
  Upload,
  Mail,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";
import {
  getLiveConfig,
  updateLiveConfig,
  listParticipants,
  listSubmissions,
  listFeedback,
  reviewSubmission,
  applyTeamsCsvAttendance,
  isFirebaseConfigured,
  type LiveConfig,
  type Participant,
  type AssignmentSubmission,
  type FeedbackEntry,
} from "@/lib/store";

const ADMIN_PASSCODE = process.env.NEXT_PUBLIC_ADMIN_PASSCODE || "admin@123";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [config, setConfig] = useState<LiveConfig | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annSendEmail, setAnnSendEmail] = useState(true);
  const [annStatus, setAnnStatus] = useState("");
  const [annBusy, setAnnBusy] = useState(false);

  // Teams CSV cross-verification
  const [csvDay, setCsvDay] = useState(1);
  const [csvStatus, setCsvStatus] = useState("");
  const [csvBusy, setCsvBusy] = useState(false);

  const loadAll = async () => {
    const [cfg, ps, subs, fb] = await Promise.all([
      getLiveConfig(),
      listParticipants(),
      listSubmissions(),
      listFeedback(),
    ]);
    setConfig(cfg);
    setParticipants(ps);
    setSubmissions(subs);
    setFeedback(fb);
  };

  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === ADMIN_PASSCODE) {
      setAuthed(true);
      setAuthError("");
    } else {
      setAuthError("Incorrect coordinator passcode.");
    }
  };

  const handleUpdateConfig = async (partial: Partial<LiveConfig>) => {
    const next = await updateLiveConfig(partial);
    setConfig(next);
  };

  const rotateCode = () => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    handleUpdateConfig({ attendanceCode: code });
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim() || !config) return;
    setAnnBusy(true);
    setAnnStatus("");
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode: passInput.trim() || ADMIN_PASSCODE,
          title: annTitle.trim(),
          body: annBody.trim(),
          day: config.activeDay,
          author: "Prof. Vijayakala · FDP Coordinator",
          sendEmail: annSendEmail,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        emailedCount?: number;
        warning?: string;
        error?: string;
      };
      if (!res.ok) {
        setAnnStatus(data.error || "Failed to publish broadcast.");
        return;
      }
      setAnnTitle("");
      setAnnBody("");
      if (data.warning) {
        setAnnStatus(data.warning);
      } else if (annSendEmail) {
        setAnnStatus(`Published to Hub & emailed ${data.emailedCount ?? 0} participants.`);
      } else {
        setAnnStatus("Published live to Faculty Hub.");
      }
    } catch {
      setAnnStatus("Network error while broadcasting.");
    } finally {
      setAnnBusy(false);
    }
  };

  const handleTeamsCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvBusy(true);
    setCsvStatus("");
    try {
      const raw = await file.text();
      // Extract every email address appearing in the MS Teams Attendance Report CSV
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const found = Array.from(new Set((raw.match(emailRegex) || []).map((m) => m.toLowerCase())));
      if (found.length === 0) {
        setCsvStatus("No email addresses found in that CSV. Make sure it's a Teams Attendance Report.");
        return;
      }
      const { matchedCount } = await applyTeamsCsvAttendance(csvDay, found);
      setCsvStatus(
        `Parsed ${found.length} Teams emails → Verified & marked ${matchedCount} registered participants for Day 0${csvDay}.`
      );
      await loadAll();
    } catch {
      setCsvStatus("Could not parse Teams CSV file.");
    } finally {
      setCsvBusy(false);
      e.target.value = "";
    }
  };

  const exportCsv = () => {
    const header = [
      "Cert ID",
      "Full Name",
      "Certificate Name",
      "Email",
      "Mobile",
      "Designation",
      "Department",
      "Institution",
      "City & State",
      "Experience",
      "GenAI Level",
      "Expectations",
      "Heard Via",
      "Days Attended",
      "Attendance %",
      "Certificate Eligible",
    ];
    const rows = participants.map((p) => {
      const pct = Math.round((p.attendedDays.length / 5) * 100);
      return [
        p.certId,
        `"${p.name || ""}"`,
        `"${p.certificateName || p.name || ""}"`,
        p.email,
        `"${p.phone || ""}"`,
        `"${p.designation || ""}"`,
        `"${p.department || ""}"`,
        `"${p.institution || ""}"`,
        `"${p.cityState || ""}"`,
        `"${p.experience || ""}"`,
        `"${p.priorExposure || ""}"`,
        `"${(p.expectations || "").replace(/"/g, '""')}"`,
        `"${p.referralSource || ""}"`,
        `"${p.attendedDays.join(",")}"`,
        `${pct}%`,
        p.attendedDays.length >= 4 ? "YES" : "NO",
      ].join(",");
    });
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "NCET-Beyond-GenAI-FDP-Attendance.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const eligibleCount = participants.filter((p) => p.attendedDays.length >= 4).length;
  const avgRating = feedback.length
    ? (feedback.reduce((acc, f) => acc + f.rating, 0) / feedback.length).toFixed(1)
    : "—";

  return (
    <div className="min-h-screen bg-transparent text-[#f2f5fa]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 pb-24 pt-28 sm:px-10">
        {!authed ? (
          <div className="mx-auto max-w-md pt-12">
            <div className="bento-card rounded-3xl p-8 sm:p-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#bcd1f5]/15 bg-[#bcd1f5]/[0.04] px-3 py-1 font-mono text-[10px] tracking-wider text-[#a6c1ee]">
                <Shield className="h-3 w-3" />
                COORDINATOR STAGE CONTROLLER
              </div>
              <h1 className="heading-saltmere mt-5 text-3xl text-white">
                Coordinator{" "}
                <span className="font-editorial italic text-[#c8daf7]">Access</span>
              </h1>
              <p className="mt-2.5 text-xs font-light leading-relaxed text-[#8d9ab0]">
                Authorised FDP coordinators only. Enter your coordinator passcode to manage live
                sessions, attendance codes, and broadcasts.
              </p>
              <form onSubmit={handleAuth} className="mt-7 space-y-3.5">
                <input
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Enter coordinator passcode"
                  className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                />
                {authError && <p className="text-xs text-rose-300">{authError}</p>}
                <button
                  type="submit"
                  className="btn-cerulean w-full rounded-full py-3 text-sm font-medium"
                >
                  Unlock Controller
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#bcd1f5]/[0.08] pb-8">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                  NCET CSE (AI &amp; ML) ·{" "}
                  {isFirebaseConfigured ? "Firebase Connected" : "Awaiting Firebase Keys"}
                </p>
                <h1 className="heading-saltmere mt-2 text-3xl text-white sm:text-4xl">
                  Stage{" "}
                  <span className="font-editorial italic text-[#c8daf7]">Controller</span>
                </h1>
              </div>
              <div className="no-print flex flex-wrap gap-3">
                <button
                  onClick={exportCsv}
                  className="inline-flex items-center gap-2 rounded-full border border-[#bcd1f5]/15 bg-[#bcd1f5]/[0.03] px-4 py-2 text-xs text-[#edf1f7] transition hover:border-[#bcd1f5]/35"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="btn-cerulean inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Dept. Report
                </button>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Registered Faculty", value: participants.length, icon: Users },
                { label: "80% Cert Eligible", value: eligibleCount, icon: CheckCircle2 },
                { label: "Task Submissions", value: submissions.length, icon: FileCheck2 },
                { label: "Avg Rating", value: `${avgRating} / 5`, icon: Radio },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div key={kpi.label} className="bento-card rounded-2xl p-6">
                    <div className="flex items-center justify-between text-xs text-[#8d9ab0]">
                      <span>{kpi.label}</span>
                      <Icon className="h-4 w-4 text-[#8cb2f0]" />
                    </div>
                    <p className="mt-3 font-mono text-2xl text-white">{kpi.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Live Stage Controls */}
            {config && (
              <section className="no-print space-y-6">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                    01 · Live Session Controls
                  </p>
                  <h2 className="heading-saltmere mt-1.5 text-2xl text-white">
                    Active Day, Teams &amp; Attendance Code
                  </h2>
                </div>

                <div className="bento-card space-y-7 rounded-2xl p-7 sm:p-9">
                  <div>
                    <label className="mb-3 block font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                      Active Programme Day
                    </label>
                    <div className="flex flex-wrap gap-2.5">
                      {FDP_DAYS.map((d) => (
                        <button
                          key={d.day}
                          onClick={() => handleUpdateConfig({ activeDay: d.day })}
                          className={`rounded-full border px-4 py-1.5 font-mono text-xs transition ${
                            config.activeDay === d.day
                              ? "border-[#a6c1ee]/50 bg-[#a6c1ee]/15 text-white"
                              : "border-[#bcd1f5]/10 text-[#8d9ab0] hover:border-[#bcd1f5]/25"
                          }`}
                        >
                          Day 0{d.day}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      onClick={() => handleUpdateConfig({ sessionLive: !config.sessionLive })}
                      className={`rounded-xl border p-4 text-left text-xs transition ${
                        config.sessionLive
                          ? "border-[#8cb2f0]/50 bg-[#8cb2f0]/12 text-white"
                          : "border-[#bcd1f5]/10 bg-[#bcd1f5]/[0.02] text-[#9ca9bf]"
                      }`}
                    >
                      <p className="font-mono text-[10px] uppercase text-[#6e7c94]">Session Status</p>
                      <p className="mt-1.5 font-medium">
                        {config.sessionLive ? "● Live on Microsoft Teams" : "○ Standby / Scheduled"}
                      </p>
                    </button>

                    <button
                      onClick={() => handleUpdateConfig({ attendanceOpen: !config.attendanceOpen })}
                      className={`rounded-xl border p-4 text-left text-xs transition ${
                        config.attendanceOpen
                          ? "border-[#8cb2f0]/50 bg-[#8cb2f0]/12 text-white"
                          : "border-[#bcd1f5]/10 bg-[#bcd1f5]/[0.02] text-[#9ca9bf]"
                      }`}
                    >
                      <p className="font-mono text-[10px] uppercase text-[#6e7c94]">
                        Attendance Window
                      </p>
                      <p className="mt-1.5 font-medium">
                        {config.attendanceOpen ? "Open for Check-In" : "Closed"}
                      </p>
                    </button>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                        Daily 4-Digit Code
                      </label>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="text"
                          value={config.attendanceCode}
                          onChange={(e) => handleUpdateConfig({ attendanceCode: e.target.value })}
                          className="w-36 rounded-xl border border-[#bcd1f5]/15 bg-[#bcd1f5]/[0.04] px-4 py-2.5 font-mono text-lg tracking-widest text-[#a6c1ee] outline-none focus:border-[#8cb2f0]"
                        />
                        <button
                          onClick={rotateCode}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#bcd1f5]/12 px-3.5 py-2.5 text-xs text-[#c7d3e6] hover:border-[#bcd1f5]/30"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Rotate
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                        Microsoft Teams URL
                      </label>
                      <input
                        type="url"
                        value={config.teamsUrl}
                        onChange={(e) => handleUpdateConfig({ teamsUrl: e.target.value })}
                        className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-xs text-white outline-none focus:border-[#8cb2f0]"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Broadcast Composer */}
            {config && (
              <section className="no-print space-y-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                  <Megaphone className="h-3.5 w-3.5" />
                  02 · Live Broadcast
                </div>
                <div className="bento-card rounded-2xl p-7 sm:p-9">
                  <h2 className="text-lg font-normal text-white">Post Notice to Faculty Hub</h2>
                  <p className="mt-1 text-xs font-light text-[#8d9ab0]">
                    Appears immediately inside every participant&apos;s Hub.
                  </p>
                  <form onSubmit={handleBroadcast} className="mt-5 space-y-4">
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Headline (e.g., Day 03 starting in 10 mins — Attendance open)"
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                    <textarea
                      rows={3}
                      required
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="Message body, links, or session notes..."
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] p-4 text-sm font-light text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                    <label className="flex items-center gap-2.5 text-xs text-[#c7d3e6]">
                      <input
                        type="checkbox"
                        checked={annSendEmail}
                        onChange={(e) => setAnnSendEmail(e.target.checked)}
                        className="h-4 w-4 rounded border-[#bcd1f5]/25 bg-[#060910] accent-[#5a82cf]"
                      />
                      <Mail className="h-3.5 w-3.5 text-[#8cb2f0]" />
                      Also email this broadcast to all registered faculty ({participants.length})
                    </label>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="submit"
                        disabled={annBusy}
                        className="btn-cerulean rounded-full px-6 py-2.5 text-xs font-medium disabled:opacity-50"
                      >
                        {annBusy ? "Publishing..." : "Publish Broadcast"}
                      </button>
                      {annStatus && <span className="text-xs text-[#a6c1ee]">{annStatus}</span>}
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* Microsoft Teams CSV Attendance Cross-Verifier */}
            <section className="no-print space-y-6">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                <Upload className="h-3.5 w-3.5" />
                03 · Microsoft Teams Attendance Cross-Verification
              </div>
              <div className="bento-card rounded-2xl p-7 sm:p-9">
                <h2 className="text-lg font-normal text-white">
                  Upload Teams Meeting Attendance CSV
                </h2>
                <p className="mt-1.5 max-w-2xl text-xs font-light leading-relaxed text-[#8d9ab0]">
                  Download the Attendance Report (.csv) from Microsoft Teams after each evening&apos;s
                  session and upload it here. We automatically match attendee emails against
                  registered faculty and mark them <strong className="text-white">Teams-Verified</strong>{" "}
                  for that day — zero fake code sharing.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <select
                    value={csvDay}
                    onChange={(e) => setCsvDay(Number(e.target.value))}
                    className="rounded-xl border border-[#bcd1f5]/15 bg-[#0c121e] px-4 py-2.5 font-mono text-xs text-white outline-none"
                  >
                    {FDP_DAYS.map((d) => (
                      <option key={d.day} value={d.day}>
                        Day 0{d.day} — {d.shortTheme}
                      </option>
                    ))}
                  </select>

                  <label className="btn-cerulean inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium">
                    <Upload className="h-3.5 w-3.5" />
                    {csvBusy ? "Verifying CSV..." : "Upload Teams CSV"}
                    <input
                      type="file"
                      accept=".csv,.tsv,.txt"
                      onChange={handleTeamsCsvUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {csvStatus && <p className="mt-4 text-xs text-[#a6c1ee]">{csvStatus}</p>}
              </div>
            </section>

            {/* Attendance Ledger */}
            <section className="space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                  03 · Departmental Attendance Ledger
                </p>
                <h2 className="heading-saltmere mt-1.5 text-2xl text-white">
                  Registered Participants ({participants.length})
                </h2>
                <p className="mt-1 text-xs font-light text-[#8d9ab0]">
                  {FDP_INFO.title} · {FDP_INFO.dates} · {FDP_INFO.shortInstitution}
                </p>
              </div>

              <div className="bento-card overflow-hidden rounded-2xl p-6 sm:p-8">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#bcd1f5]/10 font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                      <tr>
                        <th className="py-3 pr-4">Participant</th>
                        <th className="py-3 pr-4">Institution / Dept</th>
                        <th className="py-3 pr-4">Cert ID</th>
                        <th className="py-3 pr-4">Attendance</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#bcd1f5]/[0.06] text-[#c7d3e6]">
                      {participants.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-[#6e7c94]">
                            No registrations yet. Participants will appear here live as they
                            register.
                          </td>
                        </tr>
                      ) : (
                        participants.map((p) => {
                          const pct = Math.round((p.attendedDays.length / 5) * 100);
                          return (
                            <tr key={p.id}>
                              <td className="py-4 pr-4">
                                <p className="font-medium text-white">{p.name}</p>
                                <p className="text-[11px] text-[#6e7c94]">{p.email}</p>
                              </td>
                              <td className="py-4 pr-4">
                                <p>{p.institution}</p>
                                <p className="text-[11px] text-[#6e7c94]">
                                  {p.designation} · {p.department}
                                </p>
                              </td>
                              <td className="py-4 pr-4 font-mono text-[11px] text-[#a6c1ee]">
                                {p.certId}
                              </td>
                              <td className="py-4 pr-4 font-mono">
                                {p.attendedDays.length}/5 ({pct}%)
                              </td>
                              <td className="py-4">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                                    p.attendedDays.length >= 4
                                      ? "border-[#8cb2f0]/40 bg-[#8cb2f0]/15 text-[#c8daf7]"
                                      : "border-[#bcd1f5]/10 text-[#6e7c94]"
                                  }`}
                                >
                                  {p.attendedDays.length >= 4 ? "ELIGIBLE" : "IN PROGRESS"}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Guided Activity Submissions */}
            <section className="no-print space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                  04 · Practical Reflections
                </p>
                <h2 className="heading-saltmere mt-1.5 text-2xl text-white">
                  Submissions ({submissions.length})
                </h2>
              </div>

              <div className="bento-card rounded-2xl p-6 sm:p-8">
                {submissions.length === 0 ? (
                  <p className="py-4 text-xs text-[#6e7c94]">No submissions yet.</p>
                ) : (
                  <div className="divide-y divide-[#bcd1f5]/[0.07]">
                    {submissions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-start justify-between gap-4 py-5 first:pt-0 last:pb-0"
                      >
                        <div className="max-w-2xl">
                          <p className="font-mono text-[11px] text-[#8cb2f0]">
                            DAY 0{s.day} · {s.participantName} ({s.participantInstitution})
                          </p>
                          <p className="mt-2 text-sm font-light leading-relaxed text-[#c7d3e6]">
                            {s.responseText}
                          </p>
                          {s.linkUrl && (
                            <a
                              href={s.linkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-block font-mono text-[11px] text-[#a6c1ee] underline"
                            >
                              {s.linkUrl}
                            </a>
                          )}
                        </div>
                        <button
                          onClick={async () => {
                            await reviewSubmission(s.id, "Verified by FDP Coordinator");
                            loadAll();
                          }}
                          disabled={s.status === "reviewed"}
                          className="rounded-full border border-[#bcd1f5]/15 px-4 py-1.5 text-[11px] text-white transition hover:border-[#a6c1ee]/45 disabled:border-[#8cb2f0]/30 disabled:text-[#a6c1ee]"
                        >
                          {s.status === "reviewed" ? "✓ Reviewed" : "Mark Reviewed"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
