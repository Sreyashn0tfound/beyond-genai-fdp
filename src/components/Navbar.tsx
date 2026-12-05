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
  const [signedInUser, setSignedInUser] = useState<{ name: string; email: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          participant: { name: string; email: string } | null;
        };
        setSignedInUser(data.authenticated ? data.participant : null);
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

  const links = [
    { href: "/", label: "Overview" },
    { href: "/#schedule", label: "Schedule" },
    { href: "/#speakers", label: "Speakers" },
    { href: "/hub", label: "Faculty Hub" },
    { href: "/poster", label: "Poster" },
    { href: "/admin", label: "Admin" },
  ];

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 px-4 pt-3.5 sm:px-6">
      {/* True Glass Capsule Chrome (no nested backdrop-filters inside) */}
      <div className="glass glass-pill glass-smoke pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-5">
        <Link href="/" className="group flex items-center gap-2.5">
          <BrandLogo size={30} className="transition duration-300 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="text-[13.5px] font-medium tracking-tight text-white">
              Beyond GenAI
            </span>
            <span className="mt-0.5 font-mono text-[9.5px] tracking-wider text-[#a7b7d1]">
              NCET · CSE (AI &amp; ML)
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition ${
                  active
                    ? "glass-plate font-medium text-white"
                    : "text-[#aebcd3] hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {!authChecked ? (
            <div className="h-8 w-20" />
          ) : signedInUser ? (
            <button
              onClick={handleSignOut}
              className="glass-plate inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] text-white transition hover:bg-white/[0.18]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#a6c1ee]" />
              Sign Out
            </button>
          ) : (
            <>
              <Link
                href="/hub"
                className="hidden rounded-full px-3.5 py-1.5 text-[12px] text-[#dce6f7] transition hover:bg-white/[0.08] sm:inline-flex"
              >
                Sign In
              </Link>
              {onOpenRegister ? (
                <button
                  onClick={onOpenRegister}
                  className="btn-cerulean rounded-full px-4 py-1.5 text-[12px] font-medium"
                >
                  Register
                </button>
              ) : (
                <Link
                  href="/?register=1"
                  className="btn-cerulean rounded-full px-4 py-1.5 text-[12px] font-medium"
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
