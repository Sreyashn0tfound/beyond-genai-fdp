import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db, type Participant } from "@/lib/store";
import { getSessionEmail } from "@/lib/auth.server";

export async function GET() {
  try {
    const email = await getSessionEmail();
    if (!email || !db) {
      return NextResponse.json({ authenticated: false, participant: null });
    }
    const snap = await getDoc(doc(db, "participants", email));
    if (!snap.exists()) {
      return NextResponse.json({ authenticated: false, participant: null });
    }
    const data = snap.data() as Participant;
    const { passwordHash: _ignored, ...safeParticipant } = data;
    void _ignored;
    return NextResponse.json({
      authenticated: true,
      participant: safeParticipant,
    });
  } catch {
    return NextResponse.json({ authenticated: false, participant: null });
  }
}
