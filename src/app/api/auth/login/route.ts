import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db, normalizeEmail, type Participant } from "@/lib/store";
import { setSessionCookie, verifyPassword } from "@/lib/auth.server";
import { findStaffAccount, verifyStaffPassword } from "@/lib/accounts.server";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = normalizeEmail(body.email || "");
    const password = (body.password || "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both email and password." },
        { status: 400 }
      );
    }

    // 1. Check Admin & Instructor accounts first
    const staff = await findStaffAccount(email);
    if (staff) {
      if (!verifyStaffPassword(password, staff)) {
        return NextResponse.json(
          { error: "Incorrect password. Please try again." },
          { status: 401 }
        );
      }
      await setSessionCookie(email, staff.role, {
        name: staff.name,
        assignedDay: staff.assignedDay,
      });
      return NextResponse.json({
        ok: true,
        role: staff.role,
        redirectTo: staff.role === "admin" ? "/admin" : "/instructor",
        staff: {
          email: staff.email,
          name: staff.name,
          role: staff.role,
          assignedDay: staff.assignedDay,
          title: staff.title,
          organization: staff.organization,
        },
      });
    }

    // 2. Standard participant login
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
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

    await setSessionCookie(email, "participant", { name: data.name });
    const { passwordHash: _ignored, ...safeParticipant } = data;
    void _ignored;
    return NextResponse.json({
      ok: true,
      role: "participant",
      redirectTo: data.profileCompleted ? "/hub" : "/onboarding",
      participant: safeParticipant,
    });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed." },
      { status: 500 }
    );
  }
}
