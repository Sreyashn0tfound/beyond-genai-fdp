import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beyond Generative AI — NCET Five-Day Online FDP (2026)",
  description:
    "Five-day online Faculty Development Programme on Agentic AI, RAG, research workflows and responsible AI organised by the Department of CSE (AI & ML), NCET Bengaluru.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#0a0c12] text-[#eef0f5] antialiased selection:bg-[#6a95e8]/25 selection:text-[#eef0f5]">
        <div className="nebula-wallpaper" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
