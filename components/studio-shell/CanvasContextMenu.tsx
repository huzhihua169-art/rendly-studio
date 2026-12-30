"use client";

import React, { useEffect, useRef } from "react";
import { Copy, Trash2 } from "lucide-react";
import { catalogItemsBySku } from "@/lib/catalog";
import { formatLength, REFERENCE_DESK_WIDTHS } from "@/lib/units";
import { useContextMenuStore } from "@/store/useContextMenuStore";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import type { DeskSpanCm } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const FINISH_SWATCHES: Array<{
  id: WoodFinishId | MetalFinishId | "warm_white";
  label: string;
  hex: string;
}> = [
  { id: "walnut", label: "Walnut", hex: "#805536" },
  { id: "birch", label: "Birch", hex: "#D4C1A5" },
  { id: "oak", label: "Oak", hex: "#C7A47C" },
  { id: "matte_black", label: "Matte Black", hex: "#282A27" },
  { id: "brushed_silver", label: "Brushed Silver", hex: "#C9CDD1" },
  { id: "warm_white", label: "Warm Ivory", hex: "#F2ECE1" },
];

export function CanvasContextMenu() {
  const isOpen = useContextMenuStore((s) => s.isOpen);
  const x = useContextMenuStore((s) => s.x);
  const y = useContextMenuStore((s) => s.y);
  const target = useContextMenuStore((s) => s.target);
  const closeMenu = useContextMenuStore((s) => s.closeMenu);

  const unit = useLocaleStore((s) => s.unit);
  const locale = useLocaleStore((s) => s.locale);

  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const obstacles = useDeskStore((s) => s.obstacles);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);

  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const setWallModuleWidth = useDeskStore((s) => s.setWallModuleWidth);
  const duplicateWallModule = useDeskStore((s) => s.duplicateWallModule);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);

  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);

  const removeObstacle = useDeskStore((s) => s.removeObstacle);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeMenu();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [isOpen, closeMenu]);

  if (!isOpen || !target) return null;

  const menuW = 244;
  const menuH = 196;
  const clampedX =
    typeof window !== "undefined"
      ? Math.max(12, Math.min(x, window.innerWidth - menuW - 12))
      : x;
  const clampedY =
    typeof window !== "undefined"
      ? Math.max(12, Math.min(y, window.innerHeight - menuH - 12))
      : y;

  let title = "";
  let swatches: Array<{ id: string; label: string; hex: string; active: boolean; onSelect: () => void }> = [];
  let widths: Array<{ label: string; active: boolean; onSelect: () => void }> = [];
  let onDuplicate: (() => void) | null = null;
  let onDelete: (() => void) | null = null;

  if (target.type === "wall_module") {
    const mod = wallModules.find((m) => m.id === target.moduleId);
    if (!mod) return null;
    const bayW = wallBays[mod.bayIndex]?.widthCm ?? 80;
    const activeFinish =
      mod.finishId ??
      (mod.type === "pegboard" ? deskFrameVariantId : deskTopVariantId);
    title =
      mod.type === "shelf"
        ? locale === "zh" ? "墙面层板" : "Wall Shelf"
        : mod.type === "pegboard"
          ? locale === "zh" ? "洞洞板" : "Pegboard"
          : mod.type === "drawer_cabinet"
            ? locale === "zh" ? "抽屉柜" : "Drawers"
            : locale === "zh" ? "玻璃吊柜" : "Glass Cabinet";

    swatches = FINISH_SWATCHES.filter((sw) =>
      mod.type === "pegboard"
        ? sw.id === "matte_black" || sw.id === "brushed_silver" || sw.id === "warm_white"
        : sw.id === "walnut" || sw.id === "birch" || sw.id === "oak" || sw.id === "matte_black"
    ).map((sw) => ({
      ...sw,
      active: activeFinish === sw.id,
      onSelect: () => {
        updateWallModuleFinish(mod.id, sw.id);
        closeMenu();
      },
    }));

    if (mod.type === "shelf") {
      widths = ([60, 80] as const).map((w) => ({
        label: formatLength(w, unit, { compact: true }),
        active: bayW === w,
        onSelect: () => {
          setWallModuleWidth(mod.id, w);
          closeMenu();
        },
      }));
    }

    onDuplicate = () => {
      duplicateWallModule(mod.id);
      closeMenu();
    };
    onDelete = () => {
      removeWallModule(mod.id);
      closeMenu();
    };
  } else if (target.type === "instance") {
    const item = placedItems.find((p) => p.instanceId === target.instanceId);
    const cat = item ? catalogItemsBySku[item.skuId] : null;
    if (!item || !cat) return null;
    title = cat.shortName;
    swatches = cat.variants.slice(0, 5).map((v) => ({
      id: v.id,
      label: v.enLabel ?? v.label,
      hex: v.colorHex,
      active: item.variantId === v.id,
      onSelect: () => {
        updatePlacedItemVariant(item.instanceId, v.id);
        closeMenu();
      },
    }));
    onDuplicate = () => {
      duplicatePlacedItem(item.instanceId);
      closeMenu();
    };
    onDelete = () => {
      removePlacedItem(item.instanceId);
      closeMenu();
    };
  } else if (target.type === "obstacle") {
    const obs = obstacles.find((o) => o.id === target.obstacleId);
    if (!obs) return null;
    title = `${obs.label} · ${formatLength(obs.widthCm, unit, { compact: true })}`;
    onDelete = () => {
      removeObstacle(obs.id);
      closeMenu();
    };
  } else {
    const isFrame = target.type === "desk_frame";
    title = `${locale === "zh" ? "参考桌面 ($0)" : "Ref Desk ($0)"} · ${formatLength(deskLength, unit, { compact: true })}`;
    swatches = (
      isFrame
        ? FINISH_SWATCHES.filter((s) => s.id === "matte_black" || s.id === "brushed_silver")
        : FINISH_SWATCHES.filter((s) => s.id === "walnut" || s.id === "birch" || s.id === "oak")
    ).map((sw) => ({
      ...sw,
      active: (isFrame ? deskFrameVariantId : deskTopVariantId) === sw.id,
      onSelect: () => {
        if (isFrame) setDeskFrameVariant(sw.id as MetalFinishId);
        else setDeskTopVariant(sw.id as WoodFinishId);
        closeMenu();
      },
    }));
    widths = REFERENCE_DESK_WIDTHS.map((opt) => ({
      label: unit === "in" ? opt.labelIn : `${opt.cm}cm`,
      active: deskLength === opt.cm,
      onSelect: () => {
        setDeskLength(opt.cm as DeskSpanCm);
        closeMenu();
      },
    }));
    onDelete = () => {
      setHasDesk(false);
      closeMenu();
    };
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      data-canvas-context-menu="true"
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: clampedX, top: clampedY, width: menuW }}
      className="fixed z-50 apple-glass animate-apple-pop rounded-2xl p-3 shadow-[0_18px_46px_rgba(30,36,31,0.2)] space-y-2.5"
    >
      <div className="px-1 text-[11.5px] font-semibold text-[#282A27] truncate">
        {title}
      </div>

      {swatches.length > 0 && (
        <div className="flex items-center gap-2 px-1 flex-wrap" role="group" aria-label="Finish swatches">
          {swatches.map((sw) => (
            <button
              key={sw.id}
              type="button"
              role="menuitem"
              title={sw.label}
              aria-label={`Set finish ${sw.label}`}
              data-context-swatch={sw.id}
              onClick={sw.onSelect}
              className={`cursor-pointer w-7 h-7 rounded-full border border-black/15 transition-transform duration-150 hover:scale-110 active:scale-95 ${
                sw.active
                  ? "ring-2 ring-offset-2 ring-offset-[#F6F3EC] ring-[#34483A] scale-105"
                  : ""
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>
      )}

      {widths.length > 0 && (
        <div className="flex items-center gap-1 px-1 flex-wrap tabular-nums">
          {widths.map((w) => (
            <button
              key={w.label}
              type="button"
              role="menuitem"
              onClick={w.onSelect}
              className={`cursor-pointer h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                w.active
                  ? "bg-[#34483A] text-[#F6F3EC]"
                  : "bg-[#EAE6DD]/85 text-[#282A27] hover:bg-[#E4DED2]"
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-[#D8D2C7]/75 flex items-center gap-1.5">
        {onDuplicate && (
          <button
            type="button"
            role="menuitem"
            data-context-action="duplicate"
            onClick={onDuplicate}
            className="cursor-pointer flex-1 h-8 px-2.5 rounded-xl bg-[#EAE6DD]/80 hover:bg-[#E4DED2] text-[#282A27] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
        )}
        <button
          type="button"
          role="menuitem"
          data-context-action="delete"
          onClick={onDelete}
          className="cursor-pointer flex-1 h-8 px-2.5 rounded-xl bg-[#FBF1EE] hover:bg-[#F7E2DC] text-[#A43B2C] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
