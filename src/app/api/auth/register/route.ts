import { NextResponse } from "next/server";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, generateCertId, normalizeEmail, type Participant } from "@/lib/store";
import { hashPassword, setSessionCookie } from "@/lib/auth.server";
import { findStaffAccount } from "@/lib/accounts.server";

export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const body = (await req.json()) as { email?: string; password?: string };
    const email = normalizeEmail(body.email || "");
    const password = (body.password || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existingStaff = await findStaffAccount(email);
    if (existingStaff) {
      return NextResponse.json(
        { error: "This email belongs to an official coordinator or instructor account. Please sign in instead." },
        { status: 409 }
      );
    }

    const userRef = doc(db, "participants", email);
    const existing = await getDoc(userRef);
    if (existing.exists()) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const participant: Participant = {
      id: email,
      email,
      certId: generateCertId(email),
      name: "",
      certificateName: "",
      phone: "",
      designation: "Assistant Professor",
      department: "CSE (AI & ML)",
      institution: "",
      cityState: "",
      experience: "1 - 5 years",
      priorExposure: "Beginner",
      expectations: "",
      referralSource: "",
      declarationAccepted: false,
      profileCompleted: false,
      passwordHash: hashPassword(password),
      registeredAt: new Date().toISOString(),
      attendedDays: [],
      teamsVerifiedDays: [],
      postFeedbackSubmitted: false,
    };

    await setDoc(userRef, participant);
    await setSessionCookie(email);

    const { passwordHash: _ignored, ...safeParticipant } = participant;
    void _ignored;
    return NextResponse.json({ ok: true, participant: safeParticipant });
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed." },
      { status: 500 }
    );
  }
}
