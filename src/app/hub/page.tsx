"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Video,
  CheckCircle2,
  Megaphone,
  MessageSquare,
  FileText,
  Award,
  ThumbsUp,
  Send,
  ExternalLink,
  Printer,
  LogOut,
  Lock,
  Sparkles,
  BookOpen,
  Star,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";
import {
  markAttendance,
  subscribeLiveConfig,
  subscribeAnnouncements,
  subscribeMessages,
  postLoungeMessage,
  upvoteMessage,
  submitAssignment,
  listSubmissions,
  submitFeedback,
  isFirebaseConfigured,
  type Participant,
  type LiveConfig,
  type Announcement,
  type LoungeMessage,
  type AssignmentSubmission,
} from "@/lib/store";

export default function FacultyHubPage() {
  const router = useRouter();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loadingUser, setLoadingUser] = useState(true);

  const [config, setConfig] = useState<LiveConfig | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [messages, setMessages] = useState<LoungeMessage[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);

  const [selectedDay, setSelectedDay] = useState<number>(1);

  // Attendance
  const [codeInput, setCodeInput] = useState("");
  const [takeawayInput, setTakeawayInput] = useState("");
  const [attStatus, setAttStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Lounge
  const [msgType, setMsgType] = useState<"question" | "chat">("question");
  const [msgText, setMsgText] = useState("");

  // Task
  const [taskText, setTaskText] = useState("");
  const [taskLink, setTaskLink] = useState("");
  const [taskSaved, setTaskSaved] = useState(false);

  // Feedback
  const [fbRating, setFbRating] = useState(5);
  const [fbTakeaway, setFbTakeaway] = useState("");
  const [fbSaved, setFbSaved] = useState(false);

  useEffect(() => {
    const unsubCfg = subscribeLiveConfig((cfg) => {
      setConfig(cfg);
      setSelectedDay(cfg.activeDay || 1);
    });
    const unsubAnn = subscribeAnnouncements(setAnnouncements);
    const unsubMsg = subscribeMessages(setMessages);
    listSubmissions().then(setSubmissions);

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { authenticated: boolean; participant: Participant | null }) => {
        if (data.authenticated && data.participant && !data.participant.profileCompleted) {
          router.replace("/onboarding");
          return;
        }
        setParticipant(data.authenticated ? data.participant : null);
      })
      .catch(() => setParticipant(null))
      .finally(() => setLoadingUser(false));

    return () => {
      unsubCfg();
      unsubAnn();
      unsubMsg();
    };
  }, [router]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        participant?: Participant;
        error?: string;
      };
      if (!res.ok || !data.participant) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      window.dispatchEvent(new Event("fdp-auth-change"));
      if (!data.participant.profileCompleted) {
        router.push("/onboarding");
        return;
      }
      setParticipant(data.participant);
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setParticipant(null);
    window.dispatchEvent(new Event("fdp-auth-change"));
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participant || !config) return;
    const res = await markAttendance(
      participant.email,
      config.activeDay,
      codeInput,
      takeawayInput
    );
    setAttStatus({ ok: res.ok, msg: res.message });
    if (res.ok && res.participant) {
      setParticipant(res.participant);
      setCodeInput("");
      setTakeawayInput("");
    }
  };

  const handlePostMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participant || !msgText.trim()) return;
    await postLoungeMessage({
      day: selectedDay,
      type: msgType,
      authorName: participant.name,
      authorDept: `${participant.department} · ${participant.institution.slice(0, 18)}`,
      text: msgText.trim(),
    });
    setMsgText("");
  };

  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participant || !taskText.trim()) return;
    const created = await submitAssignment({
      participantEmail: participant.email,
      participantName: participant.name,
      participantInstitution: participant.institution,
      day: selectedDay,
      responseText: taskText.trim(),
      linkUrl: taskLink.trim() || undefined,
    });
    setSubmissions((prev) => [created, ...prev]);
    setTaskText("");
    setTaskLink("");
    setTaskSaved(true);
    setTimeout(() => setTaskSaved(false), 3000);
  };

  const handleSubmitFeedback = async (e: React.FormEvent, isOverall: boolean) => {
    e.preventDefault();
    if (!participant || !fbTakeaway.trim()) return;
    await submitFeedback({
      participantEmail: participant.email,
      participantName: participant.name,
      day: isOverall ? 0 : selectedDay,
      rating: fbRating,
      takeaway: fbTakeaway.trim(),
    });
    if (isOverall) {
      setParticipant({ ...participant, postFeedbackSubmitted: true });
    }
    setFbTakeaway("");
    setFbSaved(true);
    setTimeout(() => setFbSaved(false), 3000);
  };

  const activeDayData = FDP_DAYS.find((d) => d.day === selectedDay) ?? FDP_DAYS[0];
  const attendancePct = participant
    ? Math.round((participant.attendedDays.length / 5) * 100)
    : 0;
  const eligibleForCert = participant ? participant.attendedDays.length >= 4 : false;
  const mySubmissions = participant
    ? submissions.filter((s) => s.participantEmail === participant.email)
    : [];

  const verifyUrl =
    typeof window !== "undefined" && participant
      ? `${window.location.origin}/verify/${participant.certId}`
      : `https://beyond-genai-ncet.vercel.app/verify/${participant?.certId ?? "NCET"}`;

  return (
    <div className="min-h-screen bg-transparent text-[#f2f5fa]">
      <Navbar />

      {loadingUser ? (
        <div className="py-36 text-center font-mono text-xs text-[#8d9ab0]">
          Loading Faculty Hub...
        </div>
      ) : !participant ? (
        /* ── CALM SIGN-IN GATE ── */
        <main className="relative flex min-h-screen items-center justify-center px-6 pt-16">
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
            style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060910]/60 via-[#060910]/85 to-[#060910]" />

          <div className="bento-card relative w-full max-w-md rounded-3xl p-8 sm:p-10">
            <div className="flex items-center gap-3">
              <BrandLogo size={38} />
              <div>
                <p className="font-mono text-[10px] tracking-wider text-[#a6c1ee]">
                  FACULTY HUB · {isFirebaseConfigured ? "SECURE SIGN IN" : "AWAITING KEYS"}
                </p>
                <h1 className="heading-saltmere text-2xl text-white">
                  Sign in to the <span className="font-editorial italic text-[#c8daf7]">Hub</span>
                </h1>
              </div>
            </div>

            <p className="mt-4 text-xs font-light leading-relaxed text-[#8d9ab0]">
              Sign in with your registered email and password to join Microsoft Teams, mark daily
              attendance, ask speaker questions, and download your E-Certificate.
            </p>
            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-3.5">
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="your.email@institution.edu"
                className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
              />
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
              />
              {loginError && <p className="text-xs text-rose-300">{loginError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="btn-cerulean w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
              >
                {authBusy ? "Signing In..." : "Sign In to Hub"}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#bcd1f5]/[0.08] pt-5 text-xs">
              <span className="text-[#6e7c94]">New participant?</span>
              <Link
                href="/?register=1"
                className="font-mono text-[11px] text-[#a6c1ee] underline-offset-4 hover:underline"
              >
                Register for FDP →
              </Link>
            </div>
          </div>
        </main>
      ) : (
        /* ── SPACIOUS SCROLLABLE FACULTY HUB ── */
        <>
          {/* Atmospheric Quiet Header */}
          <section className="no-print relative overflow-hidden border-b border-[#bcd1f5]/[0.08] pb-14 pt-28">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-top opacity-40"
              style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060910]/45 via-[#060910]/75 to-[#060910]" />

            <div className="relative mx-auto max-w-4xl px-6 sm:px-10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#bcd1f5]/15 bg-[#060910]/50 px-3 py-1 font-mono text-[11px] text-[#a6c1ee]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      config?.sessionLive ? "animate-pulse bg-[#8cb5ff]" : "bg-[#6e7c94]"
                    }`}
                  />
                  {config?.sessionLive
                    ? `LIVE NOW · DAY 0${config.activeDay}`
                    : `ACTIVE DAY 0${config?.activeDay ?? 1} · ${FDP_INFO.time}`}
                </span>

                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 text-xs text-[#8d9ab0] transition hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              <h1 className="heading-saltmere mt-6 text-3xl text-white sm:text-5xl">
                Good evening,{" "}
                <span className="font-editorial italic text-[#c8daf7]">{participant.name}</span>
              </h1>
              <p className="mt-2.5 text-sm font-light text-[#8d9ab0]">
                {participant.designation} · {participant.department} · {participant.institution}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href={config?.teamsUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-cerulean inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-medium"
                >
                  <Video className="h-3.5 w-3.5" />
                  Join Microsoft Teams Session
                </a>
                <a
                  href="#attendance"
                  className="rounded-full border border-[#bcd1f5]/15 bg-[#bcd1f5]/[0.03] px-5 py-3 text-xs text-[#c7d3e6] transition hover:border-[#bcd1f5]/30 hover:text-white"
                >
                  Attendance: {attendancePct}% ({participant.attendedDays.length}/5)
                </a>
              </div>
            </div>
          </section>

          {/* Floating Apple Liquid Glass Jump Pill */}
          <div className="no-print sticky top-20 z-40 px-4 py-3 sm:px-6">
            <div className="liquid-glass-nav mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-full px-5 py-2.5">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#a4b2c9]">
                <a href="#attendance" className="hover:text-white">
                  Attendance
                </a>
                <a href="#broadcasts" className="hover:text-white">
                  Broadcasts
                </a>
                <a href="#lounge" className="hover:text-white">
                  Q&amp;A Lounge
                </a>
                <a href="#task" className="hover:text-white">
                  Guided Task
                </a>
                <a href="#resources" className="hover:text-white">
                  Resources
                </a>
                <a href="#certificate" className="hover:text-white">
                  Certificate
                </a>
              </div>

              <div className="flex items-center gap-1">
                {FDP_DAYS.map((d) => (
                  <button
                    key={d.day}
                    onClick={() => setSelectedDay(d.day)}
                    className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition ${
                      selectedDay === d.day
                        ? "bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                        : "text-[#8d9ab0] hover:text-white"
                    }`}
                  >
                    D0{d.day}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Spacious Single-Column Editorial Scroll */}
          <main className="mx-auto max-w-4xl space-y-24 px-6 py-16 sm:px-10">
            {/* ── 01. ATTENDANCE & PROGRESS ── */}
            <section id="attendance" className="no-print scroll-mt-36">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                01 · Daily Attendance
              </p>
              <h2 className="heading-saltmere mt-2 text-2xl text-white sm:text-3xl">
                80% Attendance Ledger
              </h2>
              <p className="mt-2 max-w-xl text-sm font-light text-[#8d9ab0]">
                Enter the 4-digit code announced during today&apos;s Teams session. Completing at
                least 4 of 5 days unlocks your verified NCET E-Certificate.
              </p>

              <div className="bento-card mt-7 rounded-2xl p-7 sm:p-9">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm text-[#c7d3e6]">Programme Progress</span>
                  <span className="font-mono text-lg text-[#a6c1ee]">
                    {attendancePct}% · {participant.attendedDays.length} of 5 days
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-5 gap-3">
                  {FDP_DAYS.map((d) => {
                    const done = participant.attendedDays.includes(d.day);
                    return (
                      <div key={d.day} className="space-y-2">
                        <div
                          className={`h-1.5 rounded-full transition ${
                            done ? "bg-[#8cb2f0]" : "bg-[#bcd1f5]/12"
                          }`}
                        />
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className={done ? "text-[#edf1f7]" : "text-[#6e7c94]"}>
                            DAY 0{d.day}
                          </span>
                          {done && <CheckCircle2 className="h-3 w-3 text-[#8cb2f0]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleMarkAttendance} className="mt-8 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      required
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder={`Day 0${config?.activeDay ?? 1} live code`}
                      className="sm:w-44 rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 font-mono text-xs text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                    <input
                      type="text"
                      required
                      value={takeawayInput}
                      onChange={(e) => setTakeawayInput(e.target.value)}
                      placeholder="1-sentence key takeaway from today's session (proof of attendance)"
                      className="flex-1 rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-xs text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                    <button
                      type="submit"
                      className="btn-cerulean shrink-0 rounded-xl px-5 py-3 text-xs font-medium"
                    >
                      Verify Attendance
                    </button>
                  </div>
                </form>

                {attStatus && (
                  <p
                    className={`mt-3 text-xs ${
                      attStatus.ok ? "text-[#a6c1ee]" : "text-rose-300"
                    }`}
                  >
                    {attStatus.msg}
                  </p>
                )}
              </div>
            </section>

            {/* ── 02. COORDINATOR BROADCASTS ── */}
            <section id="broadcasts" className="no-print scroll-mt-36">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                <Megaphone className="h-3.5 w-3.5" />
                02 · Official Broadcasts
              </div>
              <h2 className="heading-saltmere mt-2 text-2xl text-white sm:text-3xl">
                Coordinator Updates
              </h2>

              <div className="mt-7 space-y-4">
                {announcements.length === 0 ? (
                  <div className="bento-card rounded-2xl p-6 text-xs font-light text-[#6e7c94]">
                    No broadcasts posted yet. Coordinator updates will appear here in real time.
                  </div>
                ) : (
                  announcements.map((a) => (
                    <div key={a.id} className="bento-card rounded-2xl p-6 sm:p-7">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#6e7c94]">
                        <span className="text-[#8cb2f0]">
                          {a.pinned ? "PINNED · " : ""}DAY 0{a.day}
                        </span>
                        <span>{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="mt-2 text-base font-medium text-white">{a.title}</h3>
                      <p className="mt-2 text-sm font-light leading-relaxed text-[#9ca9bf]">
                        {a.body}
                      </p>
                      <p className="mt-4 font-mono text-[11px] text-[#6e7c94]">{a.author}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* ── 03. LIVE LOUNGE & SPEAKER Q&A ── */}
            <section id="lounge" className="no-print scroll-mt-36">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                <MessageSquare className="h-3.5 w-3.5" />
                03 · Day 0{selectedDay} Session Lounge
              </div>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="heading-saltmere text-2xl text-white sm:text-3xl">
                    Live Q&amp;A &amp; Discussion
                  </h2>
                  <p className="mt-1.5 text-sm font-light text-[#8d9ab0]">
                    {activeDayData.speaker.name} · {activeDayData.theme}
                  </p>
                </div>

                <div className="flex rounded-full border border-[#bcd1f5]/12 p-1 text-xs">
                  <button
                    onClick={() => setMsgType("question")}
                    className={`rounded-full px-3.5 py-1 transition ${
                      msgType === "question"
                        ? "bg-[#a6c1ee]/18 text-white"
                        : "text-[#8d9ab0]"
                    }`}
                  >
                    Speaker Q&amp;A
                  </button>
                  <button
                    onClick={() => setMsgType("chat")}
                    className={`rounded-full px-3.5 py-1 transition ${
                      msgType === "chat"
                        ? "bg-[#a6c1ee]/18 text-white"
                        : "text-[#8d9ab0]"
                    }`}
                  >
                    Discussion
                  </button>
                </div>
              </div>

              <div className="bento-card mt-7 rounded-2xl p-6 sm:p-8">
                <form onSubmit={handlePostMessage} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={
                      msgType === "question"
                        ? "Submit a question for the 15-minute Q&A..."
                        : "Share a reflection or comment with fellow faculty..."
                    }
                    className="flex-1 rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                  />
                  <button
                    type="submit"
                    className="btn-cerulean inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-medium"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post
                  </button>
                </form>

                <div className="mt-7 divide-y divide-[#bcd1f5]/[0.07]">
                  {messages.length === 0 ? (
                    <p className="py-6 text-center text-xs font-light text-[#6e7c94]">
                      No questions or discussion notes yet. Be the first to post above.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-4 py-5 first:pt-2 last:pb-0"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="rounded-md border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.05] px-2 py-0.5 font-mono text-[10px] uppercase text-[#a6c1ee]">
                              {m.type === "question" ? "Q&A" : "Note"}
                            </span>
                            <span className="text-xs font-medium text-[#edf1f7]">{m.authorName}</span>
                            <span className="text-[11px] text-[#6e7c94]">{m.authorDept}</span>
                          </div>
                          <p className="mt-2 text-sm font-light leading-relaxed text-[#c7d3e6]">
                            {m.text}
                          </p>
                        </div>
                        <button
                          onClick={() => upvoteMessage(m.id)}
                          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#bcd1f5]/12 px-2.5 py-1.5 font-mono text-[11px] text-[#9ca9bf] transition hover:border-[#a6c1ee]/40 hover:text-white"
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {m.upvotes}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* ── 04. GUIDED ACTIVITY & SUBMISSIONS ── */}
            <section id="task" className="no-print scroll-mt-36">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                <FileText className="h-3.5 w-3.5" />
                04 · Day 0{selectedDay} Guided Activity
              </div>
              <h2 className="heading-saltmere mt-2 text-2xl text-white sm:text-3xl">
                Practical Reflection &amp; Submission
              </h2>

              <div className="bento-card mt-7 rounded-2xl p-7 sm:p-9">
                <p className="rounded-xl border border-[#bcd1f5]/[0.08] bg-[#bcd1f5]/[0.02] p-5 text-sm font-light leading-relaxed text-[#c7d3e6]">
                  {activeDayData.assignmentPrompt}
                </p>

                <form onSubmit={handleSubmitTask} className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-xs text-[#9ca9bf]">
                      Your Response / Workflow Outline
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={taskText}
                      onChange={(e) => setTaskText(e.target.value)}
                      placeholder="Write your reflection, RAG design, agent workflow, or Responsible AI checklist..."
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] p-4 text-sm font-light text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs text-[#9ca9bf]">
                      Optional Supporting Link (Google Drive, Colab, GitHub, or PDF URL)
                    </label>
                    <input
                      type="url"
                      value={taskLink}
                      onChange={(e) => setTaskLink(e.target.value)}
                      placeholder="https://colab.research.google.com/..."
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="submit"
                      className="btn-cerulean rounded-full px-6 py-2.5 text-xs font-medium"
                    >
                      Submit Day 0{selectedDay} Reflection
                    </button>
                    {taskSaved && (
                      <span className="text-xs text-[#a6c1ee]">Recorded for coordinator review.</span>
                    )}
                  </div>
                </form>

                {mySubmissions.length > 0 && (
                  <div className="mt-8 border-t border-[#bcd1f5]/[0.08] pt-6">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                      Your Past Submissions ({mySubmissions.length})
                    </p>
                    <div className="mt-4 space-y-3">
                      {mySubmissions.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-[#bcd1f5]/[0.08] bg-[#bcd1f5]/[0.02] p-4"
                        >
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span className="text-[#8cb2f0]">DAY 0{s.day}</span>
                            <span className="text-[#9ca9bf]">{s.status.toUpperCase()}</span>
                          </div>
                          <p className="mt-2 text-xs font-light leading-relaxed text-[#c7d3e6]">
                            {s.responseText}
                          </p>
                          {s.reviewerNote && (
                            <p className="mt-2 text-[11px] text-[#a6c1ee]">
                              Note: {s.reviewerNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ── 05. READING VAULT & FEEDBACK ── */}
            <section id="resources" className="no-print scroll-mt-36">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                <BookOpen className="h-3.5 w-3.5" />
                05 · Study Vault &amp; Feedback
              </div>
              <h2 className="heading-saltmere mt-2 text-2xl text-white sm:text-3xl">
                Curated Resources &amp; Session Evaluation
              </h2>

              <div className="mt-7 grid gap-8 md:grid-cols-2">
                <div className="bento-card rounded-2xl p-7">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                    Day 0{selectedDay} References
                  </p>
                  <div className="mt-4 space-y-3">
                    {activeDayData.resources.map((r) => (
                      <a
                        key={r.title}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-[#bcd1f5]/[0.08] bg-[#bcd1f5]/[0.02] p-4 transition hover:border-[#a6c1ee]/35"
                      >
                        <div>
                          <p className="text-xs font-medium text-[#edf1f7]">{r.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#6e7c94]">{r.type}</p>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 text-[#8d9ab0]" />
                      </a>
                    ))}
                  </div>
                </div>

                <div className="bento-card rounded-2xl p-7">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#6e7c94]">
                    Session Feedback
                  </p>
                  <form
                    onSubmit={(e) => handleSubmitFeedback(e, false)}
                    className="mt-4 space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setFbRating(n)}
                          className={`rounded-lg border p-2 transition ${
                            n <= fbRating
                              ? "border-[#8cb2f0]/50 bg-[#8cb2f0]/15 text-[#c8daf7]"
                              : "border-[#bcd1f5]/10 text-[#6e7c94]"
                          }`}
                        >
                          <Star className="h-3.5 w-3.5 fill-current" />
                        </button>
                      ))}
                      <span className="ml-2 font-mono text-xs text-[#8d9ab0]">{fbRating}/5</span>
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={fbTakeaway}
                      onChange={(e) => setFbTakeaway(e.target.value)}
                      placeholder="One takeaway or suggestion..."
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] p-3.5 text-xs text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="submit"
                        className="btn-cerulean rounded-full px-4 py-2 text-xs font-medium"
                      >
                        Save Day 0{selectedDay} Feedback
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleSubmitFeedback(e, true)}
                        className="rounded-full border border-[#bcd1f5]/15 px-4 py-2 text-xs text-[#c7d3e6] hover:border-[#bcd1f5]/35"
                      >
                        Post-FDP Survey
                      </button>
                    </div>
                    {fbSaved && <p className="text-xs text-[#a6c1ee]">Thank you — saved.</p>}
                  </form>
                </div>
              </div>
            </section>

            {/* ── 06. E-CERTIFICATE ── */}
            <section id="certificate" className="scroll-mt-36 pb-10">
              <div className="no-print flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                <Award className="h-3.5 w-3.5" />
                06 · Verified Credential
              </div>
              <h2 className="no-print heading-saltmere mt-2 text-2xl text-white sm:text-3xl">
                NCET E-Certificate
              </h2>

              {!eligibleForCert && (
                <div className="no-print mt-5 flex items-center gap-3 rounded-2xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] p-4 text-xs font-light text-[#b8c6de]">
                  <Lock className="h-4 w-4 shrink-0 text-[#8cb2f0]" />
                  <span>
                    Unlocks automatically at <strong className="font-medium text-white">80% attendance (4/5 days)</strong>.
                    Current status: {participant.attendedDays.length}/5 days.
                  </span>
                </div>
              )}

              <div className="relative mt-7 overflow-hidden rounded-3xl border border-[#bcd1f5]/15 bg-[#070b13] p-8 shadow-2xl sm:p-12">
                <div
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                  style={{ backgroundImage: "url('/assets/hero-backdrop.jpg')" }}
                />
                <div className="relative border border-[#bcd1f5]/15 p-6 sm:p-10">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <BrandLogo size={36} />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#a6c1ee]">
                          Nagarjuna College of Engineering and Technology · Bengaluru
                        </p>
                        <p className="mt-1 text-xs text-[#8d9ab0]">
                          Department of Computer Science and Engineering (AI &amp; ML)
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#bcd1f5]/15 px-3 py-1 font-mono text-[10px] text-[#c7d3e6]">
                      {participant.certId}
                    </span>
                  </div>

                  <div className="my-12 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#8d9ab0]">
                      Certificate of Participation
                    </p>
                    <h3 className="font-editorial mt-4 text-4xl italic text-white sm:text-5xl">
                      {participant.certificateName || participant.name}
                    </h3>
                    <p className="mt-2 text-xs text-[#9ca9bf]">
                      {participant.designation}, {participant.department} ·{" "}
                      {participant.institution}
                    </p>
                    <p className="mx-auto mt-6 max-w-2xl text-sm font-light leading-relaxed text-[#c7d3e6]">
                      has actively participated in the Five-Day Online Faculty Development
                      Programme on{" "}
                      <span className="font-normal text-white">
                        &ldquo;Beyond Generative AI: Exploring Agentic AI, Intelligent Systems and
                        Emerging Technologies&rdquo;
                      </span>{" "}
                      held from <span className="font-normal text-white">14 to 18 December 2026</span>{" "}
                      with verified attendance of{" "}
                      <span className="font-mono text-[#a6c1ee]">{attendancePct}%</span>.
                    </p>
                  </div>

                  <div className="mt-10 flex flex-wrap items-end justify-between gap-6 border-t border-[#bcd1f5]/10 pt-6">
                    <div className="grid grid-cols-3 gap-6 text-left text-xs">
                      <div>
                        <p className="font-medium text-white">Prof. Vijayakala</p>
                        <p className="text-[11px] text-[#8d9ab0]">FDP Coordinator</p>
                      </div>
                      <div>
                        <p className="font-medium text-white">Dr. Rashmi P Karchi</p>
                        <p className="text-[11px] text-[#8d9ab0]">Chairperson · HoD</p>
                      </div>
                      <div>
                        <p className="font-medium text-white">Dr. Thippeswamy</p>
                        <p className="text-[11px] text-[#8d9ab0]">Patron · Principal</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white p-2">
                      <QRCodeSVG value={verifyUrl} size={64} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => window.print()}
                  disabled={!eligibleForCert}
                  className="btn-cerulean inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {eligibleForCert ? "Download / Print E-Certificate" : "Reach 80% Attendance to Unlock"}
                </button>
                <Link
                  href={`/verify/${participant.certId}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#bcd1f5]/15 px-5 py-2.5 text-xs text-[#c7d3e6] hover:border-[#bcd1f5]/35"
                >
                  Public Verify Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
