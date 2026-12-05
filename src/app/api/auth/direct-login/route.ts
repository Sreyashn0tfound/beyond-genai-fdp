import { NextResponse } from "next/server";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, generateCertId, normalizeEmail, type Participant } from "@/lib/store";
import { setSessionCookie } from "@/lib/auth.server";

interface DirectBody {
  email?: string;
  registration?: {
    name: string;
    phone: string;
    designation: string;
    department: string;
    institution: string;
    priorExposure: "Beginner" | "Intermediate" | "Advanced";
  };
}

/**
 * Demo/Quick-Access route: signs in or registers directly without Email OTP,
 * still issuing a real signed HttpOnly session cookie.
 */
export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const body = (await req.json()) as DirectBody;
    const email = normalizeEmail(body.email || "");
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const userRef = doc(db, "participants", email);
    const snap = await getDoc(userRef);
    let participant: Participant;

    if (snap.exists()) {
      participant = snap.data() as Participant;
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
        { error: "No registration found for this email. Please register first." },
        { status: 404 }
      );
    }

    await setSessionCookie(email);
    return NextResponse.json({ ok: true, participant });
  } catch (err) {
    console.error("direct-login error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not sign in." },
      { status: 500 }
    );
  }
}
