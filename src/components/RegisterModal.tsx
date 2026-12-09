"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { X, ArrowRight } from "lucide-react";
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
      setError("Enter both your email and password.");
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
        role?: "admin" | "instructor" | "participant";
        redirectTo?: string;
        participant?: { profileCompleted?: boolean };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      window.dispatchEvent(new Event("fdp-auth-change"));
      onClose();
      if (data.role === "admin" || data.redirectTo === "/admin") {
        router.push("/admin");
      } else if (data.role === "instructor" || data.redirectTo === "/instructor") {
        router.push("/instructor");
      } else if (mode === "register" || !data.participant?.profileCompleted) {
        router.push("/onboarding");
      } else {
        router.push("/hub");
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07080d]/72 p-4"
      onClick={onClose}
    >
      <div
        className="nebula-modal relative w-full max-w-md p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-[8px] border border-[#eef0f5]/[0.08] p-2 text-[#a3a9b8] transition-colors duration-150 hover:border-[#eef0f5]/[0.16] hover:text-[#eef0f5]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <BrandLogo size={24} className="text-[#eef0f5]" />
          <div>
            <p className="font-mono text-[12px] text-[#7a8296]">
              {mode === "register" ? "Step 1 of 2" : "Faculty hub"}
            </p>
            <h3 className="text-[22px] font-medium leading-tight text-[#eef0f5]">
              {mode === "register" ? "Register for the FDP" : "Sign in"}
            </h3>
          </div>
        </div>

        <p className="mb-6 text-[14px] leading-relaxed text-[#a3a9b8]">
          {mode === "register"
            ? "Create an account with your email and password, then fill in your NCET participant details."
            : "Sign in with your registered email and password to open the Faculty hub."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@institution.edu"
              className="field-input h-11 px-3.5 text-[14px]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">
              {mode === "register" ? "Password (min 6 characters)" : "Password"}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="field-input h-11 px-3.5 text-[14px]"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-1.5 block text-[13px] text-[#a3a9b8]">Confirm password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="field-input h-11 px-3.5 text-[14px]"
              />
            </div>
          )}

          {error && <p className="text-[13px] text-[#e5484d]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary mt-2 inline-flex h-11 w-full items-center justify-center gap-2 px-5 text-[14px]"
          >
            {submitting
              ? "Please wait"
              : mode === "register"
              ? "Create account"
              : "Sign in"}
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </form>

        <div className="mt-6 border-t border-[#eef0f5]/[0.08] pt-4 text-center text-[13px] text-[#7a8296]">
          {mode === "register" ? (
            <>
              Already registered?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className="font-medium text-[#eef0f5] hover:underline"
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
                className="font-medium text-[#eef0f5] hover:underline"
              >
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
