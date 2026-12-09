"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Video,
  Check,
  ThumbsUp,
  Send,
  ExternalLink,
  LogOut,
  Star,
  FileText,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";
import {
  markAttendance,
  subscribeLiveConfig,
  subscribeAnnouncements,
  subscribeMessages,
  subscribeDayMeta,
  voteOnDayPoll,
  postLoungeMessage,
  upvoteMessage,
  submitAssignment,
  listSubmissions,
  submitFeedback,
  normalizeEmail,
  type Participant,
  type LiveConfig,
  type Announcement,
  type LoungeMessage,
  type AssignmentSubmission,
  type DayInstructorMeta,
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
  const [dayMeta, setDayMeta] = useState<DayInstructorMeta | null>(null);

  // Attendance
  const [codeInput, setCodeInput] = useState("");
  const [takeawayInput, setTakeawayInput] = useState("");
  const [attStatus, setAttStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Lounge
  const [msgType, setMsgType] = useState<"question" | "chat">("question");
  const [msgText, setMsgText] = useState("");

  // Task + PDF Upload
  const [taskText, setTaskText] = useState("");
  const [taskLink, setTaskLink] = useState("");
  const [taskPdf, setTaskPdf] = useState<File | null>(null);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState("");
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
      .then(
        (data: {
          authenticated: boolean;
          role?: "admin" | "instructor" | "participant";
          participant: Participant | null;
        }) => {
          if (data.authenticated && data.role === "admin") {
            router.replace("/admin");
            return;
          }
          if (data.authenticated && data.role === "instructor") {
            router.replace("/instructor");
            return;
          }
          if (data.authenticated && data.participant && !data.participant.profileCompleted) {
            router.replace("/onboarding");
            return;
          }
          setParticipant(data.authenticated ? data.participant : null);
        }
      )
      .catch(() => setParticipant(null))
      .finally(() => setLoadingUser(false));

    return () => {
      unsubCfg();
      unsubAnn();
      unsubMsg();
    };
  }, [router]);

  useEffect(() => {
    const unsubMeta = subscribeDayMeta(selectedDay, setDayMeta);
    return () => unsubMeta();
  }, [selectedDay]);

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
        role?: "admin" | "instructor" | "participant";
        redirectTo?: string;
        participant?: Participant;
        error?: string;
      };
      if (!res.ok) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      window.dispatchEvent(new Event("fdp-auth-change"));
      if (data.role === "admin" || data.redirectTo === "/admin") {
        router.push("/admin");
        return;
      }
      if (data.role === "instructor" || data.redirectTo === "/instructor") {
        router.push("/instructor");
        return;
      }
      if (!data.participant) {
        setLoginError("Invalid email or password.");
        return;
      }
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
    setTaskError("");
    setTaskBusy(true);
    try {
      const created = await submitAssignment(
        {
          participantEmail: participant.email,
          participantName: participant.name,
          participantInstitution: participant.institution,
          day: selectedDay,
          responseText: taskText.trim(),
          linkUrl: taskLink.trim() || undefined,
          maxMarks: dayMeta?.maxMarks || 10,
        },
        taskPdf
      );
      setSubmissions((prev) => [created, ...prev]);
      setTaskText("");
      setTaskLink("");
      setTaskPdf(null);
      setTaskSaved(true);
      setTimeout(() => setTaskSaved(false), 3000);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : "Could not upload submission.");
    } finally {
      setTaskBusy(false);
    }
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
  const mySubmissions = participant
    ? submissions.filter((s) => s.participantEmail === participant.email)
    : [];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#eef0f5]">
      <Navbar />

      {loadingUser ? (
        <div className="py-36 text-center font-mono text-[13px] text-[#7a8296]">
          Loading Faculty hub
        </div>
      ) : !participant ? (
        /* ── SIGN-IN GATE ── */
        <main className="flex min-h-screen items-center justify-center px-6 pt-16">
          <div className="surface-card w-full max-w-md p-8">
            <div className="flex items-center gap-3">
              <BrandLogo size={24} className="text-[#eef0f5]" />
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">Beyond Generative AI</p>
                <h1 className="text-[24px] font-medium text-[#eef0f5]">Faculty hub</h1>
              </div>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-[#a3a9b8]">
              Sign in with your registered email and password to join Microsoft Teams, mark daily
              attendance, ask speaker questions and submit evening reflections.
            </p>

            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">Email address</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@institution.edu"
                  className="field-input h-11 px-3.5 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="field-input h-11 px-3.5 text-[14px]"
                />
              </div>
              {loginError && <p className="text-[13px] text-[#e5484d]">{loginError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="btn-primary h-11 w-full text-[14px]"
              >
                {authBusy ? "Signing in" : "Sign in"}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#eef0f5]/[0.08] pt-4 text-[13px]">
              <span className="text-[#7a8296]">New participant?</span>
              <Link href="/?register=1" className="font-medium text-[#eef0f5] hover:underline">
                Register for FDP
              </Link>
            </div>
          </div>
        </main>
      ) : (
        /* ── ZEN-NEBULA WORKSPACE LAYOUT FOR FACULTY HUB ── */
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6">
          <div className="grid items-start gap-6 lg:grid-cols-[248px_1fr]">
            {/* Left Graphite App Sidebar */}
            <aside className="no-print surface-card space-y-5 p-4 lg:sticky lg:top-20">
              <div>
                <div className="flex items-center gap-2 font-mono text-[12px] text-[#a3a9b8]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      config?.sessionLive ? "bg-[#4cc38a]" : "bg-[#7a8296]"
                    }`}
                  />
                  <span>
                    {config?.sessionLive
                      ? `Live · Day ${config.activeDay}`
                      : `Day ${config?.activeDay ?? 1} · Standby`}
                  </span>
                </div>
                <p className="mt-2 text-[14px] font-medium text-[#eef0f5]">
                  {participant.certificateName || participant.name}
                </p>
                <p className="text-[12px] text-[#7a8296]">
                  {participant.department} · {participant.institution}
                </p>
              </div>

              <a
                href={config?.teamsUrl || "#"}
                target="_blank"
                rel="noreferrer"
                className="btn-primary flex h-10 w-full items-center justify-center gap-2 text-[13px]"
              >
                <Video className="h-4 w-4" strokeWidth={1.5} />
                Join Teams
              </a>

              <div className="border-t border-[#eef0f5]/[0.08] pt-4">
                <p className="mb-2 px-2 text-[12px] text-[#7a8296]">Workspace</p>
                <nav className="space-y-1 text-[13px]">
                  {[
                    { href: "#attendance", label: "Attendance", meta: `${attendancePct}%` },
                    { href: "#broadcasts", label: "Broadcasts", meta: String(announcements.length) },
                    { href: "#lounge", label: "Q&A lounge", meta: String(messages.length) },
                    { href: "#task", label: "Guided task", meta: String(mySubmissions.length) },
                    { href: "#resources", label: "Resources", meta: `Day ${selectedDay}` },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      className="nebula-tab flex h-9 items-center justify-between px-2.5"
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[#7a8296]">
                        {item.meta}
                      </span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="border-t border-[#eef0f5]/[0.08] pt-4">
                <p className="mb-2 px-2 text-[12px] text-[#7a8296]">Programme day</p>
                <div className="grid grid-cols-5 gap-1">
                  {FDP_DAYS.map((d) => (
                    <button
                      key={d.day}
                      onClick={() => setSelectedDay(d.day)}
                      data-active={selectedDay === d.day ? "true" : "false"}
                      className="nebula-tab h-8 font-mono text-[12px] tabular-nums"
                    >
                      {d.day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#eef0f5]/[0.08] pt-3">
                <button
                  onClick={handleSignOut}
                  className="nebula-tab flex h-9 w-full items-center gap-2 px-2.5 text-[13px]"
                >
                  <LogOut className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                  Sign out
                </button>
              </div>
            </aside>

            {/* Right Main Content Frame */}
            <main className="min-w-0 space-y-14">
              {/* Top 3-Card Crafted Summary Strip */}
              <div className="no-print grid gap-4 sm:grid-cols-3">
                <div className="surface-card p-5">
                  <p className="text-[12px] text-[#a3a9b8]">Attendance</p>
                  <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {attendancePct}%
                  </p>
                  <p className="mt-3 font-mono text-[11px] tabular-nums text-[#4cc38a]">
                    {participant.attendedDays.length} of 5{" "}
                    <span className="text-[#767e91]">verified</span>
                  </p>
                </div>

                <div className="surface-card p-5">
                  <p className="text-[12px] text-[#a3a9b8]">Selected session</p>
                  <p className="mt-2 font-mono text-[24px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    Day 0{selectedDay}
                  </p>
                  <p className="mt-3 truncate text-[12px] text-[#767e91]">
                    {activeDayData.speaker.name}
                  </p>
                </div>

                <div className="surface-card p-5">
                  <p className="text-[12px] text-[#a3a9b8]">Guided submissions</p>
                  <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {mySubmissions.length}
                  </p>
                  <p className="mt-3 font-mono text-[11px] text-[#767e91]">
                    5 evening reflections
                  </p>
                </div>
              </div>

              <div className="no-print surface-card p-6 sm:p-8">
                <p className="font-mono text-[12px] text-[#7a8296]">
                  Day {selectedDay} · {activeDayData.date} · {FDP_INFO.time}
                </p>
                <h1 className="heading-display mt-2 text-[28px] text-[#eef0f5] sm:text-[34px]">
                  Faculty hub
                </h1>
                <p className="mt-2 text-[14px] text-[#a3a9b8]">
                  {activeDayData.theme} — {activeDayData.speaker.name} ({activeDayData.speaker.shortOrg})
                </p>
              </div>

              {/* Live Speaker Poll (if launched by instructor for selectedDay) */}
              {dayMeta?.poll && (
                <div className="no-print surface-card border border-[#6a95e8]/30 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[#6a95e8]">
                      {dayMeta.poll.active ? "Live speaker poll" : "Poll results"} · Day {selectedDay}
                    </span>
                    <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                      {Object.keys(dayMeta.poll.votes || {}).length} responses
                    </span>
                  </div>
                  <h3 className="mt-2 text-[17px] font-medium text-[#eef0f5]">
                    {dayMeta.poll.question}
                  </h3>
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {dayMeta.poll.options.map((opt, idx) => {
                      const votesObj = dayMeta.poll?.votes || {};
                      const totalVotes = Object.keys(votesObj).length;
                      const count = Object.values(votesObj).filter((v) => v === idx).length;
                      const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                      const myVote =
                        votesObj[normalizeEmail(participant.email)] === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!dayMeta.poll?.active}
                          onClick={() => voteOnDayPoll(selectedDay, participant.email, idx)}
                          className={`relative overflow-hidden rounded-[10px] border p-3.5 text-left transition-colors ${
                            myVote
                              ? "border-[#6a95e8] bg-[#1a1e28]"
                              : "border-[#eef0f5]/[0.08] bg-[#12151d] hover:border-[#eef0f5]/[0.18]"
                          }`}
                        >
                          <div className="relative z-10 flex items-center justify-between gap-2 text-[13px]">
                            <span className="font-medium text-[#eef0f5]">{opt}</span>
                            <span className="font-mono text-[12px] tabular-nums text-[#a3a9b8]">
                              {pct}%
                            </span>
                          </div>
                          <div
                            style={{ width: `${pct}%` }}
                            className="pointer-events-none absolute inset-y-0 left-0 bg-[#6a95e8]/12"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            {/* 01 Attendance */}
            <section id="attendance" className="no-print scroll-mt-36">
              <p className="font-mono text-[12px] text-[#7a8296]">01 · Daily attendance</p>
              <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                80% attendance ledger
              </h2>
              <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#a3a9b8]">
                Enter the 4-digit code announced during today&apos;s Teams session along with a
                one-sentence takeaway to record your verified attendance (minimum 4 of 5 evenings).
              </p>

              <div className="surface-card mt-6 p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[14px] text-[#a3a9b8]">Programme progress</span>
                  <span className="font-mono text-[16px] font-medium tabular-nums text-[#eef0f5]">
                    {attendancePct}% · {participant.attendedDays.length} of 5 days
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-5 gap-3">
                  {FDP_DAYS.map((d) => {
                    const done = participant.attendedDays.includes(d.day);
                    return (
                      <div key={d.day} className="space-y-2">
                        <div
                          className={`h-1.5 rounded-[4px] ${
                            done ? "bg-[#6a95e8]" : "bg-[#1a1e28]"
                          }`}
                        />
                        <div className="flex items-center justify-between font-mono text-[12px] tabular-nums">
                          <span className={done ? "text-[#eef0f5]" : "text-[#7a8296]"}>
                            Day {d.day}
                          </span>
                          {done && <Check className="h-3.5 w-3.5 text-[#6a95e8]" strokeWidth={1.5} />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleMarkAttendance} className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    required
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder={`Day ${config?.activeDay ?? 1} code`}
                    className="field-input h-11 px-3.5 font-mono text-[13px] sm:w-40"
                  />
                  <input
                    type="text"
                    required
                    value={takeawayInput}
                    onChange={(e) => setTakeawayInput(e.target.value)}
                    placeholder="One-sentence takeaway from today's session"
                    className="field-input h-11 flex-1 px-3.5 text-[14px]"
                  />
                  <button
                    type="submit"
                    className="btn-primary h-11 shrink-0 px-5 text-[13px]"
                  >
                    Verify attendance
                  </button>
                </form>

                {attStatus && (
                  <p
                    className={`mt-3 text-[13px] ${
                      attStatus.ok ? "text-[#4cc38a]" : "text-[#e5484d]"
                    }`}
                  >
                    {attStatus.msg}
                  </p>
                )}
              </div>
            </section>

            {/* 02 Broadcasts */}
            <section id="broadcasts" className="no-print scroll-mt-36">
              <p className="font-mono text-[12px] text-[#7a8296]">02 · Broadcasts</p>
              <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                Coordinator updates
              </h2>

              <div className="mt-6 space-y-4">
                {announcements.length === 0 ? (
                  <div className="surface-card p-6 text-[14px] text-[#7a8296]">
                    No broadcasts posted yet. Coordinator notices will appear here live.
                  </div>
                ) : (
                  announcements.map((a) => (
                    <div key={a.id} className="surface-card p-6">
                      <div className="flex items-center justify-between font-mono text-[12px] tabular-nums text-[#7a8296]">
                        <span className="text-[#6a95e8]">Day {a.day}</span>
                        <span>{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="mt-2 text-[16px] font-medium text-[#eef0f5]">{a.title}</h3>
                      <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">{a.body}</p>
                      <p className="mt-4 text-[12px] text-[#7a8296]">{a.author}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* 03 Live Lounge & Speaker Q&A */}
            <section id="lounge" className="no-print scroll-mt-36">
              <p className="font-mono text-[12px] text-[#7a8296]">
                03 · Day {selectedDay} session lounge
              </p>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="heading-display text-[28px] text-[#eef0f5]">
                    Live Q&amp;A and discussion
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    {activeDayData.speaker.name} · {activeDayData.theme}
                  </p>
                </div>

                <div className="flex rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-1 text-[13px]">
                  <button
                    onClick={() => setMsgType("question")}
                    className={`rounded-[8px] px-3 py-1.5 transition-colors ${
                      msgType === "question"
                        ? "bg-[#1a1e28] font-medium text-[#eef0f5]"
                        : "text-[#7a8296]"
                    }`}
                  >
                    Speaker Q&amp;A
                  </button>
                  <button
                    onClick={() => setMsgType("chat")}
                    className={`rounded-[8px] px-3 py-1.5 transition-colors ${
                      msgType === "chat"
                        ? "bg-[#1a1e28] font-medium text-[#eef0f5]"
                        : "text-[#7a8296]"
                    }`}
                  >
                    Discussion
                  </button>
                </div>
              </div>

              <div className="surface-card mt-6 p-6 sm:p-8">
                <form onSubmit={handlePostMessage} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={
                      msgType === "question"
                        ? "Question for the speaker"
                        : "Discussion note"
                    }
                    className="field-input h-11 flex-1 px-3.5 text-[14px]"
                  />
                  <button
                    type="submit"
                    className="btn-primary inline-flex h-11 items-center justify-center gap-2 px-5 text-[13px]"
                  >
                    <Send className="h-4 w-4" strokeWidth={1.5} />
                    Post
                  </button>
                </form>

                <div className="mt-6 divide-y divide-[#eef0f5]/[0.08]">
                  {messages.length === 0 ? (
                    <p className="py-6 text-center text-[14px] text-[#7a8296]">
                      No questions or notes yet.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-4 py-5 first:pt-2 last:pb-0"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="rounded-[6px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] px-2 py-0.5 font-mono text-[11px] text-[#a3a9b8]">
                              {m.type === "question" ? "Q&A" : "Note"}
                            </span>
                            {m.answered && (
                              <span className="rounded-[6px] border border-[#4cc38a]/35 bg-[#4cc38a]/10 px-2 py-0.5 font-mono text-[11px] text-[#4cc38a]">
                                Answered
                              </span>
                            )}
                            <span className="text-[13px] font-medium text-[#eef0f5]">
                              {m.authorName}
                            </span>
                            <span className="text-[12px] text-[#7a8296]">{m.authorDept}</span>
                          </div>
                          <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">{m.text}</p>
                          {m.speakerReply && (
                            <div className="mt-2.5 rounded-[8px] border border-[#6a95e8]/30 bg-[#6a95e8]/10 px-3.5 py-2.5 text-[13px]">
                              <p className="font-mono text-[11px] text-[#6a95e8]">
                                Speaker reply · {m.speakerReplyAuthor || activeDayData.speaker.name}
                              </p>
                              <p className="mt-1 text-[#eef0f5]">{m.speakerReply}</p>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => upvoteMessage(m.id)}
                          className="btn-secondary flex h-8 shrink-0 items-center gap-1.5 px-2.5 font-mono text-[12px] tabular-nums"
                        >
                          <ThumbsUp className="h-3.5 w-3.5 text-[#a3a9b8]" strokeWidth={1.5} />
                          {m.upvotes}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* 04 Guided Task */}
            <section id="task" className="no-print scroll-mt-36">
              <p className="font-mono text-[12px] text-[#7a8296]">
                04 · Day {selectedDay} guided activity
              </p>
              <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                Practical reflection and submission
              </h2>

              <div className="surface-card mt-6 p-6 sm:p-8">
                <div className="rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-4">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[12px] tabular-nums text-[#7a8296]">
                    <span className="text-[#6a95e8]">Day {selectedDay} assignment</span>
                    <span>Max {dayMeta?.maxMarks ?? 10} marks</span>
                  </div>
                  <p className="text-[14px] leading-relaxed text-[#eef0f5]">
                    {dayMeta?.customPrompt || activeDayData.assignmentPrompt}
                  </p>
                </div>

                <form onSubmit={handleSubmitTask} className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                      Response or report summary
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={taskText}
                      onChange={(e) => setTaskText(e.target.value)}
                      placeholder="Summarise your workflow, reflection or findings"
                      className="field-input p-3.5 text-[14px]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                        Upload PDF report (optional, max 3.5 MB)
                      </label>
                      <label className="btn-secondary flex h-11 cursor-pointer items-center justify-between gap-2 px-3.5 text-[13px]">
                        <span className="flex items-center gap-2 truncate">
                          <Upload className="h-4 w-4 shrink-0 text-[#6a95e8]" strokeWidth={1.5} />
                          <span className="truncate">
                            {taskPdf
                              ? `${taskPdf.name} (${Math.max(1, Math.round(taskPdf.size / 1024))} KB)`
                              : "Choose PDF file (.pdf)"}
                          </span>
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(e) => setTaskPdf(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                        Supporting Colab / Drive link (optional)
                      </label>
                      <input
                        type="url"
                        value={taskLink}
                        onChange={(e) => setTaskLink(e.target.value)}
                        placeholder="https://colab.research.google.com/..."
                        className="field-input h-11 px-3.5 text-[14px]"
                      />
                    </div>
                  </div>

                  {taskError && <p className="text-[13px] text-[#e5484d]">{taskError}</p>}

                  <div className="flex items-center gap-4">
                    <button
                      type="submit"
                      disabled={taskBusy}
                      className="btn-primary h-10 px-5 text-[13px]"
                    >
                      {taskBusy ? "Uploading submission..." : `Submit Day ${selectedDay} task`}
                    </button>
                    {taskSaved && (
                      <span className="text-[13px] text-[#4cc38a]">Submitted for evaluation</span>
                    )}
                  </div>
                </form>

                {mySubmissions.length > 0 && (
                  <div className="mt-8 border-t border-[#eef0f5]/[0.08] pt-6">
                    <p className="font-mono text-[12px] text-[#7a8296]">
                      Your submissions ({mySubmissions.length})
                    </p>
                    <div className="mt-4 space-y-3">
                      {mySubmissions.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[12px]">
                            <div className="flex items-center gap-2.5">
                              <span className="text-[#6a95e8]">Day {s.day}</span>
                              {s.pdfName && (
                                <span className="inline-flex items-center gap-1 text-[#a3a9b8]">
                                  <FileText className="h-3.5 w-3.5 text-[#6a95e8]" strokeWidth={1.5} />
                                  {s.pdfName}
                                </span>
                              )}
                            </div>
                            {s.marks !== undefined ? (
                              <span className="rounded-[6px] border border-[#4cc38a]/40 bg-[#4cc38a]/10 px-2.5 py-0.5 text-[#4cc38a]">
                                Marks: {s.marks} / {s.maxMarks || 10}
                              </span>
                            ) : (
                              <span className="text-[#7a8296]">{s.status}</span>
                            )}
                          </div>
                          <p className="mt-2 text-[13px] leading-relaxed text-[#a3a9b8]">
                            {s.responseText}
                          </p>
                          {s.reviewerNote && (
                            <p className="mt-2 text-[12px] text-[#4cc38a]">
                              {s.gradedBy ? `${s.gradedBy}: ` : "Remarks: "}
                              {s.reviewerNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 05 Resources & Feedback */}
            <section id="resources" className="no-print scroll-mt-36 pb-10">
              <p className="font-mono text-[12px] text-[#7a8296]">05 · Study vault and feedback</p>
              <h2 className="heading-display mt-2 text-[28px] text-[#eef0f5]">
                References and session evaluation
              </h2>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="surface-card p-6">
                  <p className="font-mono text-[12px] text-[#7a8296]">
                    Day {selectedDay} references
                  </p>
                  <div className="mt-4 space-y-3">
                    {(dayMeta?.extraResources || []).map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-[10px] border border-[#6a95e8]/35 bg-[#1a1e28] p-4 transition-colors hover:border-[#6a95e8]"
                      >
                        <div>
                          <p className="text-[14px] font-medium text-[#eef0f5]">{r.title}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#6a95e8]">
                            {r.type} · Shared by {r.addedBy}
                          </p>
                        </div>
                        <ExternalLink className="h-4 w-4 text-[#6a95e8]" strokeWidth={1.5} />
                      </a>
                    ))}
                    {activeDayData.resources.map((r) => (
                      <a
                        key={r.title}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-4 transition-colors hover:border-[#eef0f5]/[0.16]"
                      >
                        <div>
                          <p className="text-[14px] font-medium text-[#eef0f5]">{r.title}</p>
                          <p className="mt-0.5 font-mono text-[12px] text-[#7a8296]">{r.type}</p>
                        </div>
                        <ExternalLink className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                      </a>
                    ))}
                  </div>
                </div>

                <div className="surface-card p-6">
                  <p className="font-mono text-[12px] text-[#7a8296]">Session feedback</p>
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
                          className={`rounded-[8px] border p-2 transition-colors ${
                            n <= fbRating
                              ? "border-[#6a95e8] bg-[#1a1e28] text-[#eef0f5]"
                              : "border-[#eef0f5]/[0.08] text-[#7a8296]"
                          }`}
                        >
                          <Star className="h-4 w-4 fill-current" strokeWidth={1.5} />
                        </button>
                      ))}
                      <span className="ml-2 font-mono text-[13px] tabular-nums text-[#a3a9b8]">
                        {fbRating}/5
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={fbTakeaway}
                      onChange={(e) => setFbTakeaway(e.target.value)}
                      placeholder="Takeaway or suggestion"
                      className="field-input p-3.5 text-[14px]"
                    />
                    <div className="flex flex-wrap gap-2.5">
                      <button type="submit" className="btn-primary h-10 px-4 text-[13px]">
                        Save Day {selectedDay} feedback
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleSubmitFeedback(e, true)}
                        className="btn-secondary h-10 px-4 text-[13px] font-medium"
                      >
                        Post-FDP survey
                      </button>
                    </div>
                    {fbSaved && <p className="text-[13px] text-[#4cc38a]">Feedback saved</p>}
                  </form>
                </div>
              </div>
            </section>
          </main>
          </div>
        </div>
      )}
    </div>
  );
}
