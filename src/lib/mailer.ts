import nodemailer from "nodemailer";

export interface MailPayload {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
}

export function isMailerConfigured(): boolean {
  return Boolean(
    (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) ||
      process.env.RESEND_API_KEY
  );
}

/**
 * Zero-cost mailer supporting:
 * 1) Gmail SMTP with App Password (recommended — 500 free emails/day to ANY email, no domain needed)
 * 2) Resend API (3,000 free emails/month if you have a verified domain)
 */
export async function sendMail(payload: MailPayload): Promise<{ ok: boolean; provider: string }> {
  const recipients = Array.isArray(payload.to) ? payload.to : [payload.to];

  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: `"Beyond GenAI FDP · NCET" <${process.env.GMAIL_USER}>`,
      to: recipients.length === 1 ? recipients[0] : process.env.GMAIL_USER,
      bcc: recipients.length > 1 ? recipients : undefined,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return { ok: true, provider: "gmail" };
  }

  if (process.env.RESEND_API_KEY) {
    const from =
      process.env.RESEND_FROM_EMAIL || "Beyond GenAI FDP <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend error: ${errText}`);
    }
    return { ok: true, provider: "resend" };
  }

  throw new Error(
    "Email provider not configured. Add GMAIL_USER + GMAIL_APP_PASSWORD (or RESEND_API_KEY) in .env.local."
  );
}

export function buildOtpEmailHtml(code: string, purpose: "login" | "register") {
  const title =
    purpose === "register"
      ? "Verify your email to complete FDP registration"
      : "Your Faculty Hub sign-in code";

  return `
  <div style="background:#060910;color:#edf1f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px 20px;">
    <div style="max-width:480px;margin:0 auto;background:#0b1019;border:1px solid rgba(188,209,245,0.14);border-radius:20px;padding:36px;">
      <p style="margin:0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8cb2f0;">
        NCET · DEPT. OF CSE (AI &amp; ML)
      </p>
      <h1 style="margin:12px 0 8px;font-size:22px;font-weight:500;color:#ffffff;">
        ${title}
      </h1>
      <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#9ca9bf;">
        Use the one-time verification code below for <strong style="color:#ffffff;">Beyond Generative AI FDP (14–18 Dec 2026)</strong>. It expires in 10 minutes.
      </p>
      <div style="background:#060910;border:1px solid rgba(166,193,238,0.25);border-radius:14px;padding:20px;text-align:center;letter-spacing:0.35em;font-size:30px;font-family:monospace;color:#c8daf7;">
        ${code}
      </div>
      <p style="margin:24px 0 0;font-size:11px;color:#6e7c94;">
        If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  </div>`;
}

export function buildBroadcastEmailHtml(title: string, body: string, day: number, author: string) {
  return `
  <div style="background:#060910;color:#edf1f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px 20px;">
    <div style="max-width:540px;margin:0 auto;background:#0b1019;border:1px solid rgba(188,209,245,0.14);border-radius:20px;padding:36px;">
      <p style="margin:0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8cb2f0;">
        BEYOND GENERATIVE AI FDP · DAY 0${day} BROADCAST
      </p>
      <h1 style="margin:12px 0 14px;font-size:22px;font-weight:500;color:#ffffff;">
        ${title}
      </h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#c7d3e6;white-space:pre-line;">
        ${body}
      </p>
      <div style="border-top:1px solid rgba(188,209,245,0.1);padding-top:16px;font-size:12px;color:#8d9ab0;">
        Sent by <strong style="color:#edf1f7;">${author}</strong><br/>
        Department of CSE (AI &amp; ML), Nagarjuna College of Engineering and Technology
      </div>
    </div>
  </div>`;
}
