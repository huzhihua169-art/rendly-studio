"use client";

import React, { useRef } from "react";
import { DOCK_TABS, catalogData, getVariant } from "@/lib/catalog";
import { useDeskStore } from "@/store/useDeskStore";
import { ProductIllustration } from "@/components/ProductIllustration";

interface VisualDockProps {
  onStartDockDrag: (skuId: string, clientX: number, clientY: number) => void;
  onQuickClickItem: (skuId: string) => void;
}

export function VisualDock({
  onStartDockDrag,
  onQuickClickItem,
}: VisualDockProps) {
  const activeDockTab = useDeskStore((s) => s.activeDockTab);
  const deskLength = useDeskStore((s) => s.deskLength);
  const setActiveDockTab = useDeskStore((s) => s.setActiveDockTab);

  const pointerStartRef = useRef<{
    skuId: string;
    x: number;
    y: number;
    dragStarted: boolean;
  } | null>(null);

  const tabItems = catalogData.items.filter((item) => {
    if (item.dockTab !== activeDockTab) return false;
    if (item.category === "desk_top") {
      // 仅展示与当前切换相反或当前两档（两档都展示便于快速切换）
      return true;
    }
    return true;
  });

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    skuId: string
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    pointerStartRef.current = {
      skuId,
      x: e.clientX,
      y: e.clientY,
      dragStarted: false,
    };

    const handleWindowMove = (ev: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start) return;
      const dist = Math.hypot(ev.clientX - start.x, ev.clientY - start.y);
      if (!start.dragStarted && dist > 6) {
        start.dragStarted = true;
        cleanup();
        onStartDockDrag(start.skuId, ev.clientX, ev.clientY);
      }
    };

    const handleWindowUp = () => {
      const start = pointerStartRef.current;
      cleanup();
      if (start && !start.dragStarted) {
        onQuickClickItem(start.skuId);
      }
      pointerStartRef.current = null;
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", handleWindowMove);
      window.removeEventListener("pointerup", handleWindowUp);
      window.removeEventListener("pointercancel", handleWindowUp);
    };

    window.addEventListener("pointermove", handleWindowMove);
    window.addEventListener("pointerup", handleWindowUp);
    window.addEventListener("pointercancel", handleWindowUp);
  };

  return (
    <div
      aria-label="底部道具栏"
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,760px)] rounded-2xl border border-[#DFD7C8] bg-[#FBF8F2]/92 backdrop-blur-md shadow-[0_18px_40px_-18px_rgba(36,33,30,0.28)] px-3.5 pt-2 pb-3 select-none"
    >
      {/* 4 极简分类 Tab */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E5DEC9]">
        <div
          role="tablist"
          aria-label="模块分类"
          className="flex items-center gap-1 overflow-x-auto"
        >
          {DOCK_TABS.map((tab) => {
            const active = activeDockTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveDockTab(tab.id)}
                className={`cursor-pointer px-3 py-1 rounded-full text-[11.5px] whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#24211E] text-[#FBF8F2] font-medium"
                    : "text-[#7A746C] hover:text-[#24211E] hover:bg-[#EFE7D8]/70"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline text-[10.5px] text-[#7A746C] shrink-0">
          拖拽至画布或单击快速落位
        </span>
      </div>

      {/* 道具卡片行 */}
      <div className="flex items-stretch gap-2 overflow-x-auto editorial-scroll pb-0.5">
        {tabItems.map((item) => {
          const defaultVar = getVariant(item, item.defaultVariantId);
          const isCurrentDeskTop =
            item.category === "desk_top" &&
            ((deskLength === 210 && item.sku_id === "RND-TOP-210") ||
              (deskLength === 220 && item.sku_id === "RND-TOP-220"));

          return (
            <button
              key={item.sku_id}
              type="button"
              onPointerDown={(e) => handleCardPointerDown(e, item.sku_id)}
              className={`cursor-grab active:cursor-grabbing group shrink-0 w-[116px] sm:w-[126px] rounded-xl border p-2 flex flex-col items-center text-center transition-all hover:-translate-y-0.5 ${
                isCurrentDeskTop
                  ? "bg-[#EFE7D8] border-[#6E4B35]"
                  : "bg-[#F6F1E7]/80 border-[#E2DACB] hover:border-[#C7A47C] hover:bg-[#FBF8F2]"
              }`}
            >
              <div className="w-full h-11 flex items-center justify-center pointer-events-none">
                <div className="w-16 h-10 flex items-center justify-center">
                  <ProductIllustration item={item} variant={defaultVar} />
                </div>
              </div>
              <div className="mt-1.5 text-[11.5px] font-medium text-[#24211E] leading-tight truncate w-full">
                {item.shortName}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[#7A746C] tabular-nums">
                {item.isOwnedPlaceholder
                  ? "已有设备"
                  : `$${item.priceUsd}`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
