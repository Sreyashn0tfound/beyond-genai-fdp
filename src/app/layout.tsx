import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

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
    <html lang="en" className={`${jakarta.variable} ${plexMono.variable} dark`}>
      <body className="min-h-screen bg-[#0b0d14] text-[#eef0f5] antialiased selection:bg-[#6a95e8]/25 selection:text-[#eef0f5]">
        {children}
      </body>
    </html>
  );
}
