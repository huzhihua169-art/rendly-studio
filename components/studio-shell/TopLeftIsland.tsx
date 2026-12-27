"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Share2, Sparkles } from "lucide-react";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";
import { getCopy } from "@/lib/i18n";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { formatMonthlyUsd } from "@/lib/units";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";

export function TopLeftIsland() {
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const applyRoomSetup = useDeskStore((s) => s.applyRoomSetup);
  const setOnboardingOpen = useDeskStore((s) => s.setOnboardingOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const locale = useLocaleStore((s) => s.locale);
  const t = getCopy(locale);

  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const currentSetup =
    ROOM_SETUPS.find((s) => s.id === roomSetupId) ?? ROOM_SETUPS[0];

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div
      ref={rootRef}
      className="relative pointer-events-auto min-w-0 flex-1 md:flex-none md:shrink-0"
    >
      <div className="apple-glass rounded-full h-11 pl-2.5 md:pl-4 pr-1.5 md:pr-2 flex items-center gap-1.5 md:gap-3 min-w-0 max-w-full">
        <Link
          href="/"
          aria-label="Back to Rendly home"
          title={locale === "zh" ? "返回品牌主页" : "Back to home"}
          className="flex items-center text-[#282A27] shrink-0 active:scale-[0.97] transition-all hover:opacity-75"
        >
          <RendlyLogo className="h-[20px] md:h-[23px]" />
        </Link>

        <button
          type="button"
          data-preset-dropdown="true"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((o) => !o)}
          className="cursor-pointer min-w-0 flex-1 md:flex-none md:max-w-none h-8 pl-2 md:pl-3.5 pr-1.5 md:pr-3 rounded-full bg-[#E4DED2]/75 hover:bg-[#E4DED2] text-[#282A27] text-[11px] md:text-[12px] font-medium inline-flex items-center gap-1 md:gap-1.5 transition-colors duration-200 apple-ease active:scale-[0.98]"
        >
          <span className="min-w-0 flex-1 md:flex-none truncate">
            {currentSetup.name}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#77766F] shrink-0 transition-transform duration-200 apple-ease ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Switch space preset"
          className="ios-scroll apple-glass animate-apple-pop absolute left-0 top-[calc(100%+10px)] w-[288px] md:w-[300px] max-w-[calc(100vw-1.5rem)] max-h-[70dvh] overflow-y-auto overscroll-contain rounded-2xl p-2 z-40"
        >
          <div className="px-3 py-1.5 text-[10.5px] font-medium tracking-[0.12em] uppercase text-[#77766F]">
            {locale === "zh" ? "预设墙面方案" : "Wall Setups"}
          </div>
          <div className="space-y-1">
            {ROOM_SETUPS.map((setup) => {
              const active = setup.id === roomSetupId;
              const mo = formatMonthlyUsd(setup.referencePriceUsd);
              return (
                <button
                  key={setup.id}
                  role="menuitem"
                  type="button"
                  data-dropdown-setup={setup.id}
                  onClick={() => {
                    applyRoomSetup(setup.id);
                    setMenuOpen(false);
                  }}
                  className={`cursor-pointer w-full rounded-xl px-3 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors duration-150 ${
                    active
                      ? "bg-[#34483A] text-[#F6F3EC]"
                      : "text-[#282A27] hover:bg-[#E4DED2]/75"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12.5px] font-medium truncate">
                        {setup.name}
                      </span>
                      {setup.id === "minimal_work" && !active && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#C77D5B] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div
                      className={`text-[10.5px] truncate mt-0.5 tabular-nums ${
                        active ? "text-[#F6F3EC]/80" : "text-[#77766F]"
                      }`}
                    >
                      {setup.styleTag} ·{" "}
                      {setup.referencePriceUsd > 0
                        ? `$${setup.referencePriceUsd} · $${mo}${t.setups.moSuffix}`
                        : locale === "zh"
                          ? "从零开始"
                          : "Start from $0"}
                    </div>
                  </div>
                  {active && (
                    <Check className="w-4 h-4 shrink-0 text-[#D4C1A5]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="my-2 h-px bg-[#D8D2C7]/75" />

          <div className="space-y-1">
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setOnboardingOpen(true);
              }}
              className="cursor-pointer w-full rounded-xl px-3 py-2 text-left text-[12px] font-medium text-[#282A27] hover:bg-[#E4DED2]/75 flex items-center gap-2 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#34483A]" />
              <span>{locale === "zh" ? "重新引导选择" : "Quick Setup Guide"}</span>
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                requestPosterCapture();
              }}
              className="cursor-pointer w-full rounded-xl px-3 py-2 text-left text-[12px] font-medium text-[#282A27] hover:bg-[#E4DED2]/75 flex items-center gap-2 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-[#34483A]" />
              <span>{locale === "zh" ? "保存与分享海报" : "Save & Share Moodboard"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
