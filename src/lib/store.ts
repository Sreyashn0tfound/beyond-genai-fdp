import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  db = getFirestore(app);
}

function requireDb(): Firestore {
  if (!db) {
    throw new Error(
      "Firebase is not configured yet. Add your Firebase keys to .env.local and restart the dev server."
    );
  }
  return db;
}

export { db };

// ── Domain Types ──────────────────────────────────────────────────────────────

export interface Participant {
  id: string; // normalized email
  certId: string; // e.g., NCET-FDP26-48215
  name: string; // Full Name
  certificateName?: string; // Name to appear on the E-Certificate (with prefix)
  email: string;
  phone: string; // 10-digit mobile/WhatsApp
  designation: string;
  department: string;
  institution: string;
  cityState?: string;
  experience?: string;
  priorExposure: "Beginner" | "Intermediate" | "Advanced";
  expectations?: string;
  referralSource?: string;
  declarationAccepted?: boolean;
  profileCompleted?: boolean;
  passwordHash?: string;
  registeredAt: string;
  attendedDays: number[];
  teamsVerifiedDays?: number[];
  attendanceNotes?: Record<string, string>;
  postFeedbackSubmitted: boolean;
}

export interface LiveConfig {
  activeDay: number;
  sessionLive: boolean;
  teamsUrl: string;
  attendanceOpen: boolean;
  attendanceCode: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  day: number;
  pinned?: boolean;
  author: string;
  createdAt: string;
}

export interface LoungeMessage {
  id: string;
  day: number;
  type: "chat" | "question";
  authorName: string;
  authorDept: string;
  text: string;
  upvotes: number;
  answered?: boolean;
  speakerReply?: string;
  speakerReplyAuthor?: string;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  participantEmail: string;
  participantName: string;
  participantInstitution: string;
  day: number;
  responseText: string;
  linkUrl?: string;
  pdfName?: string;
  pdfSizeBytes?: number;
  pdfChunkCount?: number;
  marks?: number;
  maxMarks?: number;
  gradedBy?: string;
  gradedAt?: string;
  status: "submitted" | "reviewed";
  reviewerNote?: string;
  createdAt: string;
}

export interface InstructorResource {
  id: string;
  title: string;
  type: "Slides" | "Colab" | "GitHub" | "Paper" | "Tool" | "Dataset";
  url: string;
  addedBy: string;
  createdAt: string;
}

export interface LivePoll {
  id: string;
  question: string;
  options: string[];
  active: boolean;
  /** normalized email -> option index */
  votes: Record<string, number>;
  createdAt: string;
}

export interface DayInstructorMeta {
  day: number;
  customPrompt?: string;
  maxMarks: number;
  extraResources: InstructorResource[];
  poll?: LivePoll | null;
  updatedAt: string;
}

export interface FeedbackEntry {
  id: string;
  participantEmail: string;
  participantName: string;
  day: number; // 1-5 for daily, 0 for post-FDP overall
  rating: number;
  takeaway: string;
  createdAt: string;
}

const DEFAULT_CONFIG: LiveConfig = {
  activeDay: 1,
  sessionLive: false,
  teamsUrl: "",
  attendanceOpen: false,
  attendanceCode: "",
  updatedAt: new Date().toISOString(),
};

const SESSION_EMAIL_KEY = "fdp_current_user_email_v1";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function generateCertId(email: string) {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = (hash * 31 + email.charCodeAt(i)) % 90000;
  }
  return `NCET-FDP26-${String(10000 + Math.abs(hash)).slice(0, 5)}`;
}

// ── Browser Session Helper (only remembers signed-in email) ──────────────────

export function getSavedUserEmail(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_EMAIL_KEY);
}

export function setSavedUserEmail(email: string | null) {
  if (typeof window === "undefined") return;
  if (email) {
    window.localStorage.setItem(SESSION_EMAIL_KEY, normalizeEmail(email));
  } else {
    window.localStorage.removeItem(SESSION_EMAIL_KEY);
  }
}

// ── Participants & Registration ───────────────────────────────────────────────

export async function registerParticipant(
  data: Omit<
    Participant,
    "id" | "certId" | "registeredAt" | "attendedDays" | "postFeedbackSubmitted"
  >
): Promise<Participant> {
  const firestore = requireDb();
  const id = normalizeEmail(data.email);
  const existing = await getParticipantByEmail(id);
  if (existing) {
    setSavedUserEmail(id);
    return existing;
  }

  const participant: Participant = {
    ...data,
    id,
    email: id,
    certId: generateCertId(id),
    registeredAt: new Date().toISOString(),
    attendedDays: [],
    postFeedbackSubmitted: false,
  };

  await setDoc(doc(firestore, "participants", id), participant);
  setSavedUserEmail(id);
  return participant;
}

export async function getParticipantByEmail(email: string): Promise<Participant | null> {
  if (!db) return null;
  const id = normalizeEmail(email);
  if (!id) return null;
  const snap = await getDoc(doc(db, "participants", id));
  return snap.exists() ? (snap.data() as Participant) : null;
}

export async function getParticipantByCertId(certId: string): Promise<Participant | null> {
  if (!db) return null;
  const target = certId.trim().toUpperCase();
  const all = await listParticipants();
  return all.find((p) => p.certId.toUpperCase() === target) ?? null;
}

export async function listParticipants(): Promise<Participant[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, "participants"));
  return snap.docs.map((d) => d.data() as Participant);
}

export async function markAttendance(
  email: string,
  day: number,
  enteredCode: string,
  takeawayNote?: string
): Promise<{ ok: boolean; message: string; participant?: Participant }> {
  const firestore = requireDb();
  const config = await getLiveConfig();
  if (!config.attendanceOpen) {
    return { ok: false, message: "Attendance window is currently closed by the coordinator." };
  }
  if (
    !config.attendanceCode ||
    enteredCode.trim().toUpperCase() !== config.attendanceCode.trim().toUpperCase()
  ) {
    return { ok: false, message: "Invalid check-in code. Please check the code announced on Teams." };
  }
  if (!takeawayNote || takeawayNote.trim().length < 10) {
    return {
      ok: false,
      message: "Please write a brief 1-sentence takeaway from today's talk to verify attendance.",
    };
  }

  const p = await getParticipantByEmail(email);
  if (!p) return { ok: false, message: "Registration not found for this email." };

  const nextDays = Array.from(new Set([...p.attendedDays, day])).sort((a, b) => a - b);
  const nextNotes = {
    ...(p.attendanceNotes || {}),
    [`day_${day}`]: takeawayNote.trim(),
  };
  const updated: Participant = {
    ...p,
    attendedDays: nextDays,
    attendanceNotes: nextNotes,
  };

  await updateDoc(doc(firestore, "participants", p.id), {
    attendedDays: nextDays,
    attendanceNotes: nextNotes,
  });
  return { ok: true, message: `Day 0${day} attendance & takeaway recorded.`, participant: updated };
}

export async function applyTeamsCsvAttendance(
  day: number,
  matchedEmails: string[]
): Promise<{ matchedCount: number }> {
  const firestore = requireDb();
  const normalizedSet = new Set(matchedEmails.map(normalizeEmail));
  const all = await listParticipants();
  let matchedCount = 0;

  for (const p of all) {
    if (normalizedSet.has(normalizeEmail(p.email))) {
      const nextAttended = Array.from(new Set([...p.attendedDays, day])).sort((a, b) => a - b);
      const nextVerified = Array.from(new Set([...(p.teamsVerifiedDays || []), day])).sort(
        (a, b) => a - b
      );
      await updateDoc(doc(firestore, "participants", p.id), {
        attendedDays: nextAttended,
        teamsVerifiedDays: nextVerified,
      });
      matchedCount++;
    }
  }
  return { matchedCount };
}

// ── Live Stage Config ─────────────────────────────────────────────────────────

export async function getLiveConfig(): Promise<LiveConfig> {
  if (!db) return DEFAULT_CONFIG;
  const snap = await getDoc(doc(db, "meta", "liveConfig"));
  if (snap.exists()) return snap.data() as LiveConfig;
  await setDoc(doc(db, "meta", "liveConfig"), DEFAULT_CONFIG);
  return DEFAULT_CONFIG;
}

export async function updateLiveConfig(partial: Partial<LiveConfig>): Promise<LiveConfig> {
  const firestore = requireDb();
  const current = await getLiveConfig();
  const next: LiveConfig = { ...current, ...partial, updatedAt: new Date().toISOString() };
  await setDoc(doc(firestore, "meta", "liveConfig"), next);
  return next;
}

export function subscribeLiveConfig(cb: (cfg: LiveConfig) => void): () => void {
  if (!db) {
    cb(DEFAULT_CONFIG);
    return () => {};
  }
  return onSnapshot(doc(db, "meta", "liveConfig"), (snap) => {
    cb(snap.exists() ? (snap.data() as LiveConfig) : DEFAULT_CONFIG);
  });
}

// ── Announcements (Coordinator Broadcasts) ────────────────────────────────────

export function subscribeAnnouncements(cb: (items: Announcement[]) => void): () => void {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, "id">) })));
  });
}

export async function postAnnouncement(
  data: Omit<Announcement, "id" | "createdAt">
): Promise<void> {
  const firestore = requireDb();
  await addDoc(collection(firestore, "announcements"), {
    ...data,
    createdAt: new Date().toISOString(),
  });
}

// ── Session Lounge (Live Chat & Speaker Q&A) ──────────────────────────────────

export function subscribeMessages(cb: (items: LoungeMessage[]) => void): () => void {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoungeMessage, "id">) })));
  });
}

export async function postLoungeMessage(
  data: Omit<LoungeMessage, "id" | "upvotes" | "createdAt">
): Promise<void> {
  const firestore = requireDb();
  await addDoc(collection(firestore, "messages"), {
    ...data,
    upvotes: 1,
    createdAt: new Date().toISOString(),
  });
}

export async function upvoteMessage(id: string): Promise<void> {
  const firestore = requireDb();
  const ref = doc(firestore, "messages", id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const cur = (snap.data() as LoungeMessage).upvotes || 0;
    await updateDoc(ref, { upvotes: cur + 1 });
  }
}

export async function toggleMessageAnswered(id: string, answered: boolean): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "messages", id), { answered });
}

export async function replyToLoungeMessage(
  id: string,
  replyText: string,
  speakerName: string
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "messages", id), {
    answered: true,
    speakerReply: replyText.trim(),
    speakerReplyAuthor: speakerName,
  });
}

// ── Per-Day Instructor Config (Custom Prompt, Max Marks, Slides/Links, Live Poll) ──

function defaultDayMeta(day: number): DayInstructorMeta {
  return {
    day,
    maxMarks: 10,
    extraResources: [],
    poll: null,
    updatedAt: new Date().toISOString(),
  };
}

export function subscribeDayMeta(day: number, cb: (meta: DayInstructorMeta) => void): () => void {
  if (!db) {
    cb(defaultDayMeta(day));
    return () => {};
  }
  return onSnapshot(
    doc(db, "meta", `day_${day}`),
    (snap) => {
      cb(snap.exists() ? (snap.data() as DayInstructorMeta) : defaultDayMeta(day));
    },
    () => {
      cb(defaultDayMeta(day));
    }
  );
}

export async function saveDayMeta(
  day: number,
  partial: Partial<Omit<DayInstructorMeta, "day">>
): Promise<DayInstructorMeta> {
  const firestore = requireDb();
  const ref = doc(firestore, "meta", `day_${day}`);
  const snap = await getDoc(ref);
  const current = snap.exists() ? (snap.data() as DayInstructorMeta) : defaultDayMeta(day);
  const next: DayInstructorMeta = {
    ...current,
    ...partial,
    day,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, next);
  return next;
}

export async function voteOnDayPoll(
  day: number,
  participantEmail: string,
  optionIndex: number
): Promise<void> {
  const firestore = requireDb();
  const ref = doc(firestore, "meta", `day_${day}`);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const meta = snap.data() as DayInstructorMeta;
  if (!meta.poll || !meta.poll.active) return;
  const key = normalizeEmail(participantEmail);
  const updatedPoll: LivePoll = {
    ...meta.poll,
    votes: {
      ...(meta.poll.votes || {}),
      [key]: optionIndex,
    },
  };
  await updateDoc(ref, {
    poll: updatedPoll,
    updatedAt: new Date().toISOString(),
  });
}

// ── Practical Submissions (with On-Demand Chunked PDF Storage & Marks) ────────

const MAX_PDF_BYTES = 3.5 * 1024 * 1024; // 3.5 MB
const CHUNK_CHAR_SIZE = 650_000; // ~650 KB base64 per Firestore doc (well under 1 MB limit)

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function submitAssignment(
  data: Omit<AssignmentSubmission, "id" | "status" | "createdAt">,
  pdfFile?: File | null
): Promise<AssignmentSubmission> {
  const firestore = requireDb();

  let pdfMeta: Pick<AssignmentSubmission, "pdfName" | "pdfSizeBytes" | "pdfChunkCount"> = {};
  let chunks: string[] = [];

  if (pdfFile) {
    if (pdfFile.type !== "application/pdf" && !pdfFile.name.toLowerCase().endsWith(".pdf")) {
      throw new Error("Only PDF files (.pdf) are supported.");
    }
    if (pdfFile.size > MAX_PDF_BYTES) {
      throw new Error("PDF size must be 3.5 MB or smaller. Compress it or attach a Drive/Colab link.");
    }
    const buf = await pdfFile.arrayBuffer();
    const b64 = arrayBufferToBase64(buf);
    for (let offset = 0; offset < b64.length; offset += CHUNK_CHAR_SIZE) {
      chunks.push(b64.slice(offset, offset + CHUNK_CHAR_SIZE));
    }
    pdfMeta = {
      pdfName: pdfFile.name,
      pdfSizeBytes: pdfFile.size,
      pdfChunkCount: chunks.length,
    };
  }

  // Strip undefined fields cleanly for Firestore
  const cleanPayload: Record<string, unknown> = {
    participantEmail: data.participantEmail,
    participantName: data.participantName,
    participantInstitution: data.participantInstitution,
    day: data.day,
    responseText: data.responseText,
    status: "submitted",
    createdAt: new Date().toISOString(),
  };
  if (data.linkUrl) cleanPayload.linkUrl = data.linkUrl;
  if (data.maxMarks) cleanPayload.maxMarks = data.maxMarks;
  if (pdfMeta.pdfName) cleanPayload.pdfName = pdfMeta.pdfName;
  if (pdfMeta.pdfSizeBytes !== undefined) cleanPayload.pdfSizeBytes = pdfMeta.pdfSizeBytes;
  if (pdfMeta.pdfChunkCount !== undefined) cleanPayload.pdfChunkCount = pdfMeta.pdfChunkCount;

  const ref = await addDoc(collection(firestore, "submissions"), cleanPayload);

  if (chunks.length > 0) {
    await Promise.all(
      chunks.map((chunkData, idx) =>
        setDoc(doc(firestore, "meta", `pdf_${ref.id}_${idx}`), {
          submissionId: ref.id,
          index: idx,
          data: chunkData,
        })
      )
    );
  }

  return {
    id: ref.id,
    ...(cleanPayload as Omit<AssignmentSubmission, "id">),
  };
}

export async function fetchSubmissionPdfUrl(
  submissionId: string,
  chunkCount: number
): Promise<string> {
  const firestore = requireDb();
  const snaps = await Promise.all(
    Array.from({ length: chunkCount }, (_, idx) =>
      getDoc(doc(firestore, "meta", `pdf_${submissionId}_${idx}`))
    )
  );
  const fullBase64 = snaps
    .map((s) => (s.exists() ? ((s.data() as { data?: string }).data ?? "") : ""))
    .join("");
  if (!fullBase64) {
    throw new Error("PDF data not found for this submission.");
  }
  const bytes = base64ToUint8Array(fullBase64);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}

export async function listSubmissions(): Promise<AssignmentSubmission[]> {
  if (!db) return [];
  const q = query(collection(db, "submissions"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AssignmentSubmission, "id">),
  }));
}

export async function reviewSubmission(id: string, note: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "submissions", id), {
    status: "reviewed",
    reviewerNote: note,
  });
}

export async function gradeSubmission(
  id: string,
  params: { marks: number; maxMarks: number; note: string; gradedBy: string }
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "submissions", id), {
    status: "reviewed",
    marks: params.marks,
    maxMarks: params.maxMarks,
    reviewerNote: params.note.trim(),
    gradedBy: params.gradedBy,
    gradedAt: new Date().toISOString(),
  });
}

// ── Feedback ──────────────────────────────────────────────────────────────────

export async function submitFeedback(
  data: Omit<FeedbackEntry, "id" | "createdAt">
): Promise<void> {
  const firestore = requireDb();
  await addDoc(collection(firestore, "feedback"), {
    ...data,
    createdAt: new Date().toISOString(),
  });
  if (data.day === 0) {
    await updateDoc(doc(firestore, "participants", normalizeEmail(data.participantEmail)), {
      postFeedbackSubmitted: true,
    });
  }
}

export async function listFeedback(): Promise<FeedbackEntry[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, "feedback"));
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<FeedbackEntry, "id">),
  }));
}
