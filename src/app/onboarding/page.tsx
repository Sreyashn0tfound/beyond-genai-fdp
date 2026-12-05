"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";
import type { Participant } from "@/lib/store";

const DESIGNATIONS = [
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "HoD / Dean / Principal",
  "Research Scholar",
  "Lab Instructor / Technical Staff",
  "Other",
];

const DEPARTMENTS = [
  "CSE",
  "CSE (AI & ML)",
  "CSE (Data Science)",
  "ISE",
  "AIML",
  "ECE",
  "EEE",
  "Other",
];

const EXPERIENCES = [
  "Less than 1 year",
  "1 - 5 years",
  "6 - 10 years",
  "11 - 15 years",
  "More than 15 years",
];

const REFERRALS = [
  "Email",
  "WhatsApp / Social media",
  "Colleague / Friend",
  "College notice / Brochure",
  "Other",
];

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [certId, setCertId] = useState("");

  // Exact Google Form fields
  const [name, setName] = useState("");
  const [certificateName, setCertificateName] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [department, setDepartment] = useState("CSE (AI & ML)");
  const [institution, setInstitution] = useState("");
  const [cityState, setCityState] = useState("");
  const [experience, setExperience] = useState("1 - 5 years");
  const [priorExposure, setPriorExposure] = useState<"Beginner" | "Intermediate" | "Advanced">(
    "Beginner"
  );
  const [expectations, setExpectations] = useState("");
  const [referralSource, setReferralSource] = useState("WhatsApp / Social media");
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { authenticated: boolean; participant: Participant | null }) => {
        if (!data.authenticated || !data.participant) {
          router.replace("/?register=1");
          return;
        }
        const p = data.participant;
        setEmail(p.email);
        setCertId(p.certId);
        if (p.name) setName(p.name);
        if (p.certificateName) setCertificateName(p.certificateName);
        if (p.phone) setPhone(p.phone);
        if (p.designation) setDesignation(p.designation);
        if (p.department) setDepartment(p.department);
        if (p.institution) setInstitution(p.institution);
        if (p.cityState) setCityState(p.cityState);
        if (p.experience) setExperience(p.experience);
        if (p.priorExposure) setPriorExposure(p.priorExposure);
        if (p.expectations) setExpectations(p.expectations);
        if (p.referralSource) setReferralSource(p.referralSource);
        if (p.declarationAccepted) setDeclarationAccepted(true);
        setLoading(false);
      })
      .catch(() => router.replace("/?register=1"));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          certificateName,
          phone,
          designation,
          department,
          institution,
          cityState,
          experience,
          priorExposure,
          expectations,
          referralSource,
          declarationAccepted,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not save your details.");
        return;
      }
      setCompleted(true);
      window.dispatchEvent(new Event("fdp-auth-change"));
    } catch {
      setError("Network error while saving details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#f2f5fa]">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-28 sm:px-10">
        {loading ? (
          <div className="py-24 text-center font-mono text-xs text-[#8d9ab0]">
            Loading your registration profile...
          </div>
        ) : completed ? (
          <div className="bento-card mx-auto max-w-lg rounded-3xl p-10 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#8cb2f0]/40 bg-[#8cb2f0]/12 text-[#c8daf7]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8cb2f0]">
              Registration Complete
            </p>
            <h1 className="heading-saltmere mt-3 text-3xl text-white">
              You&apos;re in,{" "}
              <span className="font-editorial italic text-[#c8daf7]">{certificateName}</span>
            </h1>
            <p className="mt-3 text-sm font-light leading-relaxed text-[#8d9ab0]">
              Thank you for registering for &ldquo;Beyond Generative AI&rdquo; (14–18 Dec 2026,
              6:00–8:00 PM IST). Your Faculty Hub pass and Certificate ID ({certId}) are active.
            </p>
            <Link
              href="/hub"
              className="btn-cerulean mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-medium"
            >
              Open Faculty Hub
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div>
            {/* Header */}
            <div className="mb-10 border-b border-[#bcd1f5]/[0.08] pb-8">
              <div className="flex items-center gap-3">
                <BrandLogo size={38} />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8cb2f0]">
                    Step 2 of 2 · Official NCET FDP Onboarding
                  </p>
                  <h1 className="heading-saltmere mt-1 text-3xl text-white sm:text-4xl">
                    Participant{" "}
                    <span className="font-editorial italic text-[#c8daf7]">Details</span>
                  </h1>
                </div>
              </div>
              <p className="mt-4 text-sm font-light leading-relaxed text-[#8d9ab0]">
                Nagarjuna College of Engineering and Technology (An Autonomous Institute under
                VTU) · Dept. of CSE (AI &amp; ML). Registration deadline: 12 Dec 2026, 5:00 PM.
                Queries: Prof. Shivalila (9008445844 / shivalila@ncetmail.com).
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-12">
              {/* Section 1: Participant Details */}
              <section className="bento-card space-y-5 rounded-2xl p-7 sm:p-9">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                    Section 01
                  </p>
                  <h2 className="mt-1 text-lg font-normal text-white">Participant Details</h2>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[#c7d3e6]">Full Name *</label>
                  <p className="mb-2 text-[11px] font-light text-[#6e7c94]">
                    Enter your name with initials expanded where possible.
                  </p>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Shreyas Ranjan"
                    className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                    Name to appear on the E-Certificate *
                  </label>
                  <p className="mb-2 text-[11px] font-light text-[#6e7c94]">
                    Include prefix, e.g. Dr. / Prof. / Mr. / Ms. The certificate will be issued
                    exactly as entered.
                  </p>
                  <input
                    type="text"
                    required
                    value={certificateName}
                    onChange={(e) => setCertificateName(e.target.value)}
                    placeholder="e.g., Dr. Shreyas Ranjan"
                    className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                      Registered Email ID
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full cursor-not-allowed rounded-xl border border-[#bcd1f5]/10 bg-[#bcd1f5]/[0.02] px-4 py-3 font-mono text-xs text-[#8d9ab0]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                      Mobile / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="10-digit number (no +91)"
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 font-mono text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                  </div>
                </div>
              </section>

              {/* Section 2: Professional Details */}
              <section className="bento-card space-y-5 rounded-2xl p-7 sm:p-9">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                    Section 02
                  </p>
                  <h2 className="mt-1 text-lg font-normal text-white">Professional Details</h2>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">Designation *</label>
                    <select
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#0c121e] px-4 py-3 text-sm text-white outline-none focus:border-[#8cb2f0]"
                    >
                      {DESIGNATIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">Department *</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#0c121e] px-4 py-3 text-sm text-white outline-none focus:border-[#8cb2f0]"
                    >
                      {DEPARTMENTS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                    Institution / Organisation Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g., Nagarjuna College of Engineering and Technology"
                    className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                      Institution City and State *
                    </label>
                    <input
                      type="text"
                      required
                      value={cityState}
                      onChange={(e) => setCityState(e.target.value)}
                      placeholder="e.g., Bengaluru, Karnataka"
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                      Total Teaching / Research Experience *
                    </label>
                    <select
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#0c121e] px-4 py-3 text-sm text-white outline-none focus:border-[#8cb2f0]"
                    >
                      {EXPERIENCES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {/* Section 3: Programme Information */}
              <section className="bento-card space-y-5 rounded-2xl p-7 sm:p-9">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                    Section 03
                  </p>
                  <h2 className="mt-1 text-lg font-normal text-white">Programme Information</h2>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-[#c7d3e6]">
                    Your current level of familiarity with Generative AI / LLMs *
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(["Beginner", "Intermediate", "Advanced"] as const).map((lvl) => (
                      <button
                        type="button"
                        key={lvl}
                        onClick={() => setPriorExposure(lvl)}
                        className={`rounded-xl border py-2.5 text-xs transition ${
                          priorExposure === lvl
                            ? "border-[#8cb2f0]/60 bg-[#8cb2f0]/15 text-white"
                            : "border-[#bcd1f5]/10 bg-[#bcd1f5]/[0.02] text-[#8d9ab0] hover:border-[#bcd1f5]/25"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                    What do you expect to learn from this FDP? (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={expectations}
                    onChange={(e) => setExpectations(e.target.value)}
                    placeholder="Topics, tools, or teaching/research goals you're hoping to explore..."
                    className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] p-4 text-sm font-light text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[#c7d3e6]">
                    How did you hear about this FDP?
                  </label>
                  <select
                    value={referralSource}
                    onChange={(e) => setReferralSource(e.target.value)}
                    className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#0c121e] px-4 py-3 text-sm text-white outline-none focus:border-[#8cb2f0]"
                  >
                    {REFERRALS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {/* Section 4: Declaration */}
              <section className="bento-card space-y-5 rounded-2xl p-7 sm:p-9">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8cb2f0]">
                    Section 04
                  </p>
                  <h2 className="mt-1 text-lg font-normal text-white">Declaration</h2>
                </div>

                <label className="flex cursor-pointer items-start gap-3.5 text-xs font-light leading-relaxed text-[#c7d3e6]">
                  <input
                    type="checkbox"
                    required
                    checked={declarationAccepted}
                    onChange={(e) => setDeclarationAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#bcd1f5]/25 bg-[#060910] accent-[#5a82cf]"
                  />
                  <span>
                    I confirm that the details provided are correct. I understand that the programme
                    is online, the E-certificate will be issued only if I attend at least 80% of the
                    sessions, and the joining link will be shared on my registered email ID.
                  </span>
                </label>

                {error && <p className="text-xs text-rose-300">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-cerulean inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-medium disabled:opacity-60"
                >
                  {submitting ? "Saving Registration..." : "Complete Registration & Enter Hub"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </section>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
