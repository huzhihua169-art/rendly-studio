"use client";

import React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { formatLength } from "@/lib/units";
import { useLocaleStore } from "@/store/useLocaleStore";

function HeroArchitecturalGraphic({
  deskNote,
  unitLabel,
  heightLabel,
}: {
  deskNote: string;
  unitLabel: string;
  heightLabel: string;
}) {
  return (
    <div className="relative rounded-[24px] border border-[#D8D2C7] bg-[#F6F3EC] p-6 md:p-8 shadow-[0_24px_60px_-34px_rgba(40,42,39,0.22)]">
      {/* Subtle dimension top corner tag */}
      <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.06em] uppercase text-[#77766F] tabular-nums">
        <span>Minimalist · Creator Wall</span>
        <span className="text-[#34483A]">{unitLabel}</span>
      </div>

      <svg
        viewBox="0 0 540 420"
        className="mt-4 w-full h-auto"
        role="img"
        aria-label="Architectural elevation of a Rendly modular wall shelving system mounted above a customer-owned reference desk"
      >
        {/* Warm plaster architectural wall panels */}
        <rect x="0" y="0" width="540" height="350" rx="12" fill="#EAE6DD" />
        <line x1="180" y1="0" x2="180" y2="350" stroke="#DDD6C9" strokeWidth="1" />
        <line x1="360" y1="0" x2="360" y2="350" stroke="#DDD6C9" strokeWidth="1" />
        <line x1="0" y1="120" x2="540" y2="120" stroke="#DDD6C9" strokeWidth="1" />
        <line x1="0" y1="240" x2="540" y2="240" stroke="#DDD6C9" strokeWidth="1" />

        {/* Floor plane */}
        <rect x="0" y="348" width="540" height="72" rx="10" fill="#E1DBD0" />
        <line x1="0" y1="348" x2="540" y2="348" stroke="#CFC8BA" strokeWidth="1.2" />

        {/* Soft ambient floor shadow */}
        <ellipse cx="270" cy="356" rx="195" ry="9" fill="#B8B0A0" fillOpacity="0.32" />

        {/* Height dimension line */}
        <line x1="58" y1="54" x2="58" y2="256" stroke="#8C877E" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="52" y1="54" x2="64" y2="54" stroke="#8C877E" strokeWidth="1" />
        <line x1="52" y1="256" x2="64" y2="256" stroke="#8C877E" strokeWidth="1" />
        <text
          x="50"
          y="160"
          textAnchor="end"
          fill="#6E6D66"
          fontSize="11"
          fontWeight="500"
          fontFamily="var(--font-poppins), sans-serif"
        >
          {heightLabel}
        </text>

        {/* Three slender matte-black slotted aluminum rails (80cm + 60cm bays) */}
        {[114, 290, 422].map((rx) => (
          <g key={rx}>
            <rect x={rx} y="54" width="6" height="202" rx="1" fill="#282A27" />
            {[74, 96, 118, 140, 162, 184, 206, 228].map((sy) => (
              <rect key={sy} x={rx + 2} y={sy} width="2" height="10" rx="0.5" fill="#636560" />
            ))}
          </g>
        ))}

        {/* Bay 1 (left, 80cm): Walnut shelf + magnetic matte-black pegboard */}
        {/* Shelf warm bounce wash */}
        <rect x="120" y="96" width="170" height="28" fill="#FFF2DC" fillOpacity="0.4" />
        <rect x="120" y="88" width="170" height="9" rx="1.5" fill="#805536" />
        <rect x="120" y="95" width="170" height="2" rx="0.5" fill="#5D3C24" />
        {/* Brackets */}
        <rect x="123" y="97" width="4" height="18" fill="#282A27" />
        <rect x="283" y="97" width="4" height="18" fill="#282A27" />
        {/* Books + terracotta planter on shelf */}
        <rect x="142" y="42" width="12" height="46" rx="1" fill="#34483A" />
        <rect x="156" y="49" width="10" height="39" rx="1" fill="#C77D5B" />
        <rect x="168" y="45" width="13" height="43" rx="1" fill="#D4C1A5" />
        {/* Minimal ceramic vessel */}
        <rect x="242" y="64" width="22" height="24" rx="5" fill="#C77D5B" />
        <ellipse cx="253" cy="64" rx="11" ry="3" fill="#B56E4D" />

        {/* Pegboard */}
        <rect x="120" y="138" width="170" height="84" rx="3" fill="#282A27" />
        {Array.from({ length: 8 }).map((_, col) =>
          Array.from({ length: 4 }).map((__, row) => (
            <circle
              key={`${col}-${row}`}
              cx={138 + col * 19}
              cy={154 + row * 17}
              r="1.9"
              fill="#555852"
            />
          ))
        )}
        {/* Headphones hung on pegboard */}
        <path
          d="M168 164 A16 16 0 0 1 200 164"
          fill="none"
          stroke="#D4C1A5"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect x="162" y="164" width="9" height="18" rx="4" fill="#D4C1A5" />
        <rect x="197" y="164" width="9" height="18" rx="4" fill="#D4C1A5" />
        {/* Small storage bin on pegboard */}
        <rect x="228" y="172" width="44" height="32" rx="3" fill="#F2ECE1" />
        <line x1="228" y1="181" x2="272" y2="181" stroke="#D8D2C7" strokeWidth="1" />

        {/* Bay 2 (right, 60cm): Shelf with speaker + trailing olive plant */}
        <rect x="296" y="156" width="126" height="26" fill="#FFF2DC" fillOpacity="0.36" />
        <rect x="296" y="148" width="126" height="9" rx="1.5" fill="#805536" />
        <rect x="296" y="155" width="126" height="2" rx="0.5" fill="#5D3C24" />
        {/* Vintage cream speaker */}
        <rect x="314" y="114" width="48" height="34" rx="4" fill="#EAE2D3" stroke="#C9C0B0" strokeWidth="1" />
        <rect x="320" y="120" width="36" height="22" rx="2" fill="#2A2825" />
        <rect x="320" y="117" width="36" height="2" fill="#C5A368" />
        {/* Olive planter */}
        <rect x="380" y="124" width="22" height="24" rx="3" fill="#D4C1A5" />
        <circle cx="385" cy="112" r="10" fill="#71816E" />
        <circle cx="397" cy="109" r="9" fill="#5B6E59" />
        <circle cx="391" cy="102" r="8" fill="#71816E" />

        {/* Subtle side-mounted headphone hook on right rail */}
        <path
          d="M428 190 H442 V202"
          fill="none"
          stroke="#282A27"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Reference Desk ($0 customer-owned, architectural dashed/ghosted outline + clean wood top) */}
        <g opacity="0.72">
          <rect
            x="92"
            y="256"
            width="356"
            height="12"
            rx="2"
            fill="#F6F3EC"
            stroke="#9C968B"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />
          <rect
            x="108"
            y="268"
            width="8"
            height="80"
            fill="#EAE6DD"
            stroke="#9C968B"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          />
          <rect
            x="424"
            y="268"
            width="8"
            height="80"
            fill="#EAE6DD"
            stroke="#9C968B"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          />
          {/* Minimal reference monitor outline */}
          <rect
            x="220"
            y="214"
            width="92"
            height="34"
            rx="2"
            fill="#F6F3EC"
            fillOpacity="0.6"
            stroke="#9C968B"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <line x1="266" y1="248" x2="266" y2="256" stroke="#9C968B" strokeWidth="1.2" />
          <line x1="248" y1="256" x2="284" y2="256" stroke="#9C968B" strokeWidth="1.5" />
        </g>

        {/* Reference desk caption pill */}
        <text
          x="270"
          y="322"
          textAnchor="middle"
          fill="#6E6D66"
          fontSize="11.5"
          fontWeight="500"
          fontFamily="var(--font-poppins), sans-serif"
        >
          {deskNote}
        </text>
      </svg>

      {/* Bottom editorial caption bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8D2C7]/75 pt-3.5 text-[12px] text-[#77766F]">
        <span className="inline-flex items-center gap-2 font-medium text-[#282A27]">
          <span className="w-2 h-2 rounded-full bg-[#C77D5B]" aria-hidden="true" />
          Walnut + Matte Black
        </span>
        <span className="tabular-nums font-semibold text-[#34483A]">$368 · or $31/mo</span>
      </div>
    </div>
  );
}

export function HeroSection() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).hero;

  const widthLabel = formatLength(140, unit, { compact: true });
  const heightLabel = formatLength(150, unit, { compact: true });

  return (
    <section className="relative mx-auto max-w-[1240px] px-5 pt-14 pb-20 md:px-10 md:pt-24 md:pb-28">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Left: Calm architectural typography */}
        <div className="lg:col-span-6 space-y-7">
          <div className="inline-flex items-center gap-2.5 text-[11.5px] font-medium tracking-[0.09em] uppercase text-[#77766F]">
            <span className="w-2 h-2 rounded-full bg-[#C77D5B]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </div>

          <h1 className="text-[38px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.06] tracking-[-0.03em] text-[#282A27]">
            {t.title}
          </h1>

          <p className="max-w-[520px] text-[15.5px] md:text-[17px] leading-[1.62] text-[#5B5A53]">
            {t.subtitle}
          </p>

          {/* Dual CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/studio"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#34483A] px-7 text-[14px] font-medium text-[#F6F3EC] shadow-[0_10px_28px_rgba(52,72,58,0.22)] transition-all duration-200 apple-ease hover:bg-[#2A3B2F] active:scale-[0.98]"
            >
              <span>{t.primaryCta}</span>
              <ArrowRight className="w-4 h-4 text-[#D4C1A5]" />
            </Link>

            <a
              href="#setups"
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-[#C9C2B5] bg-[#F6F3EC]/80 px-6 text-[14px] font-medium text-[#282A27] transition-all duration-200 apple-ease hover:border-[#34483A] hover:bg-[#F6F3EC] active:scale-[0.98]"
            >
              <span>{t.secondaryCta}</span>
              <ArrowDownRight className="w-4 h-4 text-[#77766F]" />
            </a>
          </div>

          {/* 3 restrained editorial facts */}
          <div className="grid grid-cols-3 gap-4 border-t border-[#D8D2C7] pt-7 max-w-[520px]">
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] tabular-nums leading-tight">
                {t.statPrice}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statPriceLabel}
              </div>
            </div>
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] tabular-nums leading-tight">
                {t.statInstall}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statInstallLabel}
              </div>
            </div>
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] leading-tight">
                {t.statHardware}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statHardwareLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Elevated architectural wall system preview */}
        <div className="lg:col-span-6">
          <HeroArchitecturalGraphic
            deskNote={t.deskNote}
            unitLabel={`${widthLabel} W × ${heightLabel} H`}
            heightLabel={heightLabel}
          />
        </div>
      </div>
    </section>
  );
}
