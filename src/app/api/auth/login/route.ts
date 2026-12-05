import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db, normalizeEmail, type Participant } from "@/lib/store";
import { setSessionCookie, verifyPassword } from "@/lib/auth.server";

export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const body = (await req.json()) as { email?: string; password?: string };
    const email = normalizeEmail(body.email || "");
    const password = (body.password || "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both email and password." },
        { status: 400 }
      );
    }

    const snap = await getDoc(doc(db, "participants", email));
    if (!snap.exists()) {
      return NextResponse.json(
        { error: "No account found for this email. Please register first." },
        { status: 404 }
      );
    }

    const data = snap.data() as Participant;
    if (!data.passwordHash || !verifyPassword(password, data.passwordHash)) {
      return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 });
    }

    await setSessionCookie(email);
    const { passwordHash: _ignored, ...safeParticipant } = data;
    void _ignored;
    return NextResponse.json({ ok: true, participant: safeParticipant });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed." },
      { status: 500 }
    );
  }
}
