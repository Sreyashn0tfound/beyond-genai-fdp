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
    <header className="no-print fixed inset-x-0 top-0 z-50 border-b border-[#bcd1f5]/[0.07] bg-[#060910]/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 sm:px-10">
        <Link href="/" className="group flex items-center gap-3">
          <BrandLogo size={32} className="transition duration-300 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="text-[14px] font-medium tracking-tight text-[#edf1f7]">
              Beyond GenAI
            </span>
            <span className="mt-0.5 font-mono text-[10px] tracking-wider text-[#7f8da6]">
              NCET · CSE (AI &amp; ML)
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13px] transition ${
                  active
                    ? "font-medium text-[#edf1f7]"
                    : "text-[#8d9ab0] hover:text-[#edf1f7]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {!authChecked ? (
            <div className="h-8 w-20" />
          ) : signedInUser ? (
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#bcd1f5]/18 bg-[#bcd1f5]/[0.05] px-4 py-1.5 text-[12px] text-[#edf1f7] transition hover:border-[#bcd1f5]/35 hover:bg-[#bcd1f5]/[0.1]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#a6c1ee]" />
              Sign Out
            </button>
          ) : (
            <>
              <Link
                href="/hub"
                className="hidden rounded-full border border-[#bcd1f5]/12 bg-[#bcd1f5]/[0.03] px-4 py-1.5 text-[12px] text-[#c7d3e6] transition hover:border-[#bcd1f5]/25 hover:text-white sm:inline-flex"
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
