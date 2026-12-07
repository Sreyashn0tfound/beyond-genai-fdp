"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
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
    <div className="min-h-screen bg-transparent text-[#eef0f5]">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-28 sm:px-8">
        {loading ? (
          <div className="py-24 text-center font-mono text-[13px] text-[#7a8296]">
            Loading participant details
          </div>
        ) : completed ? (
          <div className="surface-card mx-auto max-w-lg p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#eef0f5]/[0.1] bg-[#1a1e28] text-[#4cc38a]">
              <Check className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="font-mono text-[12px] text-[#7a8296]">Registration complete</p>
            <h1 className="heading-display mt-2 text-[28px] text-[#eef0f5]">{certificateName}</h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#a3a9b8]">
              You are registered for Beyond Generative AI (14–18 December 2026, 6:00–8:00 PM IST).
              Your certificate ID is <span className="font-mono text-[#eef0f5]">{certId}</span>.
            </p>
            <Link
              href="/hub"
              className="btn-primary mt-8 inline-flex h-11 items-center gap-2 px-6 text-[14px]"
            >
              Open faculty hub
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        ) : (
          <div>
            <div className="mb-10 border-b border-[#eef0f5]/[0.08] pb-8">
              <div className="flex items-center gap-3">
                <BrandLogo size={26} className="text-[#eef0f5]" />
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">Step 2 of 2 · NCET FDP</p>
                  <h1 className="heading-display mt-1 text-[32px] text-[#eef0f5]">
                    Participant details
                  </h1>
                </div>
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-[#a3a9b8]">
                Nagarjuna College of Engineering and Technology, Department of CSE (AI &amp; ML).
                Registration deadline: 12 December 2026, 5:00 PM. Queries: Prof. Shivalila
                (9008445844 / shivalila@ncetmail.com).
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Section 1 */}
              <section className="surface-card space-y-5 p-6 sm:p-8">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">Section 1</p>
                  <h2 className="mt-1 text-[18px] font-medium text-[#eef0f5]">
                    Participant details
                  </h2>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#eef0f5]">Full name</label>
                  <p className="mb-2 text-[12px] text-[#7a8296]">
                    Enter your name with initials expanded where possible
                  </p>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="field-input h-11 px-3.5 text-[14px]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#eef0f5]">
                    Name to appear on the e-certificate
                  </label>
                  <p className="mb-2 text-[12px] text-[#7a8296]">
                    Include prefix such as Dr. / Prof. / Mr. / Ms. Issued exactly as entered
                  </p>
                  <input
                    type="text"
                    required
                    value={certificateName}
                    onChange={(e) => setCertificateName(e.target.value)}
                    placeholder="Dr. / Prof. Full Name"
                    className="field-input h-11 px-3.5 text-[14px]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                      Registered email
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="field-input h-11 cursor-not-allowed px-3.5 font-mono text-[13px] opacity-70"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#eef0f5]">
                      Mobile / WhatsApp number
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="10-digit number without +91"
                      className="field-input h-11 px-3.5 font-mono text-[14px] tabular-nums"
                    />
                  </div>
                </div>
              </section>

              {/* Section 2 */}
              <section className="surface-card space-y-5 p-6 sm:p-8">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">Section 2</p>
                  <h2 className="mt-1 text-[18px] font-medium text-[#eef0f5]">
                    Professional details
                  </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#eef0f5]">Designation</label>
                    <select
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="field-input h-11 px-3.5 text-[14px]"
                    >
                      {DESIGNATIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#eef0f5]">Department</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="field-input h-11 px-3.5 text-[14px]"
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
                  <label className="mb-1.5 block text-[13px] text-[#eef0f5]">
                    Institution or organisation name
                  </label>
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Institution name"
                    className="field-input h-11 px-3.5 text-[14px]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#eef0f5]">
                      Institution city and state
                    </label>
                    <input
                      type="text"
                      required
                      value={cityState}
                      onChange={(e) => setCityState(e.target.value)}
                      placeholder="Bengaluru, Karnataka"
                      className="field-input h-11 px-3.5 text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] text-[#eef0f5]">
                      Teaching or research experience
                    </label>
                    <select
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="field-input h-11 px-3.5 text-[14px]"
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

              {/* Section 3 */}
              <section className="surface-card space-y-5 p-6 sm:p-8">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">Section 3</p>
                  <h2 className="mt-1 text-[18px] font-medium text-[#eef0f5]">
                    Programme information
                  </h2>
                </div>

                <div>
                  <label className="mb-2 block text-[13px] text-[#eef0f5]">
                    Current familiarity with Generative AI and LLMs
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(["Beginner", "Intermediate", "Advanced"] as const).map((lvl) => (
                      <button
                        type="button"
                        key={lvl}
                        onClick={() => setPriorExposure(lvl)}
                        className={`h-10 rounded-[10px] border text-[13px] transition-colors ${
                          priorExposure === lvl
                            ? "border-[#6a95e8] bg-[#1a1e28] font-medium text-[#eef0f5]"
                            : "border-[#eef0f5]/[0.08] bg-[#11141c] text-[#a3a9b8] hover:border-[#eef0f5]/[0.16]"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                    What do you expect to learn from this FDP? (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={expectations}
                    onChange={(e) => setExpectations(e.target.value)}
                    placeholder="Topics, tools or research goals"
                    className="field-input p-3.5 text-[14px]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
                    How did you hear about this FDP?
                  </label>
                  <select
                    value={referralSource}
                    onChange={(e) => setReferralSource(e.target.value)}
                    className="field-input h-11 px-3.5 text-[14px]"
                  >
                    {REFERRALS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {/* Section 4 */}
              <section className="surface-card space-y-5 p-6 sm:p-8">
                <div>
                  <p className="font-mono text-[12px] text-[#7a8296]">Section 4</p>
                  <h2 className="mt-1 text-[18px] font-medium text-[#eef0f5]">Declaration</h2>
                </div>

                <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-[#a3a9b8]">
                  <input
                    type="checkbox"
                    required
                    checked={declarationAccepted}
                    onChange={(e) => setDeclarationAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[#eef0f5]/20 bg-[#0b0d14] accent-[#6a95e8]"
                  />
                  <span>
                    I confirm that the details provided are correct. I understand that the programme
                    is online, the e-certificate will be issued only if I attend at least 80% of the
                    sessions, and the joining link will be shared on my registered email ID.
                  </span>
                </label>

                {error && <p className="text-[13px] text-[#e5484d]">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary inline-flex h-11 w-full items-center justify-center gap-2 text-[14px]"
                >
                  {submitting ? "Saving registration" : "Complete registration"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </section>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
