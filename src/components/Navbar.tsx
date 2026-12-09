"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface NavbarProps {
  onOpenRegister?: () => void;
}

export function Navbar({ onOpenRegister }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signedInUser, setSignedInUser] = useState<{
    name: string;
    email: string;
    role: "admin" | "instructor" | "participant";
  } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          role?: "admin" | "instructor" | "participant" | null;
          participant: { name: string; email: string } | null;
          staff?: { name: string; email: string } | null;
        };
        if (data.authenticated && (data.role === "admin" || data.role === "instructor") && data.staff) {
          setSignedInUser({
            name: data.staff.name,
            email: data.staff.email,
            role: data.role,
          });
        } else if (data.authenticated && data.participant) {
          setSignedInUser({
            name: data.participant.name,
            email: data.participant.email,
            role: "participant",
          });
        } else {
          setSignedInUser(null);
        }
      }
    } catch {
      setSignedInUser(null);
    } finally {
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    checkSession();
    const onAuthChange = () => checkSession();
    window.addEventListener("fdp-auth-change", onAuthChange);
    return () => window.removeEventListener("fdp-auth-change", onAuthChange);
  }, [pathname]);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSignedInUser(null);
    window.dispatchEvent(new Event("fdp-auth-change"));
    router.push("/");
    router.refresh();
  };

  const workspaceLink =
    signedInUser?.role === "admin"
      ? { href: "/admin", label: "Admin console" }
      : signedInUser?.role === "instructor"
      ? { href: "/instructor", label: "Instructor portal" }
      : { href: "/hub", label: "Faculty hub" };

  const links = [
    { href: "/", label: "Overview" },
    { href: "/#schedule", label: "Schedule" },
    { href: "/#speakers", label: "Speakers" },
    workspaceLink,
    { href: "/poster", label: "Brochure" },
  ];

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 px-4 pt-3.5 sm:px-6">
      <div className="chrome-bar pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-5">
        <Link href="/" className="flex items-center gap-2.5 text-[#eef0f5]">
          <BrandLogo size={20} />
          <span className="text-[15px] font-medium text-[#eef0f5]">Beyond Generative AI</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[14px] transition-colors duration-150 ${
                  active ? "font-medium text-[#eef0f5]" : "text-[#a3a9b8] hover:text-[#eef0f5]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-4">
          {!authChecked ? (
            <div className="h-9 w-20" />
          ) : signedInUser ? (
            <button
              onClick={handleSignOut}
              className="btn-secondary inline-flex h-9 items-center gap-2 px-3.5 text-[13px] font-medium"
            >
              <LogOut className="h-4 w-4 text-[#a3a9b8]" strokeWidth={1.5} />
              Sign out
            </button>
          ) : (
            <>
              <Link
                href="/hub"
                className="hidden text-[14px] text-[#a3a9b8] transition-colors duration-150 hover:text-[#eef0f5] sm:inline-block"
              >
                Sign in
              </Link>
              {onOpenRegister ? (
                <button onClick={onOpenRegister} className="btn-primary h-9 px-4 text-[13px]">
                  Register
                </button>
              ) : (
                <Link
                  href="/?register=1"
                  className="btn-primary inline-flex h-9 items-center px-4 text-[13px]"
                >
                  Register
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
