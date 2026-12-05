import { NextResponse } from "next/server";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, normalizeEmail } from "@/lib/store";
import { generateOtpCode, hashOtp } from "@/lib/auth.server";
import { buildOtpEmailHtml, isMailerConfigured, sendMail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json(
        { error: "Firebase is not configured on the server." },
        { status: 500 }
      );
    }

    const body = (await req.json()) as { email?: string; purpose?: "login" | "register" };
    const email = normalizeEmail(body.email || "");
    const purpose = body.purpose === "register" ? "register" : "login";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (purpose === "login") {
      const snap = await getDoc(doc(db, "participants", email));
      if (!snap.exists()) {
        return NextResponse.json(
          { error: "No registration found for this email. Please register first." },
          { status: 404 }
        );
      }
    }

    if (!isMailerConfigured()) {
      return NextResponse.json(
        {
          error:
            "Email service is not configured yet. Add GMAIL_USER and GMAIL_APP_PASSWORD (or RESEND_API_KEY) in .env.local and restart the server.",
        },
        { status: 503 }
      );
    }

    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    await setDoc(doc(db, "otps", email), {
      email,
      hash: hashOtp(email, code),
      expiresAt,
      createdAt: new Date().toISOString(),
    });

    await sendMail({
      to: email,
      subject: `${code} is your Beyond Generative AI FDP verification code`,
      text: `Your 6-digit verification code for Beyond Generative AI FDP (NCET) is: ${code}. It expires in 10 minutes.`,
      html: buildOtpEmailHtml(code, purpose),
    });

    return NextResponse.json({ ok: true, message: "6-digit OTP sent to your email." });
  } catch (err) {
    console.error("send-otp error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send OTP email." },
      { status: 500 }
    );
  }
}
