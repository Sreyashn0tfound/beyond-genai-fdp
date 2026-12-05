import { NextResponse } from "next/server";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db, type Participant } from "@/lib/store";
import { getSessionEmail } from "@/lib/auth.server";

const GOOGLE_FORM_ACTION =
  "https://docs.google.com/forms/d/e/1FAIpQLSe9qzN007Eppm5SFxuUb50PE7NEwvG8TO52KpDcFxHoy0bIWw/formResponse";

interface OnboardingBody {
  name: string;
  certificateName: string;
  phone: string;
  designation: string;
  department: string;
  institution: string;
  cityState: string;
  experience: string;
  priorExposure: "Beginner" | "Intermediate" | "Advanced";
  expectations?: string;
  referralSource?: string;
  declarationAccepted: boolean;
}

export async function POST(req: Request) {
  try {
    const email = await getSessionEmail();
    if (!email) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const body = (await req.json()) as OnboardingBody;
    const phoneClean = (body.phone || "").replace(/\D/g, "");

    if (!body.name?.trim() || !body.certificateName?.trim()) {
      return NextResponse.json(
        { error: "Full Name and Name for E-Certificate are required." },
        { status: 400 }
      );
    }
    if (!/^[6-9][0-9]{9}$/.test(phoneClean)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number (without +91 or spaces)." },
        { status: 400 }
      );
    }
    if (!body.institution?.trim() || !body.cityState?.trim()) {
      return NextResponse.json(
        { error: "Institution Name and City/State are required." },
        { status: 400 }
      );
    }
    if (!body.declarationAccepted) {
      return NextResponse.json(
        { error: "Please accept the declaration to complete registration." },
        { status: 400 }
      );
    }

    const updates = {
      name: body.name.trim(),
      certificateName: body.certificateName.trim(),
      phone: phoneClean,
      designation: body.designation,
      department: body.department,
      institution: body.institution.trim(),
      cityState: body.cityState.trim(),
      experience: body.experience,
      priorExposure: body.priorExposure,
      expectations: (body.expectations || "").trim(),
      referralSource: (body.referralSource || "").trim(),
      declarationAccepted: true,
      profileCompleted: true,
    };

    const userRef = doc(db, "participants", email);
    await updateDoc(userRef, updates);

    // Best-effort mirror to NCET's official Google Form so Prof. Shivalila's Sheet stays in sync too
    try {
      const formParams = new URLSearchParams();
      formParams.set("entry.1632322184", updates.name);
      formParams.set("entry.884868060", updates.certificateName);
      formParams.set("entry.31342076", email);
      formParams.set("entry.1320144828", updates.phone);
      formParams.set("entry.1956862618", updates.designation);
      formParams.set("entry.1572933630", updates.department);
      formParams.set("entry.1005074847", updates.institution);
      formParams.set("entry.2108365311", updates.cityState);
      formParams.set("entry.1441517621", updates.experience);
      formParams.set("entry.910255072", updates.priorExposure);
      if (updates.expectations) formParams.set("entry.1286919737", updates.expectations);
      if (updates.referralSource) formParams.set("entry.517548137", updates.referralSource);
      formParams.set(
        "entry.1751783748",
        "I confirm that the details provided are correct. I understand that the programme is online, the E-certificate will be issued only if I attend at least 80% of the sessions, and the joining link will be shared on my registered email ID."
      );

      await fetch(GOOGLE_FORM_ACTION, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formParams.toString(),
      });
    } catch {
      // Never block registration if Google Forms mirror fails
    }

    const updatedSnap = await getDoc(userRef);
    const data = updatedSnap.data() as Participant;
    const { passwordHash: _ignored, ...safeParticipant } = data;
    void _ignored;

    return NextResponse.json({ ok: true, participant: safeParticipant });
  } catch (err) {
    console.error("onboarding error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save profile." },
      { status: 500 }
    );
  }
}
