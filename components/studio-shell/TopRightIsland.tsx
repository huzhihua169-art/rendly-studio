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
    <div className="pointer-events-auto shrink-0 apple-glass rounded-full h-11 px-1.5 flex items-center gap-1">
      <button
        type="button"
        onClick={undo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        className={`hidden sm:inline-flex w-8 h-8 rounded-full items-center justify-center transition-colors duration-150 ${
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
        className={`hidden sm:inline-flex w-8 h-8 rounded-full items-center justify-center transition-colors duration-150 ${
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
        className="cursor-pointer sm:ml-1 h-8 px-3.5 sm:px-5 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] text-[#F6F3EC] text-[12px] sm:text-[12.5px] font-medium inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 tabular-nums transition-all duration-200 apple-ease active:scale-[0.97] shadow-[0_4px_14px_rgba(52,72,58,0.25)]"
      >
        <ShoppingBag className="w-3.5 h-3.5 text-[#D4C1A5] shrink-0" />
        <span className="sm:hidden">
          Buy · ${phase1TotalUsd.toLocaleString()}
        </span>
        <span className="hidden sm:inline">
          Review &amp; Buy · ${phase1TotalUsd.toLocaleString()}
        </span>
      </button>
    </div>
  );
}
