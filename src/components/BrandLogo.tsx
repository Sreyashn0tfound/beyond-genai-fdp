import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Bespoke Saltmere-inspired orbital star mark for Beyond Generative AI FDP (NCET).
 */
export function BrandLogo({ size = 30, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="beyond-logo-bg" cx="30%" cy="20%" r="85%">
          <stop offset="0%" stopColor="#142038" />
          <stop offset="100%" stopColor="#060910" />
        </radialGradient>
        <linearGradient
          id="beyond-logo-ring"
          x1="8"
          y1="8"
          x2="56"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#dbe8ff" />
          <stop offset="55%" stopColor="#7fa6ea" />
          <stop offset="100%" stopColor="#3f5f9e" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient
          id="beyond-logo-star"
          x1="20"
          y1="20"
          x2="44"
          y2="44"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#9ec0ff" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#beyond-logo-bg)" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#bcd1f5"
        strokeOpacity="0.2"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="32" r="20" stroke="url(#beyond-logo-ring)" strokeWidth="1.5" />
      <ellipse
        cx="32"
        cy="32"
        rx="22"
        ry="9.5"
        transform="rotate(-32 32 32)"
        stroke="#a6c1ee"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <circle cx="48.5" cy="21.5" r="2.2" fill="#d5e4ff" />
      <path
        d="M32 19.5C32.9 26.8 37.2 31.1 44.5 32C37.2 32.9 32.9 37.2 32 44.5C31.1 37.2 26.8 32.9 19.5 32C26.8 31.1 31.1 26.8 32 19.5Z"
        fill="url(#beyond-logo-star)"
      />
    </svg>
  );
}
