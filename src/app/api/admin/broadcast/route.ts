import { NextResponse } from "next/server";
import { addDoc, collection, getDocs } from "firebase/firestore";
import { db, type Participant } from "@/lib/store";
import { getSession } from "@/lib/auth.server";
import { buildBroadcastEmailHtml, isMailerConfigured, sendMail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    if (!db) {
      return NextResponse.json({ error: "Firebase not configured." }, { status: 500 });
    }

    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized admin session." }, { status: 401 });
    }

    const body = (await req.json()) as {
      title?: string;
      body?: string;
      day?: number;
      author?: string;
      sendEmail?: boolean;
    };

    const title = (body.title || "").trim();
    const message = (body.body || "").trim();
    const day = Number(body.day || 1);
    const author = body.author || "Prof. Vijayakala · FDP Coordinator";

    if (!title || !message) {
      return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
    }

    await addDoc(collection(db, "announcements"), {
      title,
      body: message,
      day,
      pinned: true,
      author,
      createdAt: new Date().toISOString(),
    });

    let emailedCount = 0;
    if (body.sendEmail) {
      if (!isMailerConfigured()) {
        return NextResponse.json({
          ok: true,
          emailedCount: 0,
          warning: "Broadcast saved to Hub, but email keys are not set in .env.local yet.",
        });
      }
      const snap = await getDocs(collection(db, "participants"));
      const emails = snap.docs
        .map((d) => (d.data() as Participant).email)
        .filter((e) => Boolean(e && e.includes("@")));

      if (emails.length > 0) {
        await sendMail({
          to: emails,
          subject: `[Beyond GenAI FDP · Day 0${day}] ${title}`,
          text: `${title}\n\n${message}\n\n— ${author}, NCET Dept. of CSE (AI & ML)`,
          html: buildBroadcastEmailHtml(title, message, day, author),
        });
        emailedCount = emails.length;
      }
    }

    return NextResponse.json({ ok: true, emailedCount });
  } catch (err) {
    console.error("broadcast error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Broadcast failed." },
      { status: 500 }
    );
  }
}
