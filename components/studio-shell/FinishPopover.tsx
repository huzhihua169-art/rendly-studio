"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Check } from "lucide-react";
import { useDeskStore } from "@/store/useDeskStore";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

interface MacroPalette {
  id: string;
  label: string;
  subtitle: string;
  image: string;
  wood: WoodFinishId;
  metal: MetalFinishId;
  moduleOverride: WoodFinishId | MetalFinishId | "warm_white";
  pegboardOverride: WoodFinishId | MetalFinishId | "warm_white";
}

const MACRO_PALETTES: MacroPalette[] = [
  {
    id: "white_silver",
    label: "Pure White & Silver",
    subtitle: "Matte white folded steel · Anodized rail",
    image: "/images/macro-white-rail.jpg",
    wood: "birch",
    metal: "brushed_silver",
    moduleOverride: "warm_white",
    pegboardOverride: "warm_white",
  },
  {
    id: "walnut_silver",
    label: "Warm Walnut & Silver",
    subtitle: "American walnut · Anodized rail",
    image: "/images/macro-walnut-rail.jpg",
    wood: "walnut",
    metal: "brushed_silver",
    moduleOverride: "walnut",
    pegboardOverride: "matte_black",
  },
  {
    id: "cream_pegboard",
    label: "Matte Cream Pegboard",
    subtitle: "Cream steel pegboard · Warm birch",
    image: "/images/macro-cream-pegboard.jpg",
    wood: "birch",
    metal: "brushed_silver",
    moduleOverride: "birch",
    pegboardOverride: "warm_white",
  },
];

const RAIL_METALS: Array<{ id: MetalFinishId; label: string; hex: string }> = [
  { id: "brushed_silver", label: "Silver", hex: "#C9CDD1" },
  { id: "matte_black", label: "Matte Black", hex: "#232522" },
];

export function FinishPopover() {
  const [open, setOpen] = useState(false);
  const [anchorPos, setAnchorPos] = useState<{ bottom: number; right: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallModules = useDeskStore((s) => s.wallModules);
  const applyPalettePreset = useDeskStore((s) => s.applyPalettePreset);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);

  const updateAnchor = () => {
    const btn = triggerRef.current;
    if (!btn || typeof window === "undefined") return;
    const rect = btn.getBoundingClientRect();
    setAnchorPos({
      bottom: Math.max(12, window.innerHeight - rect.top + 14),
      right: Math.max(12, window.innerWidth - rect.right),
    });
  };

  useEffect(() => {
    if (!open) return;
    updateAnchor();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => updateAnchor();
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const activeShelfFinish =
    wallModules.find((m) => m.type === "shelf" || m.type === "slanted_shelf")
      ?.finishId ?? deskTopVariantId;
  const activePegFinish =
    wallModules.find((m) => m.type === "pegboard")?.finishId ?? "warm_white";

  const currentOrbHex =
    activeShelfFinish === "warm_white"
      ? "#F3EFE6"
      : activeShelfFinish === "walnut"
        ? "#7A4F32"
        : activeShelfFinish === "birch"
          ? "#D4C1A5"
          : activeShelfFinish === "oak"
            ? "#C7A47C"
            : activeShelfFinish === "brushed_silver"
              ? "#C9CDD1"
              : "#232522";

  const activePaletteId =
    activeShelfFinish === "warm_white"
      ? "white_silver"
      : activeShelfFinish === "walnut"
        ? "walnut_silver"
        : activePegFinish === "warm_white"
          ? "cream_pegboard"
          : "";

  const popoverNode =
    open && anchorPos && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Material finish presets"
            data-finish-popover="true"
            style={{
              bottom: `${anchorPos.bottom}px`,
              right: `${anchorPos.right}px`,
            }}
            className="fixed z-50 w-[min(324px,calc(100vw-24px))] rounded-[22px] border border-[#181A18]/[0.09] bg-[#FAF8F4]/96 backdrop-blur-xl p-3.5 shadow-[0_18px_50px_rgba(24,26,24,0.16)] animate-apple-pop"
          >
            <div className="flex items-center justify-between px-1 pb-2.5">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#6E6A63]">
                Material Finishes
              </span>
              <span className="text-[10.5px] text-[#4A5D4B] font-medium">
                Macro swatches
              </span>
            </div>

            <div className="space-y-2">
              {MACRO_PALETTES.map((pal) => {
                const isSelected = activePaletteId === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    data-finish-preset={pal.id}
                    onClick={() => {
                      applyPalettePreset(
                        pal.wood,
                        pal.metal,
                        pal.label,
                        pal.moduleOverride,
                        pal.pegboardOverride
                      );
                      setOpen(false);
                    }}
                    className={`cursor-pointer w-full flex items-center gap-3 rounded-2xl border p-2 text-left transition-all duration-150 ${
                      isSelected
                        ? "border-[#2F3E30] bg-[#EBF0EA]"
                        : "border-[#181A18]/[0.08] bg-[#F5F2EB]/65 hover:bg-[#EBF0EA]/65 hover:border-[#4A5D4B]/40"
                    }`}
                  >
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-black/10 bg-[#EBE6DC]">
                      <Image
                        src={pal.image}
                        alt={pal.label}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-medium text-[#181A18] truncate">
                        {pal.label}
                      </div>
                      <div className="text-[10.5px] text-[#6E6A63] leading-snug mt-0.5">
                        {pal.subtitle}
                      </div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-[#2F3E30] text-[#FAF8F4]"
                          : "border border-[#181A18]/15"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-3 border-t border-[#181A18]/[0.08] flex items-center justify-between px-1">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6E6A63]">
                Rail Tone
              </span>
              <div className="flex items-center gap-1.5">
                {RAIL_METALS.map((m) => {
                  const active = deskFrameVariantId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeskFrameVariant(m.id)}
                      className={`cursor-pointer h-7 pl-1.5 pr-2.5 rounded-full border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? "border-[#2F3E30] bg-[#2F3E30] text-[#FAF8F4]"
                          : "border-[#181A18]/[0.08] bg-[#F5F2EB] text-[#181A18] hover:border-[#4A5D4B]/40"
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: m.hex }}
                        aria-hidden="true"
                      />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        data-finish-trigger="true"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (!open) updateAnchor();
          setOpen((v) => !v);
        }}
        className={`cursor-pointer h-9 md:h-8 pl-2 pr-3 rounded-full border text-[11.5px] md:text-[12px] font-medium inline-flex items-center gap-2 whitespace-nowrap transition-all duration-200 apple-ease active:scale-[0.97] ${
          open
            ? "border-[#2F3E30]/35 bg-[#EBF0EA] text-[#2F3E30]"
            : "border-[#181A18]/[0.08] bg-[#FAF8F4]/90 hover:bg-[#EBF0EA]/70 text-[#181A18]"
        }`}
      >
        <span
          className="w-4 h-4 rounded-full border border-black/15 shadow-xs shrink-0"
          style={{ backgroundColor: currentOrbHex }}
          aria-hidden="true"
        />
        <span>Finish</span>
      </button>

      {popoverNode}
    </div>
  );
}
