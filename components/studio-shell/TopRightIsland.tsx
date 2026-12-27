"use client";

import React from "react";
import { Redo2, ShoppingBag, Undo2 } from "lucide-react";
import { useDeskStore } from "@/store/useDeskStore";

export function TopRightIsland({
  phase1TotalUsd,
}: {
  phase1TotalUsd: number;
}) {
  const canUndo = useDeskStore((s) => s.past.length > 0);
  const canRedo = useDeskStore((s) => s.future.length > 0);
  const undo = useDeskStore((s) => s.undo);
  const redo = useDeskStore((s) => s.redo);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);

  return (
    <div className="pointer-events-auto shrink-0 apple-glass rounded-full h-11 pl-1.5 pr-1.5 md:px-1.5 flex items-center gap-0.5 md:gap-1">
      <button
        type="button"
        onClick={undo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        className={`inline-flex w-9 h-9 md:w-8 md:h-8 rounded-full items-center justify-center transition-colors duration-150 ${
          canUndo
            ? "cursor-pointer text-[#282A27] hover:bg-[#E4DED2]/80 active:scale-95"
            : "cursor-not-allowed text-[#77766F]/40"
        }`}
      >
        <Undo2 className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={redo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
        className={`hidden md:inline-flex w-8 h-8 rounded-full items-center justify-center transition-colors duration-150 ${
          canRedo
            ? "cursor-pointer text-[#282A27] hover:bg-[#E4DED2]/80 active:scale-95"
            : "cursor-not-allowed text-[#77766F]/40"
        }`}
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-review-buy-btn="true"
        onClick={() => setBomDrawerOpen(true)}
        aria-label={`Buy for $${phase1TotalUsd.toLocaleString()}`}
        className="cursor-pointer md:ml-1 h-9 md:h-8 px-2.5 md:px-5 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] text-[#F6F3EC] text-[11.5px] md:text-[12.5px] font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 tabular-nums transition-all duration-200 apple-ease active:scale-[0.97] shadow-[0_4px_14px_rgba(52,72,58,0.25)]"
      >
        <ShoppingBag className="hidden md:inline w-3.5 h-3.5 text-[#D4C1A5] shrink-0" />
        <span className="md:hidden">
          ${phase1TotalUsd.toLocaleString()} · Buy
        </span>
        <span className="hidden md:inline">
          Review &amp; Buy · ${phase1TotalUsd.toLocaleString()}
        </span>
      </button>
    </div>
  );
}
