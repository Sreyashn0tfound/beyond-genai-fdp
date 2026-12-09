import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db, type Participant } from "@/lib/store";
import { getSession } from "@/lib/auth.server";
import { findStaffAccount } from "@/lib/accounts.server";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, role: null, participant: null, staff: null });
    }

    if (session.role === "admin" || session.role === "instructor") {
      const staff = await findStaffAccount(session.email);
      return NextResponse.json({
        authenticated: true,
        role: session.role,
        participant: null,
        staff: {
          email: session.email,
          name: staff?.name || session.name || (session.role === "admin" ? "FDP Coordinator" : "Resource Person"),
          role: session.role,
          assignedDay: staff?.assignedDay ?? session.assignedDay,
          title: staff?.title,
          organization: staff?.organization,
        },
      });
    }

    if (!db) {
      return NextResponse.json({ authenticated: false, role: null, participant: null, staff: null });
    }

    const snap = await getDoc(doc(db, "participants", session.email));
    if (!snap.exists()) {
      return NextResponse.json({ authenticated: false, role: null, participant: null, staff: null });
    }
    const data = snap.data() as Participant;
    const { passwordHash: _ignored, ...safeParticipant } = data;
    void _ignored;
    return NextResponse.json({
      authenticated: true,
      role: "participant",
      participant: safeParticipant,
      staff: null,
    });
  } catch {
    return NextResponse.json({ authenticated: false, role: null, participant: null, staff: null });
  }
}
