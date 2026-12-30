"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Copy, RotateCw, Trash2, X } from "lucide-react";
import { catalogItemsBySku } from "@/lib/catalog";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { formatLength, REFERENCE_DESK_WIDTHS } from "@/lib/units";
import type { DeskSpanCm } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const MODULE_FINISH_SWATCHES: Array<{
  id: WoodFinishId | MetalFinishId | "warm_white";
  label: string;
  hex: string;
  thumb?: string;
}> = [
  { id: "warm_white", label: "Pure Matte White", hex: "#F3EFE6", thumb: "/images/macro-white-rail.jpg" },
  { id: "walnut", label: "American Walnut", hex: "#805536", thumb: "/images/macro-walnut-rail.jpg" },
  { id: "birch", label: "Birch Marine Ply", hex: "#D4C1A5", thumb: "/images/macro-cream-pegboard.jpg" },
  { id: "oak", label: "Nordic Light Oak", hex: "#C7A47C" },
  { id: "matte_black", label: "Charcoal Black", hex: "#232522" },
  { id: "brushed_silver", label: "Brushed Silver", hex: "#C9CDD1" },
];

export function FloatingModuleInspector() {
  const unit = useLocaleStore((s) => s.unit);
  const locale = useLocaleStore((s) => s.locale);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);

  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const obstacles = useDeskStore((s) => s.obstacles);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);

  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const setWallModuleWidth = useDeskStore((s) => s.setWallModuleWidth);
  const setWallModuleDepth = useDeskStore((s) => s.setWallModuleDepth);
  const duplicateWallModule = useDeskStore((s) => s.duplicateWallModule);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);

  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const rotatePlacedItem = useDeskStore((s) => s.rotatePlacedItem);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);

  const updateObstacle = useDeskStore((s) => s.updateObstacle);
  const removeObstacle = useDeskStore((s) => s.removeObstacle);

  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);

  if (!selectedTarget || bomDrawerOpen || posterModalOpen || onboardingOpen) {
    return null;
  }

  const pillCls =
    "pointer-events-auto apple-glass animate-apple-pop rounded-full h-12 px-4 flex flex-nowrap items-center gap-3 text-[12px] whitespace-nowrap max-w-[calc(100vw-24px)] overflow-x-auto no-scrollbar";

  const orbBaseCls =
    "cursor-pointer w-7 h-7 rounded-full border border-black/15 shrink-0 transition-transform duration-150 apple-ease hover:scale-110 active:scale-95 bg-cover bg-center";

  const actionBtnCls =
    "cursor-pointer h-7 px-3 rounded-full bg-[#F5F2EB] hover:bg-[#EBF0EA] border border-[#181A18]/[0.08] text-[#181A18] text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors";

  const dangerBtnCls =
    "cursor-pointer h-7 px-3 rounded-full bg-[#F5F2EB] hover:bg-[#F9E6E2] border border-[#181A18]/[0.08] text-[#A43B2C] text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors";

  const closeBtnCls =
    "cursor-pointer w-7 h-7 rounded-full hover:bg-[#EBF0EA] text-[#6E6A63] hover:text-[#181A18] inline-flex items-center justify-center shrink-0 transition-colors";

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  if (selectedTarget.type === "wall_module") {
    const mod = wallModules.find((m) => m.id === selectedTarget.moduleId);
    if (!mod) return null;
    const bayW = wallBays[mod.bayIndex]?.widthCm ?? 80;
    const activeFinish =
      mod.finishId ??
      (mod.type === "pegboard"
        ? "warm_white"
        : mod.type === "rail_bar"
          ? deskFrameVariantId
          : deskTopVariantId);
    const title =
      mod.type === "shelf"
        ? "U-Shelf"
        : mod.type === "slanted_shelf"
          ? "Display Shelf"
          : mod.type === "rail_bar"
            ? "Rail Bar"
            : mod.type === "drawer_cabinet"
              ? "Drawers"
              : mod.type === "glass_cabinet"
                ? "Glass Cabinet"
                : "Pegboard";

    const canResizeWidth =
      mod.type === "shelf" ||
      mod.type === "slanted_shelf" ||
      mod.type === "pegboard" ||
      mod.type === "rail_bar";

    const swatches = MODULE_FINISH_SWATCHES.filter((sw) =>
      mod.type === "pegboard" || mod.type === "rail_bar"
        ? sw.id === "warm_white" ||
          sw.id === "brushed_silver" ||
          sw.id === "matte_black"
        : sw.id === "warm_white" ||
          sw.id === "walnut" ||
          sw.id === "birch" ||
          sw.id === "matte_black"
    );

    return (
      <div
        data-floating-inspector="wall_module"
        onPointerDown={stopBubble}
        onClick={stopBubble}
        className={pillCls}
      >
        <span className="font-medium tracking-[-0.01em] text-[#181A18] shrink-0">
          {title}
        </span>

        {canResizeWidth && (
          <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Module width">
            {([60, 80] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWallModuleWidth(mod.id, w)}
                className={`cursor-pointer h-6 px-2.5 rounded-full text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors ${
                  bayW === w
                    ? "bg-[#2F3E30] text-[#FAF8F4]"
                    : "bg-[#F5F2EB] text-[#6E6A63] hover:text-[#181A18]"
                }`}
              >
                {unit === "in" ? (w === 60 ? '24"' : '31"') : `${w}cm`}
              </button>
            ))}
          </div>
        )}

        {mod.type === "shelf" && (
          <div className="flex items-center gap-1 shrink-0" role="group" aria-label="U-Shelf depth">
            {([20, 30] as const).map((d) => {
              const active = (mod.depthCm ?? 30) === d;
              return (
                <button
                  key={d}
                  type="button"
                  data-shelf-depth={d}
                  onClick={() => setWallModuleDepth(mod.id, d)}
                  className={`cursor-pointer h-6 px-2 rounded-full text-[10.5px] font-medium tabular-nums whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#EBF0EA] text-[#2F3E30] border border-[#2F3E30]/35"
                      : "bg-[#F5F2EB] text-[#6E6A63] hover:text-[#181A18]"
                  }`}
                >
                  {unit === "in" ? (d === 20 ? '8" D' : '12" D') : `${d}cm`}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Finish swatches">
          {swatches.map((sw) => (
            <button
              key={sw.id}
              type="button"
              data-finish-override={sw.id}
              title={sw.label}
              aria-label={`Set finish ${sw.label}`}
              onClick={() => updateWallModuleFinish(mod.id, sw.id)}
              className={`${orbBaseCls} ${
                activeFinish === sw.id
                  ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
                  : "opacity-90 hover:opacity-100"
              }`}
              style={{
                backgroundColor: sw.hex,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => duplicateWallModule(mod.id)}
          aria-label="Duplicate module"
          className={actionBtnCls}
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>Duplicate</span>
        </button>

        <button
          type="button"
          onClick={() => removeWallModule(mod.id)}
          aria-label="Delete module"
          className={dangerBtnCls}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>Delete</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTarget(null)}
          aria-label="Done editing"
          title="Close (Esc)"
          className={closeBtnCls}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (selectedTarget.type === "obstacle") {
    const obs = obstacles.find((o) => o.id === selectedTarget.obstacleId);
    if (!obs) return null;
    return (
      <div
        data-floating-inspector="obstacle"
        onPointerDown={stopBubble}
        onClick={stopBubble}
        className={pillCls}
      >
        <span className="font-medium text-[#181A18] shrink-0">{obs.label}</span>
        <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
          <button
            type="button"
            onClick={() => updateObstacle(obs.id, { xCm: obs.xCm - 10 })}
            aria-label="Shift left 10cm"
            className="cursor-pointer w-7 h-7 rounded-full bg-[#F5F2EB] hover:bg-[#EBF0EA] inline-flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11.5px] text-[#6E6A63] w-14 text-center">
            {formatLength(obs.widthCm, unit, { compact: true })}
          </span>
          <button
            type="button"
            onClick={() => updateObstacle(obs.id, { xCm: obs.xCm + 10 })}
            aria-label="Shift right 10cm"
            className="cursor-pointer w-7 h-7 rounded-full bg-[#F5F2EB] hover:bg-[#EBF0EA] inline-flex items-center justify-center shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => removeObstacle(obs.id)}
          aria-label="Delete opening"
          className={dangerBtnCls}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>Delete</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTarget(null)}
          aria-label="Done editing"
          className={closeBtnCls}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (selectedTarget.type === "instance") {
    const item = placedItems.find(
      (p) => p.instanceId === selectedTarget.instanceId
    );
    const cat = item ? catalogItemsBySku[item.skuId] : null;
    if (!item || !cat) return null;
    const isFreeProp =
      item.mountZone !== "pegboard" && item.skuId !== "RND-RSR-120";

    return (
      <div
        data-floating-inspector="instance"
        onPointerDown={stopBubble}
        onClick={stopBubble}
        className={pillCls}
      >
        <span className="font-medium text-[#181A18] shrink-0">{cat.shortName}</span>

        {cat.variants.length > 1 && (
          <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Item finish">
            {cat.variants.slice(0, 4).map((v) => (
              <button
                key={v.id}
                type="button"
                data-finish-override={v.id}
                title={v.enLabel}
                aria-label={`Set item finish ${v.enLabel}`}
                onClick={() => updatePlacedItemVariant(item.instanceId, v.id)}
                className={`${orbBaseCls} ${
                  item.variantId === v.id
                    ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
                    : "opacity-90 hover:opacity-100"
                }`}
                style={{ backgroundColor: v.colorHex }}
              />
            ))}
          </div>
        )}

        {isFreeProp && (
          <button
            type="button"
            onClick={() => rotatePlacedItem(item.instanceId, 45)}
            aria-label="Rotate 45 degrees"
            className={actionBtnCls}
          >
            <RotateCw className="w-3.5 h-3.5 shrink-0" />
            <span>45°</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => duplicatePlacedItem(item.instanceId)}
          aria-label="Duplicate item"
          className={actionBtnCls}
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>Duplicate</span>
        </button>

        <button
          type="button"
          onClick={() => removePlacedItem(item.instanceId)}
          aria-label="Delete item"
          className={dangerBtnCls}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>Delete</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTarget(null)}
          aria-label="Done editing"
          className={closeBtnCls}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-floating-inspector="desk"
      onPointerDown={stopBubble}
      onClick={stopBubble}
      className={pillCls}
    >
      <span className="font-medium text-[#181A18] shrink-0">
        {hasDesk
          ? `${locale === "zh" ? "参考桌面" : "Ref Desk"} · ${formatLength(deskLength, unit, { compact: true })} ($0)`
          : locale === "zh"
            ? "参考桌面"
            : "Ref Desk"}
      </span>

      <div className="hidden md:flex items-center gap-1 shrink-0 tabular-nums" role="group" aria-label="Reference desk width">
        {REFERENCE_DESK_WIDTHS.map((opt) => (
          <button
            key={opt.cm}
            type="button"
            onClick={() => setDeskLength(opt.cm as DeskSpanCm)}
            className={`cursor-pointer h-6 px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
              deskLength === opt.cm
                ? "bg-[#2F3E30] text-[#FAF8F4]"
                : "bg-[#F5F2EB] text-[#6E6A63] hover:text-[#181A18]"
            }`}
          >
            {unit === "in" ? opt.labelIn : `${opt.cm}cm`}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Desk finish">
        {selectedTarget.type === "desk_frame"
          ? MODULE_FINISH_SWATCHES.slice(4, 6).map((sw) => (
              <button
                key={sw.id}
                type="button"
                data-finish-override={sw.id}
                title={sw.label}
                aria-label={`Frame finish ${sw.label}`}
                onClick={() => setDeskFrameVariant(sw.id as MetalFinishId)}
                className={`${orbBaseCls} ${
                  deskFrameVariantId === sw.id
                    ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
                    : "opacity-90 hover:opacity-100"
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))
          : MODULE_FINISH_SWATCHES.slice(1, 4).map((sw) => (
              <button
                key={sw.id}
                type="button"
                data-finish-override={sw.id}
                title={sw.label}
                aria-label={`Desk finish ${sw.label}`}
                onClick={() => setDeskTopVariant(sw.id as WoodFinishId)}
                className={`${orbBaseCls} ${
                  deskTopVariantId === sw.id
                    ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
                    : "opacity-90 hover:opacity-100"
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
      </div>

      <button
        type="button"
        onClick={() => setHasDesk(false)}
        aria-label="Delete desk"
        className={dangerBtnCls}
      >
        <Trash2 className="w-3.5 h-3.5 shrink-0" />
        <span>Delete</span>
      </button>

      <button
        type="button"
        onClick={() => setSelectedTarget(null)}
        aria-label="Done editing"
        className={closeBtnCls}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
