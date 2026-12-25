"use client";

import React, { useState } from "react";
import { Redo2, Search, Share2, ShoppingBag, Undo2, Volume2, VolumeX, X } from "lucide-react";
import { useDeskStore, type StudioMode } from "@/store/useDeskStore";

const NAV_ITEMS: { id: StudioMode; label: string }[] = [
  { id: "build", label: "Build" },
  { id: "ai_design", label: "Ideas" },
  { id: "materials", label: "Materials" },
];

export function TopNav({ totalPieces }: { totalPieces: number }) {
  const studioMode = useDeskStore((s) => s.studioMode);
  const searchQuery = useDeskStore((s) => s.searchQuery);
  const soundMuted = useDeskStore((s) => s.soundMuted);
  const canUndo = useDeskStore((s) => s.past.length > 0);
  const canRedo = useDeskStore((s) => s.future.length > 0);
  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const setPanelOpen = useDeskStore((s) => s.setPanelOpen);
  const setSearchQuery = useDeskStore((s) => s.setSearchQuery);
  const toggleSoundMuted = useDeskStore((s) => s.toggleSoundMuted);
  const undo = useDeskStore((s) => s.undo);
  const redo = useDeskStore((s) => s.redo);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);

  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="h-[64px] shrink-0 border-b border-[#D8D2C7] bg-[#EAE6DD] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 z-30">
      {/* Left: Clean Rendly architectural roof wordmark */}
      <button
        type="button"
        onClick={() => {
          setStudioMode("build");
          setPanelOpen(true);
        }}
        className="cursor-pointer flex items-center text-left group shrink-0"
      >
        <div className="flex items-center text-[#282A27]">
          <svg
            viewBox="0 0 112 28"
            className="h-[24px] sm:h-[28px] w-auto overflow-visible"
            aria-label="Rendly"
          >
            <path
              d="M4 11 L15 3 L26 11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="4"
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
        </div>
      </button>

      {/* Center: Workflow Navigation */}
      <nav
        aria-label="Workspace Sections"
        className="min-w-0 flex items-center gap-3 sm:gap-8 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const active = studioMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setStudioMode(item.id);
                setPanelOpen(true);
              }}
              className={`cursor-pointer relative py-2 text-[12px] sm:text-[13px] whitespace-nowrap transition-colors duration-200 ${
                active
                  ? "font-medium text-[#282A27]"
                  : "font-normal text-[#77766F] hover:text-[#282A27]"
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#34483A] rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Search + Undo/Redo + Audio Mute + Cart (N) + Save & Share */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {searchOpen ? (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-[8px] border border-[#D8D2C7] bg-[#F6F3EC]">
            <Search className="w-3.5 h-3.5 text-[#77766F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search furniture..."
              autoFocus
              className="w-20 sm:w-32 bg-transparent text-[12px] text-[#282A27] placeholder:text-[#77766F] focus:outline-none"
            />
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchQuery("");
                setSearchOpen(false);
              }}
              className="cursor-pointer text-[#77766F] hover:text-[#282A27]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Search items"
            onClick={() => setSearchOpen(true)}
            className="hidden sm:inline-flex cursor-pointer p-1.5 rounded-[7px] text-[#282A27] hover:bg-[#E4DED2] transition-colors duration-200"
            title="Search furniture and decor"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className={`p-1 sm:p-1.5 rounded-[7px] transition-colors duration-150 ${
            canUndo
              ? "cursor-pointer text-[#282A27] hover:bg-[#E4DED2]"
              : "cursor-not-allowed text-[#77766F]/40"
          }`}
        >
          <Undo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          className={`p-1 sm:p-1.5 rounded-[7px] transition-colors duration-150 ${
            canRedo
              ? "cursor-pointer text-[#282A27] hover:bg-[#E4DED2]"
              : "cursor-not-allowed text-[#77766F]/40"
          }`}
        >
          <Redo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        <button
          type="button"
          onClick={toggleSoundMuted}
          aria-label={soundMuted ? "Unmute snap audio" : "Mute snap audio"}
          aria-pressed={!soundMuted}
          title={soundMuted ? "Unmute Snap Audio" : "Mute Snap Audio"}
          className={`hidden sm:inline-flex cursor-pointer p-1.5 rounded-[7px] transition-colors duration-200 ${
            soundMuted
              ? "text-[#77766F] hover:bg-[#E4DED2]"
              : "text-[#34483A] hover:bg-[#E4DED2]"
          }`}
        >
          {soundMuted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        <span className="hidden sm:inline-block h-4 w-px bg-[#D8D2C7]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setBomDrawerOpen(true)}
          className="cursor-pointer hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC] text-[11.5px] font-medium text-[#282A27] hover:border-[#34483A] transition-colors duration-200 tabular-nums"
          title="Review items in Cart"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#34483A]" />
          <span>Cart ({totalPieces})</span>
        </button>

        <button
          type="button"
          onClick={() => requestPosterCapture()}
          className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[11.5px] sm:text-[12px] font-medium hover:bg-[#2A3B2F] transition-colors duration-200 shadow-xs active:scale-[0.98] whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 hidden sm:inline" />
          <span className="sm:hidden">Share</span>
          <span className="hidden sm:inline">Save &amp; Share</span>
        </button>
      </div>
    </header>
  );
}
