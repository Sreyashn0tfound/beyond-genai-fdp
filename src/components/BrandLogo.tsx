import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Flat monochrome geometric orbital mark (no gradient tile or sparkle glow).
 */
export function BrandLogo({ size = 24, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.85" />
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="4.2"
        transform="rotate(-32 12 12)"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeOpacity="0.45"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}
