import { NextResponse } from "next/server";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { db, generateCertId, normalizeEmail, type Participant } from "@/lib/store";
import { hashOtp, setSessionCookie } from "@/lib/auth.server";

interface VerifyBody {
  email?: string;
  code?: string;
  registration?: {
    name: string;
    phone: string;
    designation: string;
    department: string;
    institution: string;
    priorExposure: "Beginner" | "Intermediate" | "Advanced";
  };
}

export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const body = (await req.json()) as VerifyBody;
    const email = normalizeEmail(body.email || "");
    const code = (body.code || "").trim();

    if (!email || code.length !== 6) {
      return NextResponse.json({ error: "Enter a valid 6-digit verification code." }, { status: 400 });
    }

    const otpRef = doc(db, "otps", email);
    const otpSnap = await getDoc(otpRef);
    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "No active OTP found. Please request a new code." },
        { status: 400 }
      );
    }

    const otpData = otpSnap.data() as { hash: string; expiresAt: number };
    if (Date.now() > otpData.expiresAt) {
      await deleteDoc(otpRef);
      return NextResponse.json(
        { error: "This OTP has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (otpData.hash !== hashOtp(email, code)) {
      return NextResponse.json({ error: "Incorrect OTP code. Please try again." }, { status: 400 });
    }

    // Valid OTP — remove one-time record
    await deleteDoc(otpRef);

    // Fetch or create participant
    const userRef = doc(db, "participants", email);
    const userSnap = await getDoc(userRef);
    let participant: Participant;

    if (userSnap.exists()) {
      participant = userSnap.data() as Participant;
    } else if (body.registration) {
      participant = {
        id: email,
        email,
        certId: generateCertId(email),
        name: body.registration.name.trim(),
        phone: body.registration.phone.trim(),
        designation: body.registration.designation,
        department: body.registration.department,
        institution: body.registration.institution.trim(),
        priorExposure: body.registration.priorExposure,
        registeredAt: new Date().toISOString(),
        attendedDays: [],
        teamsVerifiedDays: [],
        postFeedbackSubmitted: false,
      };
      await setDoc(userRef, participant);
    } else {
      return NextResponse.json(
        { error: "Registration details missing. Please register first." },
        { status: 404 }
      );
    }

    await setSessionCookie(email);
    return NextResponse.json({ ok: true, participant });
  } catch (err) {
    console.error("verify-otp error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed." },
      { status: 500 }
    );
  }
}
