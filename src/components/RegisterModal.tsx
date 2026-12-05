"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { X, ArrowRight, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface RegisterModalProps {
  open: boolean;
  onClose: () => void;
}

export function RegisterModal({ open, onClose }: RegisterModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (mode === "register") {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        participant?: { profileCompleted?: boolean };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      window.dispatchEvent(new Event("fdp-auth-change"));
      onClose();
      if (mode === "register" || !data.participant?.profileCompleted) {
        router.push("/onboarding");
      } else {
        router.push("/hub");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#bcd1f5]/14 bg-[#080c15] p-7 shadow-2xl sm:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg border border-[#bcd1f5]/12 p-1.5 text-[#8d9ab0] transition hover:border-[#bcd1f5]/30 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <BrandLogo size={36} />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8cb2f0]">
              {mode === "register" ? "Step 1 of 2 · Create Account" : "Faculty Hub Sign In"}
            </p>
            <h3 className="heading-saltmere text-2xl text-white">
              {mode === "register" ? "Register for FDP" : "Welcome Back"}
            </h3>
          </div>
        </div>

        <p className="mb-5 text-xs font-light leading-relaxed text-[#8d9ab0]">
          {mode === "register"
            ? "Create your account with email & password first — next you'll complete your official NCET FDP participant details."
            : "Sign in with your registered email and password to open the Faculty Hub."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] text-[#9ca9bf]">Email ID *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@college.edu.in"
              className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] text-[#9ca9bf]">
              Password {mode === "register" ? "(min 6 characters)" : ""} *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-1.5 block text-[11px] text-[#9ca9bf]">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-3 text-sm text-white placeholder-[#6e7c94] outline-none focus:border-[#8cb2f0]"
              />
            </div>
          )}

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-cerulean mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" />
            {submitting
              ? "Please wait..."
              : mode === "register"
              ? "Create Account & Continue"
              : "Sign In"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-[#bcd1f5]/[0.08] pt-4 text-center text-xs text-[#8d9ab0]">
          {mode === "register" ? (
            <>
              Already registered?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className="font-medium text-[#a6c1ee] hover:underline"
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New participant?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className="font-medium text-[#a6c1ee] hover:underline"
              >
                Create account
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
