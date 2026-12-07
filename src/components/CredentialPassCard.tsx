import React from "react";
import { BrandLogo } from "@/components/BrandLogo";

interface CredentialPassCardProps {
  holderName?: string;
  certId?: string;
  className?: string;
}

/**
 * Tactile physical-material NCET FDP Credential Card built in pure code
 * (brushed anodized graphite surface, metallic chip, embossed ID).
 */
export function CredentialPassCard({
  holderName = "Dr. Faculty Pass",
  certId = "NCET · 80%",
  className = "",
}: CredentialPassCardProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative h-[86px] w-[142px] select-none overflow-hidden rounded-[10px] border border-white/[0.16] bg-gradient-to-br from-[#2a2f3d] via-[#191d27] to-[#0f1219] p-3 shadow-[-12px_16px_32px_rgba(0,0,0,0.65)] ${className}`}
    >
      {/* Subtle diagonal metallic sheen */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          background:
            "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 38%, transparent 60%)",
        }}
      />

      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-center justify-between">
          {/* Contact metallic smart chip */}
          <div className="grid h-4 w-5 grid-cols-2 gap-[1px] overflow-hidden rounded-[3px] border border-white/25 bg-gradient-to-br from-[#d9dee8] to-[#8c94a6] p-[1.5px]">
            <span className="rounded-[1px] bg-black/20" />
            <span className="rounded-[1px] bg-black/15" />
            <span className="rounded-[1px] bg-black/15" />
            <span className="rounded-[1px] bg-black/20" />
          </div>
          <BrandLogo size={15} className="text-[#eef0f5]/90" />
        </div>

        <div>
          <p className="truncate text-[10px] font-medium text-[#eef0f5]/90">{holderName}</p>
          <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] tabular-nums text-[#a3a9b8]">
            <span>•••• 2026</span>
            <span className="text-[#eef0f5]">{certId.slice(-5)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
