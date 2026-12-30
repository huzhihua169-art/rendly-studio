"use client";

import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCw,
  X,
} from "lucide-react";
import { catalogItemsBySku } from "@/lib/catalog";
import { computeBayBoundsCm, snap5Cm } from "@/lib/sandbox";
import { findAvailableModuleYInBay } from "@/lib/building/snapEngine3D";
import { computePlacementSpots } from "@/lib/building/placementSpots";
import { useMobileLayout } from "@/lib/useMobileLayout";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { formatLength, REFERENCE_DESK_WIDTHS } from "@/lib/units";
import type { WallModule } from "@/lib/supply-chain";
import type { DeskSpanCm } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const FINISH_ORBS: Array<{
  id: WoodFinishId | MetalFinishId | "warm_white";
  label: string;
  hex: string;
}> = [
  { id: "walnut", label: "American Walnut", hex: "#805536" },
  { id: "birch", label: "Birch Marine Ply", hex: "#D4C1A5" },
  { id: "oak", label: "Nordic Light Oak", hex: "#C7A47C" },
  { id: "matte_black", label: "Charcoal Black", hex: "#26282B" },
  { id: "brushed_silver", label: "Brushed Silver", hex: "#C9CDD1" },
  { id: "warm_white", label: "Warm Chalk", hex: "#F3EFE6" },
];

export function MobileBottomSheet() {
  const { isMobile } = useMobileLayout();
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
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);

  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const setWallModuleWidth = useDeskStore((s) => s.setWallModuleWidth);
  const moveWallModuleY = useDeskStore((s) => s.moveWallModuleY);
  const setWallModulePos = useDeskStore((s) => s.setWallModulePos);
  const duplicateWallModule = useDeskStore((s) => s.duplicateWallModule);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);

  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const setPlacedItemMount = useDeskStore((s) => s.setPlacedItemMount);
  const rotatePlacedItem = useDeskStore((s) => s.rotatePlacedItem);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);

  const updateObstacle = useDeskStore((s) => s.updateObstacle);
  const removeObstacle = useDeskStore((s) => s.removeObstacle);

  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setDeskOffsetXCm = useDeskStore((s) => s.setDeskOffsetXCm);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);

  if (
    !isMobile ||
    !selectedTarget ||
    bomDrawerOpen ||
    posterModalOpen ||
    onboardingOpen
  ) {
    return null;
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const renderOrb = (
    id: string,
    hex: string,
    label: string,
    active: boolean,
    onClick: () => void
  ) => (
    <button
      key={id}
      type="button"
      title={label}
      aria-label={label}
      data-finish-override={id}
      onClick={onClick}
      className={`cursor-pointer w-10 h-10 rounded-full border border-black/15 shrink-0 transition-transform duration-150 apple-ease active:scale-95 ${
        active
          ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
          : "opacity-90"
      }`}
      style={{ backgroundColor: hex }}
    />
  );

  const moveBtnCls =
    "cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed w-10 h-10 rounded-full bg-[#F5F2EB] border border-[#D8D2C7]/80 hover:bg-[#E4DED2] active:scale-95 inline-flex items-center justify-center text-[#282A27] shrink-0 transition-all";

  const dupBtnCls =
    "cursor-pointer h-10 px-2.5 rounded-full bg-[#F5F2EB] border border-[#D8D2C7]/80 active:scale-95 text-[#282A27] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all";

  const delBtnCls =
    "cursor-pointer h-10 px-2.5 rounded-full bg-[#FBF1EE] border border-[#E5C5BC]/70 active:scale-95 text-[#A43B2C] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all";

  const moveModuleToColumn = (mod: WallModule, nextIdx: number) => {
    if (nextIdx === mod.bayIndex || nextIdx < 0 || nextIdx >= wallBays.length) return;
    const s = useDeskStore.getState();
    const freeY =
      findAvailableModuleYInBay({
        type: mod.type,
        bayIndex: nextIdx,
        wallBays: s.wallBays,
        wallModules: s.wallModules,
        obstacles: s.obstacles,
        placedItems: s.placedItems,
        hasDesk: s.hasDesk,
        deskLength: s.deskLength,
        ceilingHeightCm: s.ceilingHeightCm,
        mountMode: s.mountMode,
        pillarHeightCm: s.pillarHeightCm,
        preferredY: mod.yCm,
        ignoreModuleId: mod.id,
      }) ?? mod.yCm;
    setWallModulePos(mod.id, nextIdx, freeY, { discrete: true });
  };

  let body: React.ReactNode = null;
  let sheetKind = "item";

  if (selectedTarget.type === "wall_module") {
    const mod = wallModules.find((m) => m.id === selectedTarget.moduleId);
    if (!mod) return null;
    sheetKind = "wall_module";
    const bayW = wallBays[mod.bayIndex]?.widthCm ?? 80;
    const activeFinish =
      mod.finishId ??
      (mod.type === "pegboard" ? deskFrameVariantId : deskTopVariantId);
    const swatches = FINISH_ORBS.filter((sw) =>
      mod.type === "pegboard" || mod.type === "rail_bar"
        ? sw.id === "warm_white" || sw.id === "brushed_silver" || sw.id === "matte_black"
        : sw.id === "warm_white" || sw.id === "walnut" || sw.id === "birch" || sw.id === "matte_black"
    );

    body = (
      <>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5" role="group" aria-label="Module finish">
            {swatches.map((sw) =>
              renderOrb(sw.id, sw.hex, sw.label, activeFinish === sw.id, () =>
                updateWallModuleFinish(mod.id, sw.id)
              )
            )}
          </div>
          {mod.type === "shelf" && (
            <div className="flex items-center gap-1" role="group" aria-label="Shelf width and depth">
              {([60, 80] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWallModuleWidth(mod.id, w)}
                  className={`cursor-pointer h-10 px-2.5 rounded-full text-[11.5px] font-semibold tabular-nums border ${
                    bayW === w
                      ? "bg-[#2F3E30] text-[#FAF8F4] border-[#2F3E30]"
                      : "bg-[#F5F2EB] text-[#181A18] border-[#181A18]/[0.08]"
                  }`}
                >
                  {unit === "in" ? (w === 60 ? '24"' : '31"') : `${w}cm`}
                </button>
              ))}
              {([20, 30] as const).map((d) => (
                <button
                  key={`d-${d}`}
                  type="button"
                  onClick={() => useDeskStore.getState().setWallModuleDepth(mod.id, d)}
                  className={`cursor-pointer h-10 px-2.5 rounded-full text-[11.5px] font-semibold tabular-nums border ${
                    (mod.depthCm ?? 30) === d
                      ? "bg-[#EBF0EA] text-[#2F3E30] border-[#2F3E30]/35"
                      : "bg-[#F5F2EB] text-[#6E6A63] border-[#181A18]/[0.08]"
                  }`}
                >
                  {unit === "in" ? (d === 20 ? '8"D' : '12"D') : `${d}cm`}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-sheet-move="up"
                aria-label="Move up 5cm"
                title="Up 5cm"
                onClick={() => moveWallModuleY(mod.id, 5, { discrete: true })}
                className={moveBtnCls}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-sheet-move="down"
                aria-label="Move down 5cm"
                title="Down 5cm"
                onClick={() => moveWallModuleY(mod.id, -5, { discrete: true })}
                className={moveBtnCls}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-sheet-move="left"
                aria-label="Move to previous section"
                title="Previous section"
                disabled={mod.bayIndex === 0 || wallBays.length < 2}
                onClick={() => moveModuleToColumn(mod, mod.bayIndex - 1)}
                className={moveBtnCls}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-sheet-move="right"
                aria-label="Move to next section"
                title="Next section"
                disabled={mod.bayIndex >= wallBays.length - 1 || wallBays.length < 2}
                onClick={() => moveModuleToColumn(mod, mod.bayIndex + 1)}
                className={moveBtnCls}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-sheet-action="duplicate"
              onClick={() => duplicateWallModule(mod.id)}
              aria-label="Duplicate module"
              className={dupBtnCls}
            >
              Duplicate
            </button>
            <button
              type="button"
              data-sheet-action="delete"
              onClick={() => removeWallModule(mod.id)}
              aria-label="Delete module"
              className={delBtnCls}
            >
              Delete
            </button>
          </div>
        </div>
      </>
    );
  } else if (selectedTarget.type === "obstacle") {
    const obs = obstacles.find((o) => o.id === selectedTarget.obstacleId);
    if (!obs) return null;
    sheetKind = "obstacle";
    const clampX = (v: number) => {
      const maxHalf = Math.max(
        0,
        Math.floor((useDeskStore.getState().wallWidthCm / 2 - obs.widthCm / 2) / 5) * 5
      );
      return Math.max(-maxHalf, Math.min(maxHalf, snap5Cm(v)));
    };

    body = (
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Move obstacle left"
            onClick={() => updateObstacle(obs.id, { xCm: clampX(obs.xCm - 5) }, { discrete: true })}
            className={moveBtnCls}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move obstacle right"
            onClick={() => updateObstacle(obs.id, { xCm: clampX(obs.xCm + 5) }, { discrete: true })}
            className={moveBtnCls}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={obs.type === "door"}
            aria-label="Move obstacle up"
            onClick={() =>
              updateObstacle(
                obs.id,
                {
                  yCm: Math.max(0, Math.min(useDeskStore.getState().ceilingHeightCm - obs.heightCm, snap5Cm(obs.yCm + 5))),
                },
                { discrete: true }
              )
            }
            className={moveBtnCls}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={obs.type === "door"}
            aria-label="Move obstacle down"
            onClick={() =>
              updateObstacle(
                obs.id,
                {
                  yCm: Math.max(0, Math.min(useDeskStore.getState().ceilingHeightCm - obs.heightCm, snap5Cm(obs.yCm - 5))),
                },
                { discrete: true }
              )
            }
            className={moveBtnCls}
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => removeObstacle(obs.id)}
          aria-label="Delete opening"
          className={delBtnCls}
        >
          Delete
        </button>
      </div>
    );
  } else if (selectedTarget.type === "instance") {
    const item = placedItems.find((p) => p.instanceId === selectedTarget.instanceId);
    const cat = item ? catalogItemsBySku[item.skuId] : null;
    if (!item || !cat) return null;
    sheetKind = "instance";
    const zone = item.mountZone ?? "desktop";
    const isPeg = zone === "pegboard";
    const isFreeProp = !isPeg && item.skuId !== "RND-RSR-120";
    const halfItemW = (cat.dimensionsCm.w ?? 20) / 2;

    const horizontalBounds = (): { minX: number; maxX: number } => {
      if (zone === "shelf" || isPeg) {
        const host = item.wallModuleId
          ? wallModules.find((m) => m.id === item.wallModuleId)
          : undefined;
        const bay = host ? computeBayBoundsCm(wallBays).bays[host.bayIndex] : undefined;
        if (bay) {
          const margin = isPeg ? 8 : halfItemW + 1;
          return { minX: bay.leftCm + margin, maxX: bay.rightCm - margin };
        }
      }
      if (zone === "floor") {
        return {
          minX: -useDeskStore.getState().wallWidthCm / 2 + halfItemW + 2,
          maxX: useDeskStore.getState().wallWidthCm / 2 - halfItemW - 2,
        };
      }
      return {
        minX: -deskLength / 2 + halfItemW + 1,
        maxX: deskLength / 2 - halfItemW - 1,
      };
    };

    const nudgeX = (delta: number) => {
      const { minX, maxX } = horizontalBounds();
      const lo = Math.ceil(minX / 5) * 5;
      const hi = Math.floor(maxX / 5) * 5;
      const next = Math.max(lo, Math.min(hi, snap5Cm(item.xCm + delta)));
      setPlacedItemMount(item.instanceId, { xCm: next }, { discrete: true });
    };

    const findSurfaceStep = (direction: 1 | -1) => {
      const s = useDeskStore.getState();
      const allSpots = computePlacementSpots(item.skuId, {
        wallWidthCm: s.wallWidthCm,
        ceilingHeightCm: s.ceilingHeightCm,
        hasDesk: s.hasDesk,
        deskLength: s.deskLength,
        deskDepthCm: s.deskDepthCm,
        deskOffsetXCm: s.deskOffsetXCm,
        mountMode: s.mountMode,
        pillarHeightCm: s.pillarHeightCm,
        wallBays: s.wallBays,
        wallModules: s.wallModules,
        obstacles: s.obstacles,
        placedItems: s.placedItems,
      });
      const curY = item.yCm ?? (zone === "floor" ? 0 : zone === "shelf" ? 146 : 75);
      const curX = item.xCm;
      const ranked = allSpots
        .map((sp) => sp.session)
        .filter(
          (sess) =>
            sess.targetKind === "placed_item" &&
            sess.mountZone !== "pegboard" &&
            sess.snappedYCm !== null
        )
        .map((sess) => ({
          sess,
          score:
            direction > 0
              ? (sess.snappedYCm ?? 0) - curY
              : curY - (sess.snappedYCm ?? 0),
          dx: Math.abs(sess.snappedXCm - curX),
        }))
        .filter((c) => c.score > 3)
        .sort((a, b) => a.score - b.score || a.dx - b.dx);
      return ranked[0]?.sess ?? null;
    };

    const surfaceStepTarget =
      !isPeg
        ? { up: findSurfaceStep(1), down: findSurfaceStep(-1) }
        : { up: null, down: null };

    const nudgeY = (delta: number) => {
      if (isPeg) {
        const host = item.wallModuleId
          ? wallModules.find((m) => m.id === item.wallModuleId)
          : wallModules.find((m) => m.type === "pegboard");
        const baseY = host ? host.yCm : item.yCm ?? 145;
        const curY = item.yCm ?? baseY;
        const nextY = snap5Cm(
          Math.max(baseY - 15, Math.min(baseY + 15, curY + delta))
        );
        setPlacedItemMount(item.instanceId, { yCm: nextY }, { discrete: true });
        return;
      }
      const target = delta > 0 ? surfaceStepTarget.up : surfaceStepTarget.down;
      if (!target || target.snappedYCm === null) return;
      setPlacedItemMount(
        item.instanceId,
        {
          xCm: target.snappedXCm,
          zCm: target.snappedZCm,
          yCm: target.snappedYCm,
          mountZone: target.mountZone,
          wallModuleId: target.hostWallModuleId,
        },
        { discrete: true }
      );
    };

    body = (
      <>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap" role="group" aria-label="Item finish">
            {cat.variants.map((v) =>
              renderOrb(v.id, v.colorHex, v.enLabel ?? v.id, item.variantId === v.id, () =>
                updatePlacedItemVariant(item.instanceId, v.id)
              )
            )}
          </div>
          {isFreeProp && (
            <button
              type="button"
              onClick={() => rotatePlacedItem(item.instanceId, 45)}
              aria-label="Rotate 45 degrees"
              className="cursor-pointer h-10 px-3 rounded-full bg-[#F5F2EB] border border-[#D8D2C7]/80 text-[12px] font-semibold text-[#282A27] inline-flex items-center gap-1"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>45°</span>
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-sheet-move="up"
                aria-label={isPeg ? "Move item up 5cm" : "Move item to higher surface"}
                disabled={!isPeg && !surfaceStepTarget.up}
                onClick={() => nudgeY(5)}
                className={moveBtnCls}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-sheet-move="down"
                aria-label={isPeg ? "Move item down 5cm" : "Move item to lower surface"}
                disabled={!isPeg && !surfaceStepTarget.down}
                onClick={() => nudgeY(-5)}
                className={moveBtnCls}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-sheet-move="left"
                aria-label="Move item left 5cm"
                onClick={() => nudgeX(-5)}
                className={moveBtnCls}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-sheet-move="right"
                aria-label="Move item right 5cm"
                onClick={() => nudgeX(5)}
                className={moveBtnCls}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-sheet-action="duplicate"
              onClick={() => duplicatePlacedItem(item.instanceId)}
              aria-label="Duplicate item"
              className={dupBtnCls}
            >
              Duplicate
            </button>
            <button
              type="button"
              data-sheet-action="delete"
              onClick={() => removePlacedItem(item.instanceId)}
              aria-label="Delete item"
              className={delBtnCls}
            >
              Delete
            </button>
          </div>
        </div>
      </>
    );
  } else {
    // Desk top or frame selected
    sheetKind = "desk";
    const isFrame = selectedTarget.type === "desk_frame";
    body = (
      <>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5" role="group" aria-label="Desk finish">
            {(isFrame
              ? FINISH_ORBS.filter((s) => s.id === "matte_black" || s.id === "brushed_silver")
              : FINISH_ORBS.filter((s) => s.id === "walnut" || s.id === "birch" || s.id === "oak")
            ).map((sw) =>
              renderOrb(
                sw.id,
                sw.hex,
                sw.label,
                (isFrame ? deskFrameVariantId : deskTopVariantId) === sw.id,
                () =>
                  isFrame
                    ? setDeskFrameVariant(sw.id as MetalFinishId)
                    : setDeskTopVariant(sw.id as WoodFinishId)
              )
            )}
          </div>
          <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Reference desk width">
            {REFERENCE_DESK_WIDTHS.map((opt) => (
              <button
                key={opt.cm}
                type="button"
                onClick={() => setDeskLength(opt.cm as DeskSpanCm)}
                className={`cursor-pointer h-10 px-3 rounded-full text-[11.5px] font-semibold tabular-nums border ${
                  deskLength === opt.cm
                    ? "bg-[#2F3E30] text-[#FAF8F4] border-[#2F3E30]"
                    : "bg-[#F5F2EB] text-[#282A27] border-[#D8D2C7]/80"
                }`}
              >
                {unit === "in" ? opt.labelIn : `${opt.cm}cm`}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Shift desk left 5cm"
              onClick={() => setDeskOffsetXCm(deskOffsetXCm - 5, { discrete: true })}
              className={moveBtnCls}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Shift desk right 5cm"
              onClick={() => setDeskOffsetXCm(deskOffsetXCm + 5, { discrete: true })}
              className={moveBtnCls}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setHasDesk(false)}
            aria-label="Delete desk"
            className={delBtnCls}
          >
            Delete
          </button>
        </div>
      </>
    );
  }

  const headerTitle = (() => {
    if (selectedTarget.type === "wall_module") {
      const mod = wallModules.find((m) => m.id === selectedTarget.moduleId);
      if (!mod) return "";
      const t =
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
      return `${t} · S${mod.bayIndex + 1} · ${mod.yCm}cm`;
    }
    if (selectedTarget.type === "obstacle") {
      const obs = obstacles.find((o) => o.id === selectedTarget.obstacleId);
      return obs ? `${obs.label} · ${obs.widthCm}cm` : "";
    }
    if (selectedTarget.type === "instance") {
      const item = placedItems.find((p) => p.instanceId === selectedTarget.instanceId);
      return item ? catalogItemsBySku[item.skuId]?.shortName ?? "Item" : "";
    }
    return `${locale === "zh" ? "参考桌面 ($0)" : "Ref Desk ($0)"} · ${formatLength(deskLength, unit, { compact: true })}`;
  })();

  return (
    <div
      data-mobile-bottom-sheet={sheetKind}
      onClick={stop}
      onPointerDown={stop}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center animate-apple-sheet-up"
    >
      <div className="pointer-events-auto w-full rounded-t-[24px] border-t border-x border-[#D8D2C7]/85 bg-[#FAF8F4]/95 backdrop-blur-xl shadow-[0_-12px_40px_rgba(30,36,31,0.16)] px-3.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="w-9 h-1 rounded-full bg-[#D8D2C7] mx-auto mb-1" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2 mb-2 min-h-[36px]">
          <span className="min-w-0 truncate text-[12.5px] font-semibold text-[#282A27]">
            {headerTitle}
          </span>
          <button
            type="button"
            onClick={() => setSelectedTarget(null)}
            aria-label="Close item controls"
            className="cursor-pointer w-10 h-10 rounded-full bg-[#F5F2EB] text-[#77766F] hover:text-[#282A27] inline-flex items-center justify-center shrink-0 -my-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {body}
      </div>
    </div>
  );
}
