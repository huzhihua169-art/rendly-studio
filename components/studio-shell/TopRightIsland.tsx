"use client";

import React from "react";
import { Redo2, Undo2 } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { formatMonthlyUsd } from "@/lib/units";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";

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

  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const setUnit = useLocaleStore((s) => s.setUnit);
  const t = getCopy(locale).studio;
  const monthlyUsd = formatMonthlyUsd(phase1TotalUsd);

  return (
    <div className="pointer-events-auto shrink-0 apple-glass rounded-full h-11 pl-1.5 pr-1.5 flex items-center gap-1 md:gap-1.5">
      {/* Lightweight in | cm unit switch (always accessible including narrow mobile) */}
      <button
        type="button"
        data-studio-unit-mobile="true"
        onClick={() => setUnit(unit === "in" ? "cm" : "in")}
        aria-label={`Switch unit to ${unit === "in" ? "cm" : "in"}`}
        className="sm:hidden cursor-pointer h-8 px-2 rounded-full bg-[#E4DED2]/85 text-[10.5px] font-semibold text-[#282A27] tabular-nums"
      >
        {unit}
      </button>

      <div
        role="group"
        aria-label="Measurement unit"
        className="hidden sm:inline-flex items-center rounded-full bg-[#E4DED2]/85 p-0.5 text-[10.5px] font-medium tabular-nums"
      >
        {(["in", "cm"] as const).map((u) => (
          <button
            key={u}
            type="button"
            data-studio-unit={u}
            aria-pressed={unit === u}
            onClick={() => setUnit(u)}
            className={`cursor-pointer h-6 px-2.5 rounded-full transition-colors ${
              unit === u
                ? "bg-[#2F3E30] text-[#FAF8F4]"
                : "text-[#6E6A63] hover:text-[#181A18]"
            }`}
          >
            {u}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={undo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        className={`inline-flex w-8 h-8 rounded-full items-center justify-center transition-colors duration-150 ${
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

      {/* Always-visible live dynamic price + monthly installment */}
      <div
        data-live-price="true"
        className="hidden lg:flex items-baseline gap-1.5 px-2.5 text-[12px] tabular-nums whitespace-nowrap"
      >
        <span className="font-semibold text-[#282A27]">
          ${phase1TotalUsd.toLocaleString()}
        </span>
        <span className="text-[#77766F] text-[11px]">
          · {locale === "zh" ? "或" : "or"} ${monthlyUsd}
          {locale === "zh" ? "/月" : "/mo"}
        </span>
      </div>

      <button
        type="button"
        data-review-buy-btn="true"
        onClick={() => setBomDrawerOpen(true)}
        aria-label={`${t.reviewSave} ($${phase1TotalUsd.toLocaleString()})`}
        className="cursor-pointer h-9 md:h-8 px-3 md:px-4 rounded-full bg-[#2F3E30] hover:bg-[#233024] text-[#FAF8F4] text-[11.5px] md:text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums transition-all duration-200 apple-ease active:scale-[0.97] shadow-[0_4px_14px_rgba(47,62,48,0.2)]"
      >
        <span className="lg:hidden">
          ${phase1TotalUsd.toLocaleString()} · {t.saveShort}
        </span>
        <span className="hidden lg:inline">{t.reviewSave}</span>
      </button>
    </div>
  );
}
