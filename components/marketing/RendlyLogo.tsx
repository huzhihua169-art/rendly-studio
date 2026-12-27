"use client";

import React from "react";

export function RendlyLogo({ className = "h-[24px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 92 28"
      className={`${className} w-auto overflow-visible shrink-0`}
      aria-label="rendly"
    >
      <path
        d="M2 10 L12 2.5 L22 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="2"
        y="22"
        fill="currentColor"
        fontSize="20"
        fontWeight="500"
        letterSpacing="-0.03em"
        fontFamily="var(--font-poppins), sans-serif"
      >
        rendly
      </text>
    </svg>
  );
}
