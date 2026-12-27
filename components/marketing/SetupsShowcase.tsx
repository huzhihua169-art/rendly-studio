"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { formatLength, formatMonthlyUsd } from "@/lib/units";
import { useLocaleStore } from "@/store/useLocaleStore";

export interface MarketingSetupCardDef {
  id: "minimal_work" | "gaming_audio" | "renter_study" | "creator_pegboard";
  priceUsd: number;
  widthCm: number;
  heightCm: number;
  depthCm: number;
  deskWidthCm: number;
  woodHex: string;
  metalHex: string;
  bgHex: string;
  isTension?: boolean;
  hasPegboard?: boolean;
}

export const MARKETING_SETUPS: MarketingSetupCardDef[] = [
  {
    id: "minimal_work",
    priceUsd: 368,
    widthCm: 140,
    heightCm: 150,
    depthCm: 30,
    deskWidthCm: 140,
    woodHex: "#805536",
    metalHex: "#282A27",
    bgHex: "#EAE6DD",
  },
  {
    id: "gaming_audio",
    priceUsd: 494,
    widthCm: 140,
    heightCm: 150,
    depthCm: 30,
    deskWidthCm: 140,
    woodHex: "#805536",
    metalHex: "#282A27",
    bgHex: "#E5E0D6",
    hasPegboard: true,
  },
  {
    id: "renter_study",
    priceUsd: 320,
    widthCm: 120,
    heightCm: 250,
    depthCm: 30,
    deskWidthCm: 120,
    woodHex: "#C7A47C",
    metalHex: "#B8BDC2",
    bgHex: "#EBE6DC",
    isTension: true,
  },
  {
    id: "creator_pegboard",
    priceUsd: 530,
    widthCm: 160,
    heightCm: 150,
    depthCm: 30,
    deskWidthCm: 160,
    woodHex: "#D4C1A5",
    metalHex: "#B8BDC2",
    bgHex: "#E8E3D9",
    hasPegboard: true,
  },
];

function SetupThumb({ setup }: { setup: MarketingSetupCardDef }) {
  const railTop = setup.isTension ? 0 : 28;
  const railBottom = setup.isTension ? 156 : 124;
  const railH = railBottom - railTop;
  const xs =
    setup.id === "renter_study"
      ? [72, 160, 248]
      : setup.id === "creator_pegboard"
        ? [44, 160, 276]
        : [58, 174, 262];

  return (
    <svg
      viewBox="0 0 320 184"
      className="w-full h-full"
      aria-hidden="true"
    >
      <rect width="320" height="184" fill={setup.bgHex} />
      <rect x="0" y="156" width="320" height="28" fill="#DCD5C8" />
      <line x1="0" y1="156" x2="320" y2="156" stroke="#CFC7B8" strokeWidth="1" />

      {/* Slotted Uprights */}
      {xs.map((rx) => (
        <rect
          key={rx}
          x={rx}
          y={railTop}
          width="4"
          height={railH}
          rx="1"
          fill={setup.metalHex}
        />
      ))}

      {/* Modules per preset */}
      {setup.id === "minimal_work" && (
        <>
          <rect x="62" y="52" width="112" height="7" rx="1" fill={setup.woodHex} />
          <rect x="178" y="76" width="84" height="7" rx="1" fill={setup.woodHex} />
          {/* Books & vessel */}
          <rect x="78" y="30" width="9" height="22" rx="1" fill="#34483A" />
          <rect x="89" y="35" width="8" height="17" rx="1" fill="#C77D5B" />
          <rect x="228" y="58" width="16" height="18" rx="4" fill="#C77D5B" />
          {/* Headphone hook */}
          <path d="M266 96 H276 V106" stroke={setup.metalHex} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}

      {setup.id === "gaming_audio" && (
        <>
          <rect x="62" y="42" width="112" height="7" rx="1" fill={setup.woodHex} />
          <rect x="62" y="68" width="112" height="44" rx="2" fill={setup.metalHex} />
          {Array.from({ length: 6 }).map((_, c) =>
            Array.from({ length: 3 }).map((__, r) => (
              <circle key={`${c}-${r}`} cx={76 + c * 16} cy={79 + r * 11} r="1.4" fill="#5A5D57" />
            ))
          )}
          <rect x="178" y="74" width="84" height="7" rx="1" fill={setup.woodHex} />
          <rect x="196" y="52" width="32" height="22" rx="3" fill="#EAE2D3" stroke="#BEB5A4" strokeWidth="1" />
          <rect x="140" y="25" width="12" height="17" rx="2" fill="#282A27" />
          <circle cx="110" cy="87" r="7" fill="none" stroke="#D4C1A5" strokeWidth="2.5" />
        </>
      )}

      {setup.id === "renter_study" && (
        <>
          <rect x="76" y="56" width="84" height="7" rx="1" fill={setup.woodHex} />
          <rect x="164" y="78" width="84" height="7" rx="1" fill={setup.woodHex} />
          <rect x="180" y="54" width="10" height="24" rx="1" fill="#71816E" />
          <rect x="192" y="58" width="9" height="20" rx="1" fill="#EAE2D3" />
          <circle cx="106" cy="43" r="8" fill="#71816E" />
          <rect x="99" y="47" width="14" height="9" rx="2" fill="#C77D5B" />
        </>
      )}

      {setup.id === "creator_pegboard" && (
        <>
          <rect x="48" y="44" width="112" height="7" rx="1" fill={setup.woodHex} />
          <rect x="164" y="44" width="112" height="7" rx="1" fill={setup.woodHex} />
          <rect x="48" y="68" width="112" height="44" rx="2" fill="#282A27" />
          <rect x="114" y="81" width="34" height="22" rx="2.5" fill="#F2ECE1" />
          <rect x="186" y="22" width="28" height="22" rx="3" fill="#EAE2D3" />
          <rect x="242" y="24" width="16" height="20" rx="3" fill="#C77D5B" />
          <path d="M280 94 H290 V104" stroke={setup.metalHex} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Ghosted $0 Reference Desk outline */}
      <rect
        x={xs[0] - 12}
        y="124"
        width={xs[xs.length - 1] - xs[0] + 28}
        height="7"
        rx="1.5"
        fill="#F6F3EC"
        fillOpacity="0.82"
        stroke="#9A9386"
        strokeWidth="1"
        strokeDasharray="4 3"
      />
      <rect
        x={xs[0] - 4}
        y="131"
        width="5"
        height="25"
        fill="none"
        stroke="#9A9386"
        strokeWidth="1"
        strokeDasharray="3 2"
      />
      <rect
        x={xs[xs.length - 1] + 3}
        y="131"
        width="5"
        height="25"
        fill="none"
        stroke="#9A9386"
        strokeWidth="1"
        strokeDasharray="3 2"
      />
    </svg>
  );
}

export function SetupsShowcase() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).setups;

  return (
    <section
      id="setups"
      className="mx-auto max-w-[1240px] px-5 py-20 md:px-10 md:py-24 border-t border-[#D8D2C7]/80 scroll-mt-16"
    >
      <div className="max-w-[620px]">
        <div className="inline-flex items-center gap-2 text-[11.5px] font-medium tracking-[0.1em] uppercase text-[#77766F]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C77D5B]" aria-hidden="true" />
          <span>{t.eyebrow}</span>
        </div>
        <h2 className="mt-3 text-[30px] md:text-[40px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#282A27]">
          {t.title}
        </h2>
        <p className="mt-3 text-[15px] md:text-[16px] leading-[1.6] text-[#5B5A53]">
          {t.subtitle}
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {MARKETING_SETUPS.map((setup) => {
          const card = t.cards[setup.id];
          const monthly = formatMonthlyUsd(setup.priceUsd);
          const dimsLabel = `${formatLength(setup.widthCm, unit, { compact: true })} W × ${formatLength(setup.heightCm, unit, { compact: true })} H × ${formatLength(setup.depthCm, unit, { compact: true })} D`;
          const deskLabel = formatLength(setup.deskWidthCm, unit, { compact: true });

          return (
            <Link
              key={setup.id}
              href={`/studio?preset=${setup.id}`}
              data-setup-card={setup.id}
              className="group flex flex-col overflow-hidden rounded-[20px] border border-[#D8D2C7] bg-[#F6F3EC] transition-all duration-200 apple-ease hover:border-[#34483A] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgba(40,42,39,0.22)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#D8D2C7]/75">
                <div className="w-full h-full transition-transform duration-300 apple-ease group-hover:scale-[1.03]">
                  <SetupThumb setup={setup} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-1.5 inline-flex self-start items-center rounded-full bg-[#EAE6DD] px-2.5 py-0.5 text-[10px] font-medium tracking-[0.04em] uppercase text-[#34483A]">
                  {card.badge}
                </div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#282A27] leading-snug">
                    {card.name}
                  </h3>
                </div>

                <div className="mt-1.5 text-[11.5px] font-medium text-[#77766F] tabular-nums">
                  {dimsLabel} · {t.fitsDesk} {deskLabel} {t.deskSuffix}
                </div>

                <p className="mt-3 text-[13px] leading-[1.55] text-[#5B5A53] flex-1">
                  {card.description}
                </p>

                <div className="mt-4 pt-3.5 border-t border-[#D8D2C7]/70 flex items-end justify-between gap-2">
                  <div>
                    <div className="text-[20px] font-semibold text-[#282A27] tabular-nums leading-none">
                      ${setup.priceUsd}
                    </div>
                    <div className="mt-1 text-[11px] text-[#77766F] tabular-nums">
                      {t.orMo} ${monthly}
                      {t.moSuffix} · {t.hardwareIncluded}
                    </div>
                  </div>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAE6DD] text-[#34483A] transition-colors group-hover:bg-[#34483A] group-hover:text-[#F6F3EC]">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
