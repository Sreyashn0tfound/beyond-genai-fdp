import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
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
    "Five-Day Online Faculty Development Programme on Agentic AI, RAG, Research Workflows & Responsible AI organised by the Department of CSE (AI & ML), NCET Bengaluru.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrumentSerif.variable} ${plexMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#060910] text-[#edf1f7] antialiased selection:bg-[#6f93d6]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
