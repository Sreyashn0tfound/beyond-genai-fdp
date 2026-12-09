"use client";

import React, { useEffect, useState } from "react";
import { Download, RefreshCw, Printer, Upload, Mail, FileText } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";
import {
  getLiveConfig,
  updateLiveConfig,
  listParticipants,
  listSubmissions,
  listFeedback,
  reviewSubmission,
  fetchSubmissionPdfUrl,
  applyTeamsCsvAttendance,
  isFirebaseConfigured,
  type LiveConfig,
  type Participant,
  type AssignmentSubmission,
  type FeedbackEntry,
} from "@/lib/store";

export default function AdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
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
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { authenticated: boolean; role?: string | null }) => {
        if (data.authenticated && data.role === "admin") {
          setAuthed(true);
        } else {
          setAuthed(false);
        }
      })
      .catch(() => setAuthed(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminEmail.trim(), password: adminPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; role?: string; error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Invalid credentials.");
        return;
      }
      if (data.role !== "admin") {
        setAuthError("This account does not have coordinator admin access.");
        return;
      }
      window.dispatchEvent(new Event("fdp-auth-change"));
      setAuthed(true);
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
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
        setAnnStatus(`Published to Hub and emailed ${data.emailedCount ?? 0} participants`);
      } else {
        setAnnStatus("Published live to Faculty hub");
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
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const found = Array.from(new Set((raw.match(emailRegex) || []).map((m) => m.toLowerCase())));
      if (found.length === 0) {
        setCsvStatus("No email addresses found in that CSV.");
        return;
      }
      const { matchedCount } = await applyTeamsCsvAttendance(csvDay, found);
      setCsvStatus(
        `Parsed ${found.length} Teams emails and verified ${matchedCount} registered participants for Day ${csvDay}`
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
      "Full Name",
      "Display Name",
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
      "80% Met",
    ];
    const rows = participants.map((p) => {
      const pct = Math.round((p.attendedDays.length / 5) * 100);
      return [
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
    <div className="min-h-screen bg-[#0b0d12] text-[#eef0f5]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 pb-24 pt-28 sm:px-8">
        {checkingAuth ? (
          <div className="py-24 text-center font-mono text-[13px] text-[#7a8296]">
            Verifying coordinator session
          </div>
        ) : !authed ? (
          <div className="mx-auto max-w-md pt-12">
            <div className="surface-card p-8">
              <p className="font-mono text-[12px] text-[#7a8296]">Coordinator console</p>
              <h1 className="heading-display mt-2 text-[28px] text-[#eef0f5]">Admin sign in</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
                Sign in with your authorised coordinator email and password to manage live
                sessions, attendance codes and broadcasts.
              </p>
              <form onSubmit={handleAuth} className="mt-6 space-y-4">
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Coordinator email"
                  className="field-input h-11 px-3.5 text-[14px]"
                />
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Password"
                  className="field-input h-11 px-3.5 text-[14px]"
                />
                {authError && <p className="text-[13px] text-[#e5484d]">{authError}</p>}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="btn-primary h-11 w-full text-[14px]"
                >
                  {authBusy ? "Signing in" : "Sign in"}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#eef0f5]/[0.08] pb-8">
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">
                  NCET CSE (AI &amp; ML) ·{" "}
                  {isFirebaseConfigured ? "Firebase connected" : "Awaiting Firebase keys"}
                </p>
                <h1 className="heading-display mt-2 text-[32px] text-[#eef0f5]">
                  Coordinator console
                </h1>
              </div>
              <div className="no-print flex flex-wrap gap-3">
                <button
                  onClick={exportCsv}
                  className="btn-secondary inline-flex h-10 items-center gap-2 px-4 text-[13px] font-medium"
                >
                  <Download className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
                  Export CSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="btn-primary inline-flex h-10 items-center gap-2 px-4 text-[13px]"
                >
                  <Printer className="h-4 w-4" strokeWidth={1.5} />
                  Print report
                </button>
              </div>
            </div>

            {/* Clean Numeric Stat Row (no decorative icons/sparklines) */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Registered faculty", value: String(participants.length) },
                { label: "80%+ attendance", value: String(eligibleCount) },
                { label: "Task submissions", value: String(submissions.length) },
                { label: "Average rating", value: `${avgRating} / 5` },
              ].map((kpi) => (
                <div key={kpi.label} className="surface-card p-5">
                  <p className="text-[13px] text-[#a3a9b8]">{kpi.label}</p>
                  <p className="mt-3 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* 01 Live Session Controls */}
            {config && (
              <section className="no-print space-y-5">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">01 · Session controls</p>
                  <h2 className="heading-display mt-1 text-[24px] text-[#eef0f5]">
                    Active day, Teams link and attendance code
                  </h2>
                </div>

                <div className="surface-card space-y-6 p-6 sm:p-8">
                  <div>
                    <label className="mb-2.5 block text-[13px] text-[#a3a9b8]">Active day</label>
                    <div className="flex flex-wrap gap-2">
                      {FDP_DAYS.map((d) => (
                        <button
                          key={d.day}
                          onClick={() => handleUpdateConfig({ activeDay: d.day })}
                          className={`h-9 rounded-[8px] border px-3.5 font-mono text-[13px] tabular-nums transition-colors ${
                            config.activeDay === d.day
                              ? "border-[#6a95e8] bg-[#1a1e28] text-[#eef0f5]"
                              : "border-[#eef0f5]/[0.08] text-[#a3a9b8] hover:border-[#eef0f5]/[0.16]"
                          }`}
                        >
                          Day {d.day}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      onClick={() => handleUpdateConfig({ sessionLive: !config.sessionLive })}
                      className={`rounded-[10px] border p-4 text-left transition-colors ${
                        config.sessionLive
                          ? "border-[#4cc38a]/50 bg-[#1a1e28] text-[#eef0f5]"
                          : "border-[#eef0f5]/[0.08] bg-[#11141c] text-[#a3a9b8]"
                      }`}
                    >
                      <p className="text-[12px] text-[#7a8296]">Session status</p>
                      <p className="mt-1 text-[14px] font-medium">
                        {config.sessionLive ? "Live on Microsoft Teams" : "Standby"}
                      </p>
                    </button>

                    <button
                      onClick={() => handleUpdateConfig({ attendanceOpen: !config.attendanceOpen })}
                      className={`rounded-[10px] border p-4 text-left transition-colors ${
                        config.attendanceOpen
                          ? "border-[#6a95e8]/60 bg-[#1a1e28] text-[#eef0f5]"
                          : "border-[#eef0f5]/[0.08] bg-[#11141c] text-[#a3a9b8]"
                      }`}
                    >
                      <p className="text-[12px] text-[#7a8296]">Attendance window</p>
                      <p className="mt-1 text-[14px] font-medium">
                        {config.attendanceOpen ? "Open for check-in" : "Closed"}
                      </p>
                    </button>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                        Daily 4-digit code
                      </label>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="text"
                          value={config.attendanceCode}
                          onChange={(e) => handleUpdateConfig({ attendanceCode: e.target.value })}
                          className="field-input h-11 w-36 px-3.5 font-mono text-[16px] tracking-widest tabular-nums"
                        />
                        <button
                          onClick={rotateCode}
                          className="btn-secondary inline-flex h-11 items-center gap-2 px-4 text-[13px]"
                        >
                          <RefreshCw className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
                          Rotate
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                        Microsoft Teams URL
                      </label>
                      <input
                        type="url"
                        value={config.teamsUrl}
                        onChange={(e) => handleUpdateConfig({ teamsUrl: e.target.value })}
                        placeholder="https://teams.microsoft.com/..."
                        className="field-input h-11 px-3.5 text-[14px]"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 02 Broadcast */}
            {config && (
              <section className="no-print space-y-5">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">02 · Broadcasts</p>
                  <h2 className="heading-display mt-1 text-[24px] text-[#eef0f5]">
                    Post notice to Faculty hub
                  </h2>
                </div>

                <div className="surface-card p-6 sm:p-8">
                  <form onSubmit={handleBroadcast} className="space-y-4">
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Broadcast headline"
                      className="field-input h-11 px-3.5 text-[14px]"
                    />
                    <textarea
                      rows={3}
                      required
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="Announcement details or session links"
                      className="field-input p-3.5 text-[14px]"
                    />
                    <label className="flex items-center gap-2.5 text-[13px] text-[#a3a9b8]">
                      <input
                        type="checkbox"
                        checked={annSendEmail}
                        onChange={(e) => setAnnSendEmail(e.target.checked)}
                        className="h-4 w-4 rounded border-[#eef0f5]/20 bg-[#0b0d14] accent-[#6a95e8]"
                      />
                      <Mail className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                      Email all registered faculty ({participants.length})
                    </label>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="submit"
                        disabled={annBusy}
                        className="btn-primary h-10 px-5 text-[13px]"
                      >
                        {annBusy ? "Publishing" : "Publish broadcast"}
                      </button>
                      {annStatus && <span className="text-[13px] text-[#a3a9b8]">{annStatus}</span>}
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* 03 Teams CSV Cross-Verifier */}
            <section className="no-print space-y-5">
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">
                  03 · Attendance verification
                </p>
                <h2 className="heading-display mt-1 text-[24px] text-[#eef0f5]">
                  Upload Microsoft Teams attendance CSV
                </h2>
              </div>

              <div className="surface-card p-6 sm:p-8">
                <p className="max-w-2xl text-[14px] leading-relaxed text-[#a3a9b8]">
                  Download the attendance report (.csv) from Microsoft Teams after each session and
                  upload it here to cross-verify registered faculty automatically.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <select
                    value={csvDay}
                    onChange={(e) => setCsvDay(Number(e.target.value))}
                    className="field-input h-10 w-64 px-3.5 font-mono text-[13px]"
                  >
                    {FDP_DAYS.map((d) => (
                      <option key={d.day} value={d.day}>
                        Day {d.day} — {d.shortTheme}
                      </option>
                    ))}
                  </select>

                  <label className="btn-primary inline-flex h-10 cursor-pointer items-center gap-2 px-5 text-[13px]">
                    <Upload className="h-4 w-4" strokeWidth={1.5} />
                    {csvBusy ? "Verifying CSV" : "Upload Teams CSV"}
                    <input
                      type="file"
                      accept=".csv,.tsv,.txt"
                      onChange={handleTeamsCsvUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {csvStatus && <p className="mt-4 text-[13px] text-[#4cc38a]">{csvStatus}</p>}
              </div>
            </section>

            {/* 04 Registered Participants */}
            <section className="space-y-5">
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">04 · Attendance ledger</p>
                <h2 className="heading-display mt-1 text-[24px] tabular-nums text-[#eef0f5]">
                  Registered participants ({participants.length})
                </h2>
                <p className="mt-1 text-[13px] text-[#7a8296]">
                  {FDP_INFO.title} · {FDP_INFO.dates} · {FDP_INFO.shortInstitution}
                </p>
              </div>

              <div className="surface-card overflow-hidden p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-[#eef0f5]/[0.08] font-mono text-[12px] text-[#7a8296]">
                      <tr>
                        <th className="py-3 pr-4 font-normal">Participant</th>
                        <th className="py-3 pr-4 font-normal">Institution / Dept</th>
                        <th className="py-3 pr-4 text-right font-normal">Attendance</th>
                        <th className="py-3 text-right font-normal">80% Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef0f5]/[0.06] text-[#a3a9b8]">
                      {participants.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-[#7a8296]">
                            No registrations yet.
                          </td>
                        </tr>
                      ) : (
                        participants.map((p) => {
                          const pct = Math.round((p.attendedDays.length / 5) * 100);
                          return (
                            <tr key={p.id} className="transition-colors hover:bg-[#1a1e28]/60">
                              <td className="py-3.5 pr-4">
                                <p className="font-medium text-[#eef0f5]">
                                  {p.certificateName || p.name || p.email}
                                </p>
                                <p className="text-[12px] text-[#7a8296]">{p.email}</p>
                              </td>
                              <td className="py-3.5 pr-4">
                                <p className="text-[#eef0f5]">{p.institution || "—"}</p>
                                <p className="text-[12px] text-[#7a8296]">
                                  {p.designation} · {p.department}
                                </p>
                              </td>
                              <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#eef0f5]">
                                {p.attendedDays.length}/5 ({pct}%)
                              </td>
                              <td className="py-3.5 text-right font-mono text-[12px]">
                                <span
                                  className={
                                    p.attendedDays.length >= 4
                                      ? "text-[#4cc38a]"
                                      : "text-[#7a8296]"
                                  }
                                >
                                  {p.attendedDays.length >= 4 ? "80% met" : "In progress"}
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

            {/* 05 Submissions */}
            <section className="no-print space-y-5">
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">05 · Practical reflections</p>
                <h2 className="heading-display mt-1 text-[24px] tabular-nums text-[#eef0f5]">
                  Submissions ({submissions.length})
                </h2>
              </div>

              <div className="surface-card p-6">
                {submissions.length === 0 ? (
                  <p className="py-4 text-[14px] text-[#7a8296]">No submissions yet.</p>
                ) : (
                  <div className="divide-y divide-[#eef0f5]/[0.08]">
                    {submissions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-start justify-between gap-4 py-5 first:pt-0 last:pb-0"
                      >
                        <div className="max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#7a8296]">
                            <span>
                              Day {s.day} · {s.participantName} ({s.participantInstitution})
                            </span>
                            {s.marks !== undefined && (
                              <span className="rounded-[6px] border border-[#4cc38a]/40 bg-[#4cc38a]/10 px-2 py-0.5 text-[11px] text-[#4cc38a]">
                                {s.marks} / {s.maxMarks || 10}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
                            {s.responseText}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-3">
                            {s.pdfName && s.pdfChunkCount ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const url = await fetchSubmissionPdfUrl(s.id, s.pdfChunkCount!);
                                    window.open(url, "_blank");
                                  } catch {
                                    alert("Could not open PDF.");
                                  }
                                }}
                                className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 font-mono text-[12px]"
                              >
                                <FileText className="h-3.5 w-3.5 text-[#6a95e8]" strokeWidth={1.5} />
                                {s.pdfName}
                              </button>
                            ) : null}
                            {s.linkUrl && (
                              <a
                                href={s.linkUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block font-mono text-[12px] text-[#6a95e8] underline"
                              >
                                {s.linkUrl}
                              </a>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            await reviewSubmission(s.id, "Verified by FDP Coordinator");
                            loadAll();
                          }}
                          disabled={s.status === "reviewed"}
                          className="btn-secondary h-9 px-3.5 text-[12px] disabled:text-[#4cc38a]"
                        >
                          {s.status === "reviewed" ? "Reviewed" : "Mark reviewed"}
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
