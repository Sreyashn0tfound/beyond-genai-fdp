import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Crisp monochrome orbital mark — exact 1:1 match with src/app/icon.svg.
 */
export function BrandLogo({ size = 22, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.9" />
      <ellipse
        cx="12"
        cy="12"
        rx="10.2"
        ry="4.2"
        transform="rotate(-30 12 12)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}
