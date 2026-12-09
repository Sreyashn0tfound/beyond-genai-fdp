"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutGrid,
  Users,
  FolderOpen,
  BarChart2,
  MessageSquare,
  FileText,
  Star,
  Video,
  ExternalLink,
  LogOut,
  Plus,
  Trash2,
  Download,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import { FDP_DAYS, FDP_INFO } from "@/lib/fdp-data";
import {
  subscribeLiveConfig,
  subscribeMessages,
  subscribeDayMeta,
  saveDayMeta,
  toggleMessageAnswered,
  replyToLoungeMessage,
  postAnnouncement,
  listParticipants,
  listSubmissions,
  listFeedback,
  fetchSubmissionPdfUrl,
  gradeSubmission,
  type Participant,
  type LiveConfig,
  type LoungeMessage,
  type AssignmentSubmission,
  type FeedbackEntry,
  type DayInstructorMeta,
  type InstructorResource,
} from "@/lib/store";

interface InstructorSession {
  email: string;
  name: string;
  role: "instructor" | "admin";
  assignedDay?: number;
  title?: string;
  organization?: string;
}

const RESOURCE_TYPES: InstructorResource["type"][] = [
  "Slides",
  "Colab",
  "GitHub",
  "Tool",
  "Paper",
  "Dataset",
];

const DAY_DOTS = ["#e5a93c", "#4cc38a", "#6a95e8", "#a882e8", "#e5735c"];

export default function InstructorDashboardPage() {
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [instructor, setInstructor] = useState<InstructorSession | null>(null);
  const [activeNav, setActiveNav] = useState<string>("#overview");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [config, setConfig] = useState<LiveConfig | null>(null);
  const [dayMeta, setDayMeta] = useState<DayInstructorMeta | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messages, setMessages] = useState<LoungeMessage[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);

  // Slides & Links
  const [resTitle, setResTitle] = useState("");
  const [resType, setResType] = useState<InstructorResource["type"]>("Slides");
  const [resUrl, setResUrl] = useState("");
  const [resStatus, setResStatus] = useState("");

  // Speaker Broadcast Note
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteStatus, setNoteStatus] = useState("");

  // Assignment Prompt & Max Marks + Live Poll
  const [promptDraft, setPromptDraft] = useState("");
  const [maxMarksDraft, setMaxMarksDraft] = useState<number>(10);
  const [taskCfgSaved, setTaskCfgSaved] = useState(false);

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOpt1, setPollOpt1] = useState("");
  const [pollOpt2, setPollOpt2] = useState("");
  const [pollOpt3, setPollOpt3] = useState("");
  const [pollOpt4, setPollOpt4] = useState("");

  // Written Q&A Reply
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // PDF Viewer & Marks Grading
  const [pdfModal, setPdfModal] = useState<{ title: string; url: string; fileName: string } | null>(
    null
  );
  const [pdfLoadingId, setPdfLoadingId] = useState<string | null>(null);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [gradingId, setGradingId] = useState<string | null>(null);

  // Live IST cadence minutes (0..120 during 18:00–20:00 IST)
  const [istElapsedMin, setIstElapsedMin] = useState<number | null>(null);

  const loadAcademicData = async () => {
    const [ps, subs, fb] = await Promise.all([
      listParticipants(),
      listSubmissions(),
      listFeedback(),
    ]);
    setParticipants(ps);
    setSubmissions(subs);
    setFeedback(fb);
  };

  useEffect(() => {
    const computeIst = () => {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const ist = new Date(utcMs + 5.5 * 3600000);
      const mins = ist.getHours() * 60 + ist.getMinutes();
      if (mins >= 1080 && mins <= 1200) {
        setIstElapsedMin(mins - 1080);
      } else {
        setIstElapsedMin(null);
      }
    };
    computeIst();
    const t = setInterval(computeIst, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const unsubCfg = subscribeLiveConfig(setConfig);
    const unsubMsg = subscribeMessages(setMessages);

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(
        (data: {
          authenticated: boolean;
          role?: "admin" | "instructor" | "participant" | null;
          staff?: InstructorSession | null;
        }) => {
          if (
            data.authenticated &&
            (data.role === "instructor" || data.role === "admin") &&
            data.staff
          ) {
            setInstructor(data.staff);
            setSelectedDay(data.staff.assignedDay || 1);
            loadAcademicData();
          } else {
            setInstructor(null);
          }
        }
      )
      .catch(() => setInstructor(null))
      .finally(() => setLoadingAuth(false));

    return () => {
      unsubCfg();
      unsubMsg();
    };
  }, []);

  useEffect(() => {
    const defaultDay = FDP_DAYS.find((d) => d.day === selectedDay) ?? FDP_DAYS[0];
    const unsubMeta = subscribeDayMeta(selectedDay, (meta) => {
      setDayMeta(meta);
      setPromptDraft(meta.customPrompt || defaultDay.assignmentPrompt);
      setMaxMarksDraft(meta.maxMarks || 10);
    });
    return () => unsubMeta();
  }, [selectedDay]);

  const handleLogin = async (e: React.FormEvent) => {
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
        role?: string;
        staff?: InstructorSession;
        error?: string;
      };
      if (!res.ok) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      if (data.role !== "instructor" && data.role !== "admin") {
        setLoginError("This account is registered as a participant. Please use the Faculty hub.");
        return;
      }
      window.dispatchEvent(new Event("fdp-auth-change"));
      if (data.staff) {
        setInstructor(data.staff);
        setSelectedDay(data.staff.assignedDay || 1);
        loadAcademicData();
      }
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setInstructor(null);
    window.dispatchEvent(new Event("fdp-auth-change"));
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructor || !resTitle.trim() || !resUrl.trim()) return;
    const nextItem: InstructorResource = {
      id: `res_${Date.now()}`,
      title: resTitle.trim(),
      type: resType,
      url: resUrl.trim(),
      addedBy: instructor.name,
      createdAt: new Date().toISOString(),
    };
    const existing = dayMeta?.extraResources || [];
    await saveDayMeta(selectedDay, { extraResources: [nextItem, ...existing] });
    setResTitle("");
    setResUrl("");
    setResStatus("Shared to Faculty hub");
    setTimeout(() => setResStatus(""), 3000);
  };

  const handleDeleteResource = async (id: string) => {
    const existing = dayMeta?.extraResources || [];
    await saveDayMeta(selectedDay, {
      extraResources: existing.filter((r) => r.id !== id),
    });
  };

  const handlePostSpeakerNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructor || !noteTitle.trim() || !noteBody.trim()) return;
    await postAnnouncement({
      title: noteTitle.trim(),
      body: noteBody.trim(),
      day: selectedDay,
      pinned: true,
      author: `${instructor.name} · Day ${selectedDay} speaker`,
    });
    setNoteTitle("");
    setNoteBody("");
    setNoteStatus("Published to Faculty hub");
    setTimeout(() => setNoteStatus(""), 3000);
  };

  const handleSaveTaskConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveDayMeta(selectedDay, {
      customPrompt: promptDraft.trim(),
      maxMarks: Math.max(1, Number(maxMarksDraft) || 10),
    });
    setTaskCfgSaved(true);
    setTimeout(() => setTaskCfgSaved(false), 3000);
  };

  const handleLaunchPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = [pollOpt1, pollOpt2, pollOpt3, pollOpt4].map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || opts.length < 2) return;
    await saveDayMeta(selectedDay, {
      poll: {
        id: `poll_${Date.now()}`,
        question: pollQuestion.trim(),
        options: opts,
        active: true,
        votes: {},
        createdAt: new Date().toISOString(),
      },
    });
    setPollQuestion("");
    setPollOpt1("");
    setPollOpt2("");
    setPollOpt3("");
    setPollOpt4("");
  };

  const handleTogglePoll = async (active: boolean) => {
    if (!dayMeta?.poll) return;
    await saveDayMeta(selectedDay, {
      poll: { ...dayMeta.poll, active },
    });
  };

  const handleClearPoll = async () => {
    await saveDayMeta(selectedDay, { poll: null });
  };

  const handleSaveReply = async (msgId: string) => {
    if (!instructor) return;
    const text = (replyDrafts[msgId] || "").trim();
    if (!text) return;
    await replyToLoungeMessage(msgId, text, instructor.name);
    setReplyOpenId(null);
  };

  const handleOpenPdf = async (sub: AssignmentSubmission) => {
    if (!sub.pdfChunkCount || !sub.pdfName) return;
    setPdfLoadingId(sub.id);
    try {
      const url = await fetchSubmissionPdfUrl(sub.id, sub.pdfChunkCount);
      setPdfModal({
        title: `${sub.participantName} — Day ${sub.day} report`,
        url,
        fileName: sub.pdfName,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not load PDF.");
    } finally {
      setPdfLoadingId(null);
    }
  };

  const closePdfModal = () => {
    if (pdfModal?.url) URL.revokeObjectURL(pdfModal.url);
    setPdfModal(null);
  };

  const handleGrade = async (sub: AssignmentSubmission) => {
    if (!instructor) return;
    const maxM = sub.maxMarks || dayMeta?.maxMarks || 10;
    const rawMark = marksDraft[sub.id] ?? (sub.marks !== undefined ? String(sub.marks) : "");
    const parsedMark = Number(rawMark);
    if (rawMark === "" || Number.isNaN(parsedMark) || parsedMark < 0 || parsedMark > maxM) {
      alert(`Enter marks between 0 and ${maxM}.`);
      return;
    }
    const note = (noteDraft[sub.id] ?? sub.reviewerNote ?? "").trim() || "Evaluated by speaker";
    setGradingId(sub.id);
    try {
      await gradeSubmission(sub.id, {
        marks: parsedMark,
        maxMarks: maxM,
        note,
        gradedBy: instructor.name,
      });
      await loadAcademicData();
    } finally {
      setGradingId(null);
    }
  };

  const dayData = FDP_DAYS.find((d) => d.day === selectedDay) ?? FDP_DAYS[0];
  const dayQuestions = messages
    .filter((m) => m.day === selectedDay && m.type === "question")
    .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
  const daySubmissions = submissions.filter((s) => s.day === selectedDay);
  const dayFeedback = feedback.filter((f) => f.day === selectedDay);
  const dayCheckedIn = participants.filter((p) => p.attendedDays?.includes(selectedDay));
  const avgDayRating = dayFeedback.length
    ? (dayFeedback.reduce((acc, f) => acc + f.rating, 0) / dayFeedback.length).toFixed(1)
    : "—";

  const audienceStats = useMemo(() => {
    const completed = participants.filter((p) => p.profileCompleted !== false);
    const total = completed.length || 1;
    const beg = completed.filter((p) => p.priorExposure === "Beginner").length;
    const inter = completed.filter((p) => p.priorExposure === "Intermediate").length;
    const adv = completed.filter((p) => p.priorExposure === "Advanced").length;

    const deptCounts: Record<string, number> = {};
    for (const p of completed) {
      const d = p.department || "Other";
      deptCounts[d] = (deptCounts[d] || 0) + 1;
    }
    const topDepts = Object.entries(deptCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxDeptCount = topDepts[0]?.[1] || 1;

    const expectations = completed
      .map((p) => ({
        name: p.name || p.email,
        dept: p.department,
        inst: p.institution,
        text: (p.expectations || "").trim(),
      }))
      .filter((e) => e.text.length > 4)
      .slice(0, 5);

    return {
      count: completed.length,
      begPct: Math.round((beg / total) * 100),
      interPct: Math.round((inter / total) * 100),
      advPct: Math.round((adv / total) * 100),
      topDepts,
      maxDeptCount,
      expectations,
    };
  }, [participants]);

  const dayTakeaways = useMemo(() => {
    return dayCheckedIn
      .map((p) => ({
        name: p.certificateName || p.name || p.email,
        inst: p.institution,
        note: p.attendanceNotes?.[`day_${selectedDay}`] || "",
      }))
      .filter((x) => x.note.length > 0);
  }, [dayCheckedIn, selectedDay]);

  const exportSpeakerCsv = () => {
    const header = [
      "Participant Name",
      "Email",
      "Institution",
      "Department",
      `Day ${selectedDay} Checked In`,
      "Check-In Takeaway",
      "Task Submitted",
      "PDF Attached",
      "Marks",
      "Max Marks",
      "Instructor Remarks",
    ];
    const subByEmail = new Map(daySubmissions.map((s) => [s.participantEmail, s]));
    const rows = participants.map((p) => {
      const sub = subByEmail.get(p.email);
      const attended = p.attendedDays?.includes(selectedDay) ? "YES" : "NO";
      const takeaway = (p.attendanceNotes?.[`day_${selectedDay}`] || "").replace(/"/g, '""');
      return [
        `"${p.certificateName || p.name || ""}"`,
        p.email,
        `"${p.institution || ""}"`,
        `"${p.department || ""}"`,
        attended,
        `"${takeaway}"`,
        sub ? "YES" : "NO",
        `"${sub?.pdfName || ""}"`,
        sub?.marks !== undefined ? String(sub.marks) : "",
        sub?.marks !== undefined ? String(sub.maxMarks || dayMeta?.maxMarks || 10) : "",
        `"${(sub?.reviewerNote || "").replace(/"/g, '""')}"`,
      ].join(",");
    });
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NCET-FDP-Day${selectedDay}-Speaker-Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cadenceBlocks = useMemo(() => {
    let acc = 0;
    return FDP_INFO.sessionFormat.map((b) => {
      const start = acc;
      const end = acc + b.minutes;
      acc = end;
      const isCurrent =
        istElapsedMin !== null ? istElapsedMin >= start && istElapsedMin < end : b.minutes === 40;
      return { ...b, start, end, isCurrent };
    });
  }, [istElapsedMin]);

  const activePoll = dayMeta?.poll;
  const totalPollVotes = activePoll ? Object.keys(activePoll.votes || {}).length : 0;

  const navItems = [
    { href: "#overview", label: "Overview", icon: LayoutGrid, meta: "" },
    { href: "#audience", label: "Audience", icon: Users, meta: String(audienceStats.count) },
    {
      href: "#materials",
      label: "Slides and notices",
      icon: FolderOpen,
      meta: String((dayMeta?.extraResources?.length || 0) + dayData.resources.length),
    },
    {
      href: "#task-poll",
      label: "Task and poll",
      icon: BarChart2,
      meta: activePoll?.active ? "Live" : `/${dayMeta?.maxMarks ?? 10}`,
    },
    {
      href: "#qa",
      label: "Questions",
      icon: MessageSquare,
      meta: String(dayQuestions.length),
    },
    {
      href: "#grading",
      label: "Reports and marks",
      icon: FileText,
      meta: String(daySubmissions.length),
    },
    {
      href: "#takeaways",
      label: "Evaluations",
      icon: Star,
      meta: String(dayTakeaways.length + dayFeedback.length),
    },
  ];

  return (
    <div className="min-h-screen bg-[#0b0d14] text-[#eef0f5]">
      <Navbar />

      {/* Inline PDF Viewer Modal */}
      {pdfModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#07080d]/80 p-4"
          onClick={closePdfModal}
        >
          <div
            className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4 border-b border-[#eef0f5]/[0.08] pb-3">
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">{pdfModal.fileName}</p>
                <h3 className="text-[16px] font-medium text-[#eef0f5]">{pdfModal.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={pdfModal.url}
                  download={pdfModal.fileName}
                  className="btn-secondary inline-flex h-9 items-center gap-2 px-4 text-[13px]"
                >
                  <Download className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                  Download
                </a>
                <button
                  onClick={closePdfModal}
                  aria-label="Close PDF"
                  className="rounded-[8px] border border-[#eef0f5]/[0.08] p-2 text-[#7a8296] transition-colors duration-150 hover:text-[#eef0f5]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
            <iframe
              src={pdfModal.url}
              title={pdfModal.title}
              className="h-full w-full flex-1 rounded-[8px] bg-[#07080d]"
            />
          </div>
        </div>
      )}

      {loadingAuth ? (
        <div className="py-36 text-center font-mono text-[13px] text-[#7a8296]">
          Loading instructor workspace
        </div>
      ) : !instructor ? (
        <main className="flex min-h-screen items-center justify-center px-6 pt-16">
          <div className="w-full max-w-md rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-8">
            <div className="flex items-center gap-3">
              <BrandLogo size={22} className="text-[#eef0f5]" />
              <div>
                <p className="font-mono text-[12px] text-[#7a8296]">Resource person portal</p>
                <h1 className="text-[24px] font-medium leading-tight text-[#eef0f5]">
                  Instructor sign in
                </h1>
              </div>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-[#a3a9b8]">
              Sign in with your speaker email and password to share slides and notebooks, answer
              questions, run live polls and evaluate faculty reports.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@organization.com"
                  className="field-input h-10 px-3 text-[14px]"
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
                  className="field-input h-10 px-3 text-[14px]"
                />
              </div>
              {loginError && <p className="text-[13px] text-[#e5484d]">{loginError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="btn-primary h-10 w-full text-[14px]"
              >
                {authBusy ? "Signing in" : "Sign in"}
              </button>
            </form>
          </div>
        </main>
      ) : (
        /* Desktop App Proportions (264px deepest-ink sidebar + fluid 1440px content) */
        <div className="mx-auto max-w-[1440px] px-6 pb-24 pt-24 sm:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-[264px_1fr]">
            {/* Left Deepest-Ink App Sidebar (#07080d) */}
            <aside className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#07080d] p-4 lg:sticky lg:top-20">
              <div className="px-2 pt-1">
                <div className="flex items-center gap-2 font-mono text-[12px] text-[#7a8296]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      config?.sessionLive ? "bg-[#4cc38a]" : "bg-[#7a8296]"
                    }`}
                  />
                  <span>Day {instructor.assignedDay || selectedDay} speaker</span>
                </div>
                <p className="mt-2 text-[15px] font-medium text-[#eef0f5]">{instructor.name}</p>
                <p className="mt-0.5 truncate text-[13px] text-[#7a8296]">
                  {instructor.organization || dayData.speaker.organization}
                </p>
              </div>

              <div className="mt-4 space-y-2 px-1">
                <a
                  href={config?.teamsUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary flex h-9 w-full items-center justify-center gap-2 text-[13px]"
                >
                  <Video className="h-4 w-4" strokeWidth={1.5} />
                  Join Teams
                </a>
                <button
                  onClick={exportSpeakerCsv}
                  className="btn-secondary flex h-9 w-full items-center justify-center gap-2 text-[13px]"
                >
                  <Download className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                  Export CSV
                </button>
              </div>

              {/* Navigation Group — 24px above label, 8px below, 36px rows, 4px gap */}
              <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-5">
                <p className="mb-2 px-2.5 text-[12px] text-[#7a8296]">Navigation</p>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeNav === item.href;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setActiveNav(item.href)}
                        className={`flex h-9 items-center justify-between rounded-[8px] px-2.5 text-[14px] transition-colors duration-150 ${
                          active
                            ? "bg-gradient-to-b from-[#202532] to-[#181c26] font-medium text-[#eef0f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                            : "text-[#a3a9b8] hover:bg-[#11141c] hover:text-[#eef0f5]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-[#eef0f5]" : "text-[#7a8296]"
                            }`}
                            strokeWidth={1.5}
                          />
                          <span>{item.label}</span>
                        </span>
                        {item.meta && (
                          <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                            {item.meta}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </nav>
              </div>

              {/* Sessions Group — 8px category dots, aligned numbers on right */}
              <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-5">
                <p className="mb-2 px-2.5 text-[12px] text-[#7a8296]">Sessions</p>
                <div className="space-y-1">
                  {FDP_DAYS.map((d, idx) => {
                    const active = selectedDay === d.day;
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => setSelectedDay(d.day)}
                        className={`flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[14px] transition-colors duration-150 ${
                          active
                            ? "bg-[#1a1e28] font-medium text-[#eef0f5]"
                            : "text-[#a3a9b8] hover:bg-[#11141c] hover:text-[#eef0f5]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: DAY_DOTS[idx] }}
                          />
                          <span className="truncate">{d.shortTheme}</span>
                        </span>
                        <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                          Day {d.day}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-3">
                <button
                  onClick={handleSignOut}
                  className="flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] text-[#a3a9b8] transition-colors duration-150 hover:bg-[#11141c] hover:text-[#eef0f5]"
                >
                  <LogOut className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                  <span>Sign out</span>
                </button>
              </div>
            </aside>

            {/* Right Fluid Content Column */}
            <main id="overview" className="min-w-0 space-y-12">
              {/* Context Title Header (unslop style: no greeting, date + muted period) */}
              <div>
                <div className="flex items-center gap-2 text-[14px] text-[#a3a9b8]">
                  <LayoutGrid className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                  <span>{dayData.theme}</span>
                </div>
                <h1 className="mt-3 text-[32px] font-normal leading-[1.15] tracking-[-0.02em] text-[#eef0f5] sm:text-[36px]">
                  {dayData.date}{" "}
                  <span className="text-[#7a8296]">· Day {dayData.day}</span>
                </h1>
                <p className="mt-2 text-[14px] text-[#a3a9b8]">
                  {dayData.speaker.name} · {dayData.speaker.role},{" "}
                  {dayData.speaker.organization}
                </p>
              </div>

              {/* 4 Equal-Height Compact Stat Cards (Numbers only, comparative subline) */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-5">
                  <p className="text-[13px] text-[#a3a9b8]">Checked in</p>
                  <p className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {dayCheckedIn.length}
                  </p>
                  <p className="mt-3 font-mono text-[12px] tabular-nums text-[#4cc38a]">
                    of {audienceStats.count}{" "}
                    <span className="text-[#7a8296]">registered faculty</span>
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-5">
                  <p className="text-[13px] text-[#a3a9b8]">Open questions</p>
                  <p className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {dayQuestions.filter((q) => !q.answered).length}
                  </p>
                  <p className="mt-3 font-mono text-[12px] tabular-nums text-[#7a8296]">
                    {dayQuestions.length} asked in session
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-5">
                  <p className="text-[13px] text-[#a3a9b8]">Pending reports</p>
                  <p className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {daySubmissions.filter((s) => s.marks === undefined).length}
                  </p>
                  <p className="mt-3 font-mono text-[12px] tabular-nums text-[#7a8296]">
                    {daySubmissions.length} submitted · max {dayMeta?.maxMarks ?? 10}
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-5">
                  <p className="text-[13px] text-[#a3a9b8]">Session rating</p>
                  <p className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#eef0f5]">
                    {avgDayRating}
                  </p>
                  <p className="mt-3 font-mono text-[12px] tabular-nums text-[#7a8296]">
                    across {dayFeedback.length} evaluations
                  </p>
                </div>
              </div>

              {/* Main 2/3 + 1/3 Asymmetric Data Block (Cadence + Audience Breakdown) */}
              <section id="audience" className="scroll-mt-24 grid gap-6 xl:grid-cols-12">
                {/* 2/3 Primary Data Card: 120-Minute Session Cadence & Cohort Split */}
                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 xl:col-span-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[13px] text-[#a3a9b8]">Evening cadence</p>
                      <p className="mt-1 font-mono text-[28px] font-medium leading-none tabular-nums text-[#eef0f5]">
                        120 min
                      </p>
                    </div>
                    <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                      {istElapsedMin !== null
                        ? `${istElapsedMin}m elapsed of 18:00–20:00 IST`
                        : "18:00–20:00 IST schedule"}
                    </span>
                  </div>

                  {/* Proportional Single-Accent Cadence Chart on Muted Grid */}
                  <div className="mt-6 space-y-3 border-t border-[#eef0f5]/[0.08] pt-5">
                    <div className="flex h-10 w-full gap-1">
                      {cadenceBlocks.map((b) => (
                        <div
                          key={b.label}
                          style={{ width: `${(b.minutes / 120) * 100}%` }}
                          title={`${b.label} (${b.minutes}m)`}
                          className={`flex flex-col justify-center rounded-[6px] px-2.5 transition-colors duration-150 ${
                            b.isCurrent
                              ? "bg-[#6a95e8] text-[#07080d]"
                              : "bg-[#1a1e28] text-[#a3a9b8]"
                          }`}
                        >
                          <span className="truncate font-mono text-[11px] font-medium tabular-nums">
                            {b.minutes}m
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-2 pt-1 sm:grid-cols-5">
                      {cadenceBlocks.map((b) => (
                        <div key={b.label} className="text-[12px]">
                          <p className="font-mono tabular-nums text-[#7a8296]">
                            {b.start}–{b.end}m
                          </p>
                          <p
                            className={`mt-0.5 leading-snug ${
                              b.isCurrent ? "font-medium text-[#eef0f5]" : "text-[#a3a9b8]"
                            }`}
                          >
                            {b.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ranked Department Bars (One highlight color, neutral ramp for rest) */}
                  <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#a3a9b8]">Registered departments</span>
                      <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                        {audienceStats.count} total
                      </span>
                    </div>

                    {audienceStats.topDepts.length === 0 ? (
                      <p className="mt-3 text-[13px] text-[#7a8296]">
                        Department breakdown populates as participants complete registration.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {audienceStats.topDepts.map(([dept, cnt], idx) => (
                          <div key={dept} className="grid grid-cols-[140px_1fr_40px] items-center gap-3 text-[13px]">
                            <span className="truncate text-[#eef0f5]">{dept}</span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#1a1e28]">
                              <div
                                style={{
                                  width: `${Math.round((cnt / audienceStats.maxDeptCount) * 100)}%`,
                                }}
                                className={`h-full rounded-full ${
                                  idx === 0 ? "bg-[#6a95e8]" : "bg-[#31384a]"
                                }`}
                              />
                            </div>
                            <span className="text-right font-mono text-[12px] tabular-nums text-[#7a8296]">
                              {cnt}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 1/3 Narrow Companion List: Familiarity Share & Learning Expectations */}
                <div className="flex flex-col justify-between rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 xl:col-span-4">
                  <div>
                    <p className="text-[13px] text-[#a3a9b8]">LLM familiarity</p>
                    <div className="mt-4 space-y-3 text-[13px]">
                      {[
                        { label: "Beginner", pct: audienceStats.begPct, lead: true },
                        { label: "Intermediate", pct: audienceStats.interPct, lead: false },
                        { label: "Advanced", pct: audienceStats.advPct, lead: false },
                      ].map((row) => (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#eef0f5]">{row.label}</span>
                            <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                              {row.pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-[#1a1e28]">
                            <div
                              style={{ width: `${row.pct}%` }}
                              className={`h-full rounded-full ${
                                row.lead ? "bg-[#6a95e8]" : "bg-[#31384a]"
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-5">
                      <p className="text-[13px] text-[#a3a9b8]">Participant learning goals</p>
                      {audienceStats.expectations.length === 0 ? (
                        <p className="mt-3 text-[13px] text-[#7a8296]">
                          No learning goals submitted yet.
                        </p>
                      ) : (
                        <div className="mt-3 max-h-56 space-y-3 overflow-y-auto pr-1">
                          {audienceStats.expectations.map((ex, i) => (
                            <div
                              key={i}
                              className="border-b border-[#eef0f5]/[0.06] pb-3 last:border-b-0 last:pb-0"
                            >
                              <p className="text-[13px] leading-relaxed text-[#eef0f5]">
                                {ex.text}
                              </p>
                              <p className="mt-1 text-[12px] text-[#7a8296]">
                                {ex.name} · {ex.dept}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Slides / Colab Links + Speaker Broadcast Notices */}
              <section id="materials" className="scroll-mt-24 space-y-4">
                <div>
                  <h2 className="text-[20px] font-medium text-[#eef0f5]">
                    Slides, notebooks and session notices
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    Materials shared here appear immediately in the Day {selectedDay} Faculty hub
                  </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 lg:col-span-7">
                    <h3 className="text-[15px] font-medium text-[#eef0f5]">
                      Share slides, Colab or repository
                    </h3>

                    <form onSubmit={handleAddResource} className="mt-4 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          required
                          value={resTitle}
                          onChange={(e) => setResTitle(e.target.value)}
                          placeholder="Resource title"
                          className="field-input h-10 px-3 text-[14px] sm:col-span-2"
                        />
                        <select
                          value={resType}
                          onChange={(e) => setResType(e.target.value as InstructorResource["type"])}
                          className="field-input h-10 px-3 text-[14px]"
                        >
                          {RESOURCE_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-3">
                        <input
                          type="url"
                          required
                          value={resUrl}
                          onChange={(e) => setResUrl(e.target.value)}
                          placeholder="https://drive.google.com/..."
                          className="field-input h-10 flex-1 px-3 text-[14px]"
                        />
                        <button
                          type="submit"
                          className="btn-primary inline-flex h-10 shrink-0 items-center gap-2 px-4 text-[13px]"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.5} />
                          Add link
                        </button>
                      </div>
                      {resStatus && <p className="text-[13px] text-[#4cc38a]">{resStatus}</p>}
                    </form>

                    {(dayMeta?.extraResources?.length || 0) > 0 && (
                      <div className="mt-5 space-y-2 border-t border-[#eef0f5]/[0.08] pt-4">
                        {dayMeta?.extraResources.map((r) => (
                          <div
                            key={r.id}
                            className="flex h-10 items-center justify-between gap-3 rounded-[8px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] px-3 text-[13px]"
                          >
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-2.5 truncate text-[#eef0f5] hover:underline"
                            >
                              <span className="font-mono text-[12px] text-[#7a8296]">{r.type}</span>
                              <span className="truncate">{r.title}</span>
                            </a>
                            <button
                              onClick={() => handleDeleteResource(r.id)}
                              aria-label="Remove resource"
                              className="text-[#7a8296] transition-colors duration-150 hover:text-[#e5484d]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 lg:col-span-5">
                    <h3 className="text-[15px] font-medium text-[#eef0f5]">
                      Post notice to participants
                    </h3>

                    <form onSubmit={handlePostSpeakerNote} className="mt-4 space-y-3">
                      <input
                        type="text"
                        required
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        placeholder="Headline"
                        className="field-input h-10 px-3 text-[14px]"
                      />
                      <textarea
                        rows={3}
                        required
                        value={noteBody}
                        onChange={(e) => setNoteBody(e.target.value)}
                        placeholder="Pre-session setup notes or prerequisites"
                        className="field-input p-3 text-[14px]"
                      />
                      <div className="flex items-center gap-3">
                        <button type="submit" className="btn-secondary h-10 px-4 text-[13px]">
                          Publish notice
                        </button>
                        {noteStatus && <span className="text-[13px] text-[#4cc38a]">{noteStatus}</span>}
                      </div>
                    </form>
                  </div>
                </div>
              </section>

              {/* Practical Task & Max Marks + Live Poll */}
              <section id="task-poll" className="scroll-mt-24 space-y-4">
                <div>
                  <h2 className="text-[20px] font-medium text-[#eef0f5]">
                    Practical assignment and live poll
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    Configure the Day {selectedDay} PDF report prompt, maximum marks and live check
                  </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 lg:col-span-7">
                    <h3 className="text-[15px] font-medium text-[#eef0f5]">
                      Assignment prompt and grading scale
                    </h3>

                    <form onSubmit={handleSaveTaskConfig} className="mt-4 space-y-4">
                      <textarea
                        rows={4}
                        required
                        value={promptDraft}
                        onChange={(e) => setPromptDraft(e.target.value)}
                        className="field-input p-3 text-[14px]"
                      />
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                            Maximum marks
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={maxMarksDraft}
                            onChange={(e) => setMaxMarksDraft(Number(e.target.value))}
                            className="field-input h-10 w-28 px-3 font-mono text-[14px] tabular-nums"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          {taskCfgSaved && (
                            <span className="text-[13px] text-[#4cc38a]">Saved</span>
                          )}
                          <button type="submit" className="btn-primary h-10 px-4 text-[13px]">
                            Update assignment
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>

                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6 lg:col-span-5">
                    <h3 className="text-[15px] font-medium text-[#eef0f5]">Live poll</h3>

                    {activePoll ? (
                      <div className="mt-4 space-y-4">
                        <div className="rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-4">
                          <div className="flex items-center justify-between font-mono text-[12px] tabular-nums text-[#7a8296]">
                            <span className={activePoll.active ? "text-[#4cc38a]" : "text-[#7a8296]"}>
                              {activePoll.active ? "Voting open" : "Voting closed"}
                            </span>
                            <span>{totalPollVotes} votes</span>
                          </div>
                          <p className="mt-2 text-[14px] font-medium text-[#eef0f5]">
                            {activePoll.question}
                          </p>

                          <div className="mt-4 space-y-3">
                            {activePoll.options.map((opt, idx) => {
                              const count = Object.values(activePoll.votes || {}).filter(
                                (v) => v === idx
                              ).length;
                              const pct = totalPollVotes
                                ? Math.round((count / totalPollVotes) * 100)
                                : 0;
                              return (
                                <div key={idx} className="space-y-1">
                                  <div className="flex justify-between text-[13px]">
                                    <span className="text-[#eef0f5]">{opt}</span>
                                    <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                                      {count} · {pct}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0b0d14]">
                                    <div
                                      style={{ width: `${pct}%` }}
                                      className="h-full rounded-full bg-[#6a95e8]"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePoll(!activePoll.active)}
                            className="btn-secondary h-9 px-3 text-[13px]"
                          >
                            {activePoll.active ? "Close poll" : "Reopen poll"}
                          </button>
                          <button
                            type="button"
                            onClick={handleClearPoll}
                            className="btn-secondary h-9 px-3 text-[13px] text-[#e5484d]"
                          >
                            New poll
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleLaunchPoll} className="mt-4 space-y-3">
                        <input
                          type="text"
                          required
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          placeholder="Question"
                          className="field-input h-10 px-3 text-[14px]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={pollOpt1}
                            onChange={(e) => setPollOpt1(e.target.value)}
                            placeholder="Option 1"
                            className="field-input h-9 px-3 text-[13px]"
                          />
                          <input
                            type="text"
                            required
                            value={pollOpt2}
                            onChange={(e) => setPollOpt2(e.target.value)}
                            placeholder="Option 2"
                            className="field-input h-9 px-3 text-[13px]"
                          />
                          <input
                            type="text"
                            value={pollOpt3}
                            onChange={(e) => setPollOpt3(e.target.value)}
                            placeholder="Option 3"
                            className="field-input h-9 px-3 text-[13px]"
                          />
                          <input
                            type="text"
                            value={pollOpt4}
                            onChange={(e) => setPollOpt4(e.target.value)}
                            placeholder="Option 4"
                            className="field-input h-9 px-3 text-[13px]"
                          />
                        </div>
                        <button type="submit" className="btn-secondary h-10 px-4 text-[13px]">
                          Start poll
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>

              {/* Participant Q&A */}
              <section id="qa" className="scroll-mt-24 space-y-4">
                <div>
                  <h2 className="text-[20px] font-medium text-[#eef0f5]">
                    Participant questions
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    Ranked by participant upvotes during Day {selectedDay}
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6">
                  {dayQuestions.length === 0 ? (
                    <p className="py-6 text-center text-[14px] text-[#7a8296]">
                      No questions posted for Day {selectedDay} yet
                    </p>
                  ) : (
                    <div className="divide-y divide-[#eef0f5]/[0.08]">
                      {dayQuestions.map((q) => (
                        <div key={q.id} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="max-w-2xl">
                              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                                <span className="font-mono text-[12px] tabular-nums text-[#6a95e8]">
                                  {q.upvotes} votes
                                </span>
                                <span className="font-medium text-[#eef0f5]">{q.authorName}</span>
                                <span className="text-[#7a8296]">{q.authorDept}</span>
                              </div>
                              <p className="mt-1.5 text-[14px] leading-relaxed text-[#eef0f5]">
                                {q.text}
                              </p>
                              {q.speakerReply && (
                                <div className="mt-3 rounded-[8px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] px-3.5 py-2.5 text-[13px]">
                                  <p className="text-[12px] text-[#7a8296]">
                                    Reply from {q.speakerReplyAuthor || instructor.name}
                                  </p>
                                  <p className="mt-1 text-[#eef0f5]">{q.speakerReply}</p>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setReplyOpenId(replyOpenId === q.id ? null : q.id);
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [q.id]: prev[q.id] ?? q.speakerReply ?? "",
                                  }));
                                }}
                                className="btn-secondary h-8 px-3 text-[13px]"
                              >
                                {q.speakerReply ? "Edit reply" : "Reply"}
                              </button>
                              <button
                                onClick={() => toggleMessageAnswered(q.id, !q.answered)}
                                className={`h-8 rounded-[8px] border px-3 text-[13px] transition-colors duration-150 ${
                                  q.answered
                                    ? "border-[#4cc38a]/40 bg-[#4cc38a]/10 text-[#4cc38a]"
                                    : "border-[#eef0f5]/[0.08] bg-[#1a1e28] text-[#a3a9b8] hover:text-[#eef0f5]"
                                }`}
                              >
                                {q.answered ? "Answered" : "Mark answered"}
                              </button>
                            </div>
                          </div>

                          {replyOpenId === q.id && (
                            <div className="mt-3 flex gap-2">
                              <input
                                type="text"
                                value={replyDrafts[q.id] || ""}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                                }
                                placeholder="Write reply or reference URL"
                                className="field-input h-9 flex-1 px-3 text-[13px]"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveReply(q.id)}
                                className="btn-primary h-9 px-4 text-[13px]"
                              >
                                Save reply
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Faculty PDF Reports & Marks Grading */}
              <section id="grading" className="scroll-mt-24 space-y-4">
                <div>
                  <h2 className="text-[20px] font-medium text-[#eef0f5]">
                    Faculty reports and marks
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    Open uploaded PDF reports and assign marks out of {dayMeta?.maxMarks ?? 10}
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6">
                  {daySubmissions.length === 0 ? (
                    <p className="py-6 text-center text-[14px] text-[#7a8296]">
                      No reports submitted for Day {selectedDay} yet
                    </p>
                  ) : (
                    <div className="divide-y divide-[#eef0f5]/[0.08]">
                      {daySubmissions.map((s) => {
                        const maxM = s.maxMarks || dayMeta?.maxMarks || 10;
                        const currentMarkVal =
                          marksDraft[s.id] ?? (s.marks !== undefined ? String(s.marks) : "");
                        const currentNoteVal = noteDraft[s.id] ?? s.reviewerNote ?? "";

                        return (
                          <div key={s.id} className="space-y-4 py-5 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="max-w-3xl">
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="text-[14px] font-medium text-[#eef0f5]">
                                    {s.participantName}
                                  </span>
                                  <span className="text-[13px] text-[#7a8296]">
                                    {s.participantInstitution}
                                  </span>
                                  {s.marks !== undefined && (
                                    <span className="font-mono text-[12px] tabular-nums text-[#4cc38a]">
                                      {s.marks} / {s.maxMarks || maxM}
                                    </span>
                                  )}
                                </div>

                                <p className="mt-2 text-[14px] leading-relaxed text-[#a3a9b8]">
                                  {s.responseText}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                  {s.pdfName && s.pdfChunkCount ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenPdf(s)}
                                      disabled={pdfLoadingId === s.id}
                                      className="btn-secondary inline-flex h-8 items-center gap-2 px-3 text-[13px]"
                                    >
                                      <FileText className="h-4 w-4 text-[#7a8296]" strokeWidth={1.5} />
                                      <span>
                                        {pdfLoadingId === s.id
                                          ? "Loading PDF"
                                          : `${s.pdfName} (${Math.max(
                                              1,
                                              Math.round((s.pdfSizeBytes || 0) / 1024)
                                            )} KB)`}
                                      </span>
                                    </button>
                                  ) : null}

                                  {s.linkUrl && (
                                    <a
                                      href={s.linkUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 text-[13px] text-[#a3a9b8] hover:text-[#eef0f5]"
                                    >
                                      <span>External notebook</span>
                                      <ExternalLink className="h-3.5 w-3.5 text-[#7a8296]" strokeWidth={1.5} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-3 rounded-[10px] border border-[#eef0f5]/[0.08] bg-[#1a1e28] p-3 sm:flex-row sm:items-center">
                              <div className="flex items-center gap-2">
                                <label className="text-[13px] text-[#a3a9b8]">Marks</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={maxM}
                                  step="0.5"
                                  value={currentMarkVal}
                                  onChange={(e) =>
                                    setMarksDraft((prev) => ({ ...prev, [s.id]: e.target.value }))
                                  }
                                  placeholder={`0–${maxM}`}
                                  className="field-input h-9 w-20 px-2.5 font-mono text-[13px] tabular-nums"
                                />
                                <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                                  / {maxM}
                                </span>
                              </div>

                              <input
                                type="text"
                                value={currentNoteVal}
                                onChange={(e) =>
                                  setNoteDraft((prev) => ({ ...prev, [s.id]: e.target.value }))
                                }
                                placeholder="Remarks for participant"
                                className="field-input h-9 flex-1 px-3 text-[13px]"
                              />

                              <button
                                type="button"
                                onClick={() => handleGrade(s)}
                                disabled={gradingId === s.id}
                                className="btn-primary h-9 shrink-0 px-4 text-[13px]"
                              >
                                {gradingId === s.id
                                  ? "Saving"
                                  : s.marks !== undefined
                                  ? "Update marks"
                                  : "Save marks"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Session Takeaways & Evaluations */}
              <section id="takeaways" className="scroll-mt-24 space-y-4">
                <div>
                  <h2 className="text-[20px] font-medium text-[#eef0f5]">
                    Takeaways and session feedback
                  </h2>
                  <p className="mt-1 text-[14px] text-[#a3a9b8]">
                    Check-in notes and ratings submitted for Day {selectedDay}
                  </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#a3a9b8]">Check-in takeaways</span>
                      <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                        {dayTakeaways.length}
                      </span>
                    </div>
                    {dayTakeaways.length === 0 ? (
                      <p className="mt-4 text-[13px] text-[#7a8296]">
                        Takeaways written during attendance check-in appear here
                      </p>
                    ) : (
                      <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                        {dayTakeaways.map((t, i) => (
                          <div
                            key={i}
                            className="rounded-[10px] border border-[#eef0f5]/[0.06] bg-[#1a1e28] p-3.5 text-[13px]"
                          >
                            <p className="text-[#eef0f5]">{t.note}</p>
                            <p className="mt-1 text-[12px] text-[#7a8296]">
                              {t.name} · {t.inst}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-[16px] border border-[#eef0f5]/[0.08] bg-[#11141c] p-6">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#a3a9b8]">Session evaluations</span>
                      <span className="font-mono text-[12px] tabular-nums text-[#7a8296]">
                        {dayFeedback.length}
                      </span>
                    </div>
                    {dayFeedback.length === 0 ? (
                      <p className="mt-4 text-[13px] text-[#7a8296]">
                        Ratings and feedback comments for Day {selectedDay} appear here
                      </p>
                    ) : (
                      <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                        {dayFeedback.map((f) => (
                          <div
                            key={f.id}
                            className="rounded-[10px] border border-[#eef0f5]/[0.06] bg-[#1a1e28] p-3.5 text-[13px]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-[#eef0f5]">
                                {f.participantName}
                              </span>
                              <span className="font-mono text-[12px] tabular-nums text-[#a3a9b8]">
                                {f.rating} / 5
                              </span>
                            </div>
                            <p className="mt-1.5 text-[#a3a9b8]">{f.takeaway}</p>
                          </div>
                        ))}
                      </div>
                    )}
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
