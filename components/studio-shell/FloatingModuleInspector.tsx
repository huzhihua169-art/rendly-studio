"use client";

import React from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, DoorOpen, Layers, Trash2, X } from "lucide-react";
import { catalogItemsBySku } from "@/lib/catalog";
import { useDeskStore } from "@/store/useDeskStore";
import type { DeskSpanCm } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const MODULE_FINISH_SWATCHES: Array<{
  id: WoodFinishId | MetalFinishId | "warm_white";
  label: string;
  hex: string;
}> = [
  { id: "walnut", label: "American Walnut", hex: "#805536" },
  { id: "birch", label: "Birch Marine Ply", hex: "#D4C1A5" },
  { id: "oak", label: "Nordic Light Oak", hex: "#C7A47C" },
  { id: "matte_black", label: "Matte Black", hex: "#282A27" },
  { id: "brushed_silver", label: "Brushed Silver", hex: "#C9CDD1" },
  { id: "warm_white", label: "Warm Chalk", hex: "#F3EFE6" },
];

export function FloatingModuleInspector() {
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);

  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const obstacles = useDeskStore((s) => s.obstacles);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const deskPhase = useDeskStore((s) => s.deskPhase);

  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const moveWallModuleY = useDeskStore((s) => s.moveWallModuleY);
  const setWallModulePos = useDeskStore((s) => s.setWallModulePos);
  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const setWallModulePhase = useDeskStore((s) => s.setWallModulePhase);
  const toggleWallModuleOpen = useDeskStore((s) => s.toggleWallModuleOpen);
  const duplicateWallModule = useDeskStore((s) => s.duplicateWallModule);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);

  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const setPlacedItemPhase = useDeskStore((s) => s.setPlacedItemPhase);
  const setPlacedItemMount = useDeskStore((s) => s.setPlacedItemMount);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);

  const updateObstacle = useDeskStore((s) => s.updateObstacle);
  const removeObstacle = useDeskStore((s) => s.removeObstacle);

  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setDeskPhase = useDeskStore((s) => s.setDeskPhase);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);

  if (!selectedTarget || bomDrawerOpen || posterModalOpen) return null;

  // 1. Selected Wall Module (Shelf / Drawer Cabinet / Glass Cabinet / Pegboard)
  if (selectedTarget.type === "wall_module") {
    const mod = wallModules.find((m) => m.id === selectedTarget.moduleId);
    if (!mod) return null;
    const isGhost = mod.buyPhase === "phase_2";
    const activeFinish =
      mod.finishId ??
      (mod.type === "pegboard" ? deskFrameVariantId : deskTopVariantId);
    const title =
      mod.type === "shelf"
        ? "Wall Shelf"
        : mod.type === "drawer_cabinet"
          ? "Drawer Cabinet"
          : mod.type === "glass_cabinet"
            ? "Glass Cabinet"
            : "Steel Pegboard";

    return (
      <div
        data-floating-inspector="wall_module"
        onClick={(e) => e.stopPropagation()}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC]/96 px-3 py-2 shadow-md flex flex-wrap items-center gap-2 text-[11px]"
      >
        <div className="flex items-center gap-1.5 pr-1 border-r border-[#D8D2C7]">
          <span className="font-semibold text-[#282A27]">{title}</span>
          <span className="text-[#77766F] tabular-nums">
            B{mod.bayIndex + 1} · {mod.yCm}cm
          </span>
        </div>

        {/* 5cm Vertical Snap Nudge */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Move up 5cm"
            onClick={() => moveWallModuleY(mod.id, 5)}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Move down 5cm"
            onClick={() => moveWallModuleY(mod.id, -5)}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          {wallBays.length > 1 && (
            <button
              type="button"
              title="Move to next bay"
              onClick={() =>
                setWallModulePos(
                  mod.id,
                  (mod.bayIndex + 1) % wallBays.length,
                  mod.yCm
                )
              }
              className="cursor-pointer px-1.5 py-0.5 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 text-[10px] hover:border-[#34483A]"
            >
              Swap Bay
            </button>
          )}
        </div>

        {/* Per-Module Finish Override Swatches */}
        <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
          <span className="text-[10px] text-[#77766F] mr-0.5 hidden sm:inline">
            Finish:
          </span>
          {MODULE_FINISH_SWATCHES.filter((sw) =>
            mod.type === "pegboard"
              ? sw.id === "matte_black" || sw.id === "brushed_silver" || sw.id === "warm_white"
              : sw.id !== "warm_white"
          ).map((sw) => (
            <button
              key={sw.id}
              type="button"
              data-finish-override={sw.id}
              title={`Set module finish: ${sw.label}`}
              onClick={() => updateWallModuleFinish(mod.id, sw.id)}
              className={`cursor-pointer w-4 h-4 rounded-full border border-black/20 transition-transform ${
                activeFinish === sw.id
                  ? "ring-2 ring-offset-1 ring-offset-[#F6F3EC] ring-[#34483A] scale-110"
                  : "opacity-85 hover:opacity-100"
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>

        {/* Phase 1 (Buy Now) vs Phase 2 (Blueprint Ghost) */}
        <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
          <button
            type="button"
            data-phase-toggle="true"
            onClick={() =>
              setWallModulePhase(mod.id, isGhost ? "phase_1" : "phase_2")
            }
            className={`cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[10px] font-medium border transition-colors ${
              isGhost
                ? "border-[#71816E] bg-[#71816E]/18 text-[#34483A]"
                : "border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#282A27] hover:border-[#34483A]"
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{isGhost ? "Phase 2 (Ghost)" : "Phase 1 (Buy)"}</span>
          </button>

          {(mod.type === "drawer_cabinet" || mod.type === "glass_cabinet") && (
            <button
              type="button"
              onClick={() => toggleWallModuleOpen(mod.id)}
              className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
              title={mod.isOpen ? "Close doors/drawers" : "Open doors/drawers"}
            >
              <DoorOpen className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => duplicateWallModule(mod.id)}
            title="Duplicate module"
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => removeWallModule(mod.id)}
            title="Remove module"
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#9B2C20] hover:border-[#B93829]"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedTarget(null)}
            aria-label="Close inspector"
            className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // 2. Selected Architectural Room Element (Door / Window / Bay Window / Outlet)
  if (selectedTarget.type === "obstacle") {
    const obs = obstacles.find((o) => o.id === selectedTarget.obstacleId);
    if (!obs) return null;
    return (
      <div
        data-floating-inspector="obstacle"
        onClick={(e) => e.stopPropagation()}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC]/96 px-3 py-2 shadow-md flex flex-wrap items-center gap-2 text-[11px]"
      >
        <span className="font-semibold text-[#282A27] pr-1.5 border-r border-[#D8D2C7]">
          {obs.label}
        </span>
        <div className="flex items-center gap-1 tabular-nums">
          <button
            type="button"
            onClick={() => updateObstacle(obs.id, { xCm: obs.xCm - 5 })}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
            title="Shift left 5cm"
          >
            <ArrowLeft className="w-3 h-3" />
          </button>
          <span className="text-[10.5px] text-[#77766F] w-12 text-center">
            X {obs.xCm >= 0 ? `+${obs.xCm}` : obs.xCm}
          </span>
          <button
            type="button"
            onClick={() => updateObstacle(obs.id, { xCm: obs.xCm + 5 })}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
            title="Shift right 5cm"
          >
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <label className="flex items-center gap-1 text-[10px] text-[#77766F] tabular-nums">
          W
          <input
            type="number"
            step={5}
            min={10}
            max={240}
            value={obs.widthCm}
            onChange={(e) =>
              updateObstacle(obs.id, { widthCm: Number(e.target.value) || obs.widthCm })
            }
            className="w-12 px-1.5 py-0.5 rounded-[5px] border border-[#D8D2C7] bg-white text-[#282A27] text-[10.5px]"
          />
        </label>
        <label className="flex items-center gap-1 text-[10px] text-[#77766F] tabular-nums">
          H
          <input
            type="number"
            step={5}
            min={10}
            max={260}
            value={obs.heightCm}
            onChange={(e) =>
              updateObstacle(obs.id, { heightCm: Number(e.target.value) || obs.heightCm })
            }
            className="w-12 px-1.5 py-0.5 rounded-[5px] border border-[#D8D2C7] bg-white text-[#282A27] text-[10.5px]"
          />
        </label>
        {obs.type !== "door" && (
          <label className="flex items-center gap-1 text-[10px] text-[#77766F] tabular-nums">
            Y
            <input
              type="number"
              step={5}
              min={0}
              max={240}
              value={obs.yCm}
              onChange={(e) =>
                updateObstacle(obs.id, { yCm: Number(e.target.value) || 0 })
              }
              className="w-12 px-1.5 py-0.5 rounded-[5px] border border-[#D8D2C7] bg-white text-[#282A27] text-[10.5px]"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => removeObstacle(obs.id)}
          title="Remove room element"
          className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#9B2C20] hover:border-[#B93829]"
        >
          <Trash2 className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => setSelectedTarget(null)}
          aria-label="Close inspector"
          className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // 3. Selected Desktop / Shelf Gear or Life Prop
  if (selectedTarget.type === "instance") {
    const item = placedItems.find((p) => p.instanceId === selectedTarget.instanceId);
    const cat = item ? catalogItemsBySku[item.skuId] : null;
    if (!item || !cat) return null;
    const isGhost = item.buyPhase === "phase_2";

    return (
      <div
        data-floating-inspector="instance"
        onClick={(e) => e.stopPropagation()}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC]/96 px-3 py-2 shadow-md flex flex-wrap items-center gap-2 text-[11px]"
      >
        <div className="flex items-center gap-1.5 pr-1.5 border-r border-[#D8D2C7]">
          <span className="font-semibold text-[#282A27]">{cat.shortName}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EAE6DD] text-[#77766F] tabular-nums">
            {cat.isOwnedPlaceholder ? "$0 Owned" : `$${cat.priceUsd}`}
          </span>
        </div>

        <div className="flex items-center gap-1 tabular-nums">
          <button
            type="button"
            onClick={() => setPlacedItemMount(item.instanceId, { xCm: item.xCm - 5 })}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
            title="Move left 5cm"
          >
            <ArrowLeft className="w-3 h-3" />
          </button>
          <span className="text-[10px] text-[#77766F]">
            {item.xCm >= 0 ? `+${item.xCm}` : item.xCm}cm
          </span>
          <button
            type="button"
            onClick={() => setPlacedItemMount(item.instanceId, { xCm: item.xCm + 5 })}
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
            title="Move right 5cm"
          >
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {cat.variants.length > 1 && (
          <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
            {cat.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                title={v.enLabel}
                onClick={() => updatePlacedItemVariant(item.instanceId, v.id)}
                className={`cursor-pointer w-4 h-4 rounded-full border border-black/20 ${
                  item.variantId === v.id
                    ? "ring-2 ring-offset-1 ring-offset-[#F6F3EC] ring-[#34483A]"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: v.colorHex }}
              />
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
          {!cat.isOwnedPlaceholder && (
            <button
              type="button"
              onClick={() =>
                setPlacedItemPhase(item.instanceId, isGhost ? "phase_1" : "phase_2")
              }
              className={`cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[10px] font-medium border ${
                isGhost
                  ? "border-[#71816E] bg-[#71816E]/18 text-[#34483A]"
                  : "border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#282A27]"
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>{isGhost ? "Phase 2" : "Phase 1"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => duplicatePlacedItem(item.instanceId)}
            title="Duplicate item"
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 hover:border-[#34483A]"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => removePlacedItem(item.instanceId)}
            title="Remove item"
            className="cursor-pointer p-1 rounded-[5px] border border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#9B2C20]"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedTarget(null)}
            aria-label="Close inspector"
            className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // 4. Desk Top or Steel Frame selected
  return (
    <div
      data-floating-inspector="desk"
      onClick={(e) => e.stopPropagation()}
      className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC]/96 px-3 py-2 shadow-md flex flex-wrap items-center gap-2 text-[11px]"
    >
      <span className="font-semibold text-[#282A27] pr-1.5 border-r border-[#D8D2C7]">
        {hasDesk ? `${deskLength}cm Desk Station` : "Wall-Only Mode"}
      </span>
      <div className="flex items-center gap-1 tabular-nums">
        {([120, 160, 180, 210, 220] as DeskSpanCm[]).map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setDeskLength(w)}
            className={`cursor-pointer px-1.5 py-0.5 rounded-[5px] text-[10px] border ${
              deskLength === w
                ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                : "bg-[#EAE6DD]/60 text-[#282A27] border-[#D8D2C7]"
            }`}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
        {MODULE_FINISH_SWATCHES.slice(0, 3).map((sw) => (
          <button
            key={sw.id}
            type="button"
            title={sw.label}
            onClick={() => setDeskTopVariant(sw.id as WoodFinishId)}
            className={`cursor-pointer w-4 h-4 rounded-full border border-black/20 ${
              deskTopVariantId === sw.id ? "ring-2 ring-[#34483A]" : "opacity-80"
            }`}
            style={{ backgroundColor: sw.hex }}
          />
        ))}
        {MODULE_FINISH_SWATCHES.slice(3, 5).map((sw) => (
          <button
            key={sw.id}
            type="button"
            title={sw.label}
            onClick={() => setDeskFrameVariant(sw.id as MetalFinishId)}
            className={`cursor-pointer w-4 h-4 rounded-full border border-black/20 ${
              deskFrameVariantId === sw.id ? "ring-2 ring-[#34483A]" : "opacity-80"
            }`}
            style={{ backgroundColor: sw.hex }}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          setDeskPhase(deskPhase === "phase_2" ? "phase_1" : "phase_2")
        }
        className={`cursor-pointer px-2 py-0.5 rounded-[6px] text-[10px] font-medium border ${
          deskPhase === "phase_2"
            ? "border-[#71816E] bg-[#71816E]/18 text-[#34483A]"
            : "border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#282A27]"
        }`}
      >
        {deskPhase === "phase_2" ? "Phase 2" : "Phase 1"}
      </button>
      <button
        type="button"
        onClick={() => setHasDesk(!hasDesk)}
        className="cursor-pointer px-2 py-0.5 rounded-[6px] text-[10px] border border-[#D8D2C7] bg-[#EAE6DD]/70 text-[#9B2C20]"
      >
        Remove Desk
      </button>
      <button
        type="button"
        onClick={() => setSelectedTarget(null)}
        aria-label="Close inspector"
        className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
