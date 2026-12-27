"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Share2, Sparkles } from "lucide-react";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";

export function TopLeftIsland() {
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const applyRoomSetup = useDeskStore((s) => s.applyRoomSetup);
  const setOnboardingOpen = useDeskStore((s) => s.setOnboardingOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const resetCameraView = useDeskStore((s) => s.resetCameraView);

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
    <div ref={rootRef} className="relative pointer-events-auto shrink-0">
      <div className="apple-glass rounded-full h-11 pl-3 sm:pl-4 pr-1.5 sm:pr-2 flex items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={resetCameraView}
          aria-label="Rendly Studio"
          title="Reset camera view"
          className="cursor-pointer flex items-center text-[#282A27] shrink-0 active:scale-[0.97] transition-transform"
        >
          <svg
            viewBox="0 0 92 28"
            className="h-[22px] sm:h-[24px] w-auto overflow-visible"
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
        </button>

        <button
          type="button"
          data-preset-dropdown="true"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((o) => !o)}
          className="cursor-pointer h-8 pl-2.5 sm:pl-3.5 pr-2 sm:pr-3 rounded-full bg-[#E4DED2]/75 hover:bg-[#E4DED2] text-[#282A27] text-[11.5px] sm:text-[12px] font-medium inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors duration-200 apple-ease active:scale-[0.98]"
        >
          <span className="max-w-[92px] sm:max-w-none truncate">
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
          className="apple-glass animate-apple-pop absolute left-0 top-[calc(100%+10px)] w-[290px] rounded-2xl p-2 z-40"
        >
          <div className="px-3 py-1.5 text-[10.5px] font-medium tracking-[0.12em] uppercase text-[#77766F]">
            Spaces
          </div>
          <div className="space-y-1">
            {ROOM_SETUPS.map((setup) => {
              const active = setup.id === roomSetupId;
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
                      {setup.id === "gaming_work" && !active && (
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
                        ? `$${setup.referencePriceUsd.toLocaleString()}`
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
              <span>Quick Setup Guide</span>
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
              <span>Save &amp; Share Setup</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
