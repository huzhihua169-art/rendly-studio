"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  DoorOpen,
  HelpCircle,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { catalogData, catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  assessDeskFrameCompatibility,
  assessDeskTopCompatibility,
  assessPlacedItemCompatibility,
  assessWallModuleCompatibility,
  type CompatibilityAssessment,
} from "@/lib/compatibility";
import {
  detectRoomCollisions,
  type RoomObstacle,
} from "@/lib/sandbox";
import { AiSolverPanel } from "@/components/AiSolverPanel";
import { ProductIllustration } from "@/components/ProductIllustration";
import {
  useDeskStore,
  type PlacedItem,
  type SelectedTarget,
} from "@/store/useDeskStore";
import type {
  DeskSpanCm,
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
} from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

interface InspectorSummary {
  skuId: string;
  name: string;
  subLabel: string;
  dimensionsText: string;
  materialLabel: string;
  materialHex: string;
  positionText: string;
  quantity: number;
  compat: CompatibilityAssessment;
}

function getWallModuleSkuAndName(mod: WallModule, bayWidthCm: number) {
  const skuId =
    mod.type === "shelf"
      ? bayWidthCm === 60
        ? "RND-SHF-60"
        : "RND-SHF-80"
      : mod.type === "drawer_cabinet"
        ? "RND-DRW-80"
        : mod.type === "glass_cabinet"
          ? "RND-CAB-80"
          : "RND-PEG-8040";
  const catItem = catalogItemsBySku[skuId];
  return { skuId, catItem };
}

function buildInspectorSummary(params: {
  selectedTarget: SelectedTarget;
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskDepthCm: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  mountMode: MountMode;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  obstacles: RoomObstacle[];
  placedItems: PlacedItem[];
}): InspectorSummary | null {
  const {
    selectedTarget,
    hasDesk,
    deskLength,
    deskDepthCm,
    deskTopVariantId,
    deskFrameVariantId,
    mountMode,
    wallBays,
    wallModules,
    obstacles,
    placedItems,
  } = params;
  if (!selectedTarget) return null;

  if (selectedTarget.type === "obstacle") {
    const obs = obstacles.find((o) => o.id === selectedTarget.obstacleId);
    if (!obs) return null;
    return {
      skuId: `ROOM-${obs.type.toUpperCase()}`,
      name: obs.label,
      subLabel: "Architectural Room Opening",
      dimensionsText: `${obs.widthCm} × ${obs.heightCm} cm`,
      materialLabel: obs.type === "outlet" ? "Recessed Electrical Plate" : "Clearance Zone",
      materialHex: obs.type === "door" ? "#C7A47C" : "#DCE5E8",
      positionText: `X ${obs.xCm >= 0 ? `+${obs.xCm}` : obs.xCm}cm · Y ${obs.yCm}cm`,
      quantity: 1,
      compat: {
        status: "unconfirmed",
        label: "Unconfirmed",
        reason: "Drag obstacle on canvas or use inspector steppers to verify bay clearance.",
        connectionType: "Room wall constraint",
        installationMethod: "Keep uprights & shelves clear of opening swing",
      },
    };
  }

  if (selectedTarget.type === "desk_top") {
    const skuId = `RND-TOP-${deskLength}`;
    const item = catalogItemsBySku[skuId];
    const variant = item ? getVariant(item, deskTopVariantId) : undefined;
    return {
      skuId,
      name: item?.editorialLabel ?? `${deskLength}cm Desktop`,
      subLabel: "Primary Work Surface",
      dimensionsText: `${deskLength} × ${deskDepthCm} × 2.8 cm`,
      materialLabel: variant?.enLabel ?? deskTopVariantId,
      materialHex: variant?.colorHex ?? "#D4C1A5",
      positionText: "74cm height · Dual-leg frame",
      quantity: 1,
      compat: assessDeskTopCompatibility({ deskLength, deskDepthCm }),
    };
  }

  if (selectedTarget.type === "desk_frame") {
    const skuId = "RND-FRM-DUAL";
    const item = catalogItemsBySku[skuId];
    const variant = item ? getVariant(item, deskFrameVariantId) : undefined;
    return {
      skuId,
      name: item?.editorialLabel ?? "Structural Desk Frame",
      subLabel: "Base Frame Assembly",
      dimensionsText: `180 × 64 × 72 cm`,
      materialLabel: variant?.enLabel ?? deskFrameVariantId,
      materialHex: variant?.colorHex ?? "#282A27",
      positionText:
        mountMode === "floor_tension"
          ? "Floor standing · Tension poles"
          : "Floor standing · Wall tracks",
      quantity: 1,
      compat: assessDeskFrameCompatibility({ deskDepthCm }),
    };
  }

  if (selectedTarget.type === "wall_module") {
    const mod = wallModules.find((m) => m.id === selectedTarget.moduleId);
    if (!mod) return null;
    const bay = wallBays[mod.bayIndex];
    const bayW = bay?.widthCm ?? 80;
    const { skuId, catItem } = getWallModuleSkuAndName(mod, bayW);
    const finishId =
      mod.finishId ??
      (mod.type === "pegboard" ? deskFrameVariantId : deskTopVariantId);
    const variant = catItem ? getVariant(catItem, finishId) : undefined;
    const dims = catItem?.dimensionsCm;
    return {
      skuId,
      name: catItem?.editorialLabel ?? mod.type,
      subLabel: `Bay ${mod.bayIndex + 1} (${bayW}cm span)`,
      dimensionsText: dims ? `${bayW} × ${dims.d} × ${dims.h} cm` : `${bayW}cm`,
      materialLabel: variant?.enLabel ?? finishId,
      materialHex: variant?.colorHex ?? "#C9CDD1",
      positionText: `Bay ${mod.bayIndex + 1} · Y ${mod.yCm}cm`,
      quantity: wallModules.filter(
        (m) => getWallModuleSkuAndName(m, wallBays[m.bayIndex]?.widthCm ?? 80).skuId === skuId
      ).length,
      compat: assessWallModuleCompatibility({
        mod,
        wallBays,
        wallModules,
        mountMode,
        placedItems,
        deskLength,
        hasDesk,
      }),
    };
  }

  if (selectedTarget.type === "instance") {
    const placed = placedItems.find((p) => p.instanceId === selectedTarget.instanceId);
    if (!placed) return null;
    const item = catalogItemsBySku[placed.skuId];
    if (!item) return null;
    const variant = getVariant(item, placed.variantId);
    return {
      skuId: item.sku_id,
      name: item.editorialLabel,
      subLabel: item.shortName,
      dimensionsText: `${item.dimensionsCm.w} × ${item.dimensionsCm.d} × ${item.dimensionsCm.h} cm`,
      materialLabel: variant.enLabel,
      materialHex: variant.colorHex,
      positionText: `X ${placed.xCm >= 0 ? `+${placed.xCm}` : placed.xCm}cm · Z ${placed.zCm >= 0 ? `+${placed.zCm}` : placed.zCm}cm`,
      quantity: placedItems.filter((p) => p.skuId === placed.skuId).length,
      compat: assessPlacedItemCompatibility({
        item: placed,
        deskLength,
        deskDepthCm,
        wallModules,
      }),
    };
  }

  return null;
}

const WOOD_SWATCHES: {
  id: WoodFinishId;
  enName: string;
  note: string;
  surfaceSpec: string;
  hex: string;
  grainHex: string;
}[] = [
  {
    id: "walnut",
    enName: "Walnut Wood",
    note: "Natural, timeless, and refined.",
    surfaceSpec: "Oiled satin · Roughness 0.44",
    hex: "#805536",
    grainHex: "#5C3A21",
  },
  {
    id: "birch",
    enName: "Birch Marine Ply",
    note: "Architectural multi-ply clarity.",
    surfaceSpec: "Clearcoat matte · Roughness 0.50",
    hex: "#D4C1A5",
    grainHex: "#BFA785",
  },
  {
    id: "oak",
    enName: "Nordic Light Oak",
    note: "Warm linear grain, soft matte.",
    surfaceSpec: "Open-pore grain · Roughness 0.56",
    hex: "#C7A47C",
    grainHex: "#A8845B",
  },
];

const METAL_SWATCHES: {
  id: MetalFinishId;
  label: string;
  spec: string;
  hex: string;
}[] = [
  {
    id: "matte_black",
    label: "Matte Black",
    spec: "Powder coat · R 0.56",
    hex: "#282A27",
  },
  {
    id: "brushed_silver",
    label: "Brushed Aluminum",
    spec: "Extruded alloy · R 0.28",
    hex: "#C9CDD1",
  },
];

const BAY_PRESETS: { id: string; label: string; bays: WallBaySpec[] }[] = [
  { id: "1bay", label: "1 Bay · 80cm", bays: [{ widthCm: 80 }] },
  { id: "2bay", label: "2 Bays · 80+60", bays: [{ widthCm: 80 }, { widthCm: 60 }] },
  {
    id: "3bay",
    label: "3 Bays · 60+80+60",
    bays: [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
  },
];

export function RightConfigPanel({
  totalPieces,
  totalPriceUsd,
  phase1TotalUsd,
  onTriggerRoomUpload,
}: {
  totalPieces: number;
  totalPriceUsd: number;
  phase1TotalUsd?: number;
  onTriggerRoomUpload: () => void;
}) {
  const studioMode = useDeskStore((s) => s.studioMode);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const roomPresetId = useDeskStore((s) => s.roomPresetId);

  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const setWallWidthCm = useDeskStore((s) => s.setWallWidthCm);
  const setCeilingHeightCm = useDeskStore((s) => s.setCeilingHeightCm);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);
  const setDeskPhase = useDeskStore((s) => s.setDeskPhase);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskDepthCm = useDeskStore((s) => s.setDeskDepthCm);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setMountMode = useDeskStore((s) => s.setMountMode);
  const setPillarHeightCm = useDeskStore((s) => s.setPillarHeightCm);
  const setWallBayLayout = useDeskStore((s) => s.setWallBayLayout);
  const addWallBay = useDeskStore((s) => s.addWallBay);
  const removeWallBay = useDeskStore((s) => s.removeWallBay);
  const addWallModule = useDeskStore((s) => s.addWallModule);
  const moveWallModuleY = useDeskStore((s) => s.moveWallModuleY);
  const toggleWallModuleOpen = useDeskStore((s) => s.toggleWallModuleOpen);
  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const setWallModulePhase = useDeskStore((s) => s.setWallModulePhase);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);
  const updatePlacedItem3D = useDeskStore((s) => s.updatePlacedItem3D);
  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setRoomPreset = useDeskStore((s) => s.setRoomPreset);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const loadDemoPreset = useDeskStore((s) => s.loadDemoPreset);

  const [deskOpen, setDeskOpen] = useState(true);
  const [modulesOpen, setModulesOpen] = useState(true);
  const [advancedTrackOpen, setAdvancedTrackOpen] = useState(false);
  const [targetBayIdx, setTargetBayIdx] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const selectedKey =
    selectedTarget?.type === "instance"
      ? selectedTarget.instanceId
      : selectedTarget?.type === "wall_module"
        ? selectedTarget.moduleId
        : selectedTarget?.type === "obstacle"
          ? selectedTarget.obstacleId
          : selectedTarget?.type ?? "";

  useEffect(() => {
    if (!selectedKey || !scrollContainerRef.current) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    scrollContainerRef.current.scrollTo({
      top: 0,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [selectedKey]);

  const activeWood =
    WOOD_SWATCHES.find((w) => w.id === deskTopVariantId) ?? WOOD_SWATCHES[0];

  const selectedWallMod =
    selectedTarget?.type === "wall_module"
      ? wallModules.find((m) => m.id === selectedTarget.moduleId) ?? null
      : null;

  const selectedDesktopItem =
    selectedTarget?.type === "instance"
      ? placedItems.find((p) => p.instanceId === selectedTarget.instanceId) ?? null
      : null;

  const selectedDesktopCatalog = selectedDesktopItem
    ? catalogItemsBySku[selectedDesktopItem.skuId]
    : null;

  const inspectorSummary = buildInspectorSummary({
    selectedTarget,
    hasDesk,
    deskLength,
    deskDepthCm,
    deskTopVariantId,
    deskFrameVariantId,
    mountMode,
    wallBays,
    wallModules,
    obstacles,
    placedItems,
  });

  const collision = detectRoomCollisions({
    obstacles,
    wallBays,
    wallModules,
    pillarHeightCm,
    mountMode,
    ceilingHeightCm,
    hasDesk,
    deskLength,
  });

  const moduleTiles = [
    {
      type: "shelf" as const,
      skuId: "RND-SHF-80",
      label: "Shelf",
      active: wallModules.some((m) => m.type === "shelf"),
    },
    {
      type: "pegboard" as const,
      skuId: "RND-PEG-8040",
      label: "Pegboard",
      active: wallModules.some((m) => m.type === "pegboard"),
    },
    {
      type: "drawer_cabinet" as const,
      skuId: "RND-DRW-80",
      label: "Drawers",
      active: wallModules.some((m) => m.type === "drawer_cabinet"),
    },
    {
      type: "glass_cabinet" as const,
      skuId: "RND-CAB-80",
      label: "Cabinet",
      active: wallModules.some((m) => m.type === "glass_cabinet"),
    },
  ];

  return (
    <aside
      aria-label="Configuration Panel"
      className="w-full lg:w-[292px] xl:w-[314px] shrink-0 lg:py-4 lg:pr-6 xl:pr-8 flex flex-col min-h-0"
    >
      <div className="rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] shadow-[0_14px_32px_-20px_rgba(40,42,39,0.18)] flex flex-col overflow-hidden h-full">
        {/* Non-Build Mode Header when switched via Top Nav */}
        {studioMode !== "build" && (
          <div className="px-4 py-3 border-b border-[#D8D2C7] flex items-center justify-between gap-2 shrink-0 bg-[#F6F3EC]">
            <div>
              <div className="text-[10px] tracking-[0.14em] uppercase text-[#77766F]">
                {studioMode === "ai_design"
                  ? "Space Layout Solver"
                  : "Material & Backdrop"}
              </div>
              <h2 className="text-[14px] font-semibold text-[#282A27]">
                {studioMode === "ai_design"
                  ? "Design Presets & Room Sample"
                  : "Finish & Studio Backdrop"}
              </h2>
            </div>
            <button
              type="button"
              onClick={loadDemoPreset}
              title="Reset flagship setup"
              className="cursor-pointer p-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#EAE6DD]/60 text-[#77766F] hover:text-[#282A27]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto editorial-scroll p-4 space-y-4 transition-all duration-300"
        >
          {studioMode === "ai_design" && <AiSolverPanel />}

          {studioMode === "materials" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-[12px] font-medium text-[#282A27]">
                  Timber Finishes
                </div>
                <div className="space-y-2">
                  {WOOD_SWATCHES.map((w) => {
                    const active = deskTopVariantId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setDeskTopVariant(w.id)}
                        className={`cursor-pointer w-full p-2.5 rounded-[9px] border flex items-center gap-3 text-left transition-colors ${
                          active
                            ? "border-[#34483A] bg-[#EAE6DD]/85"
                            : "border-[#D8D2C7] bg-[#F6F3EC] hover:border-[#71816E]"
                        }`}
                      >
                        <span
                          className="w-9 h-9 rounded-[6px] shrink-0 border border-black/10"
                          style={{
                            background: `repeating-linear-gradient(90deg, ${w.hex} 0px, ${w.hex} 4px, ${w.grainHex} 5px)`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium text-[#282A27]">
                            {w.enName}
                          </div>
                          <div className="text-[10px] text-[#77766F] truncate">
                            {w.surfaceSpec}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[#D8D2C7] space-y-2">
                <div className="text-[12px] font-medium text-[#282A27]">
                  Frame & Track Metal
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {METAL_SWATCHES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeskFrameVariant(m.id)}
                      title={m.spec}
                      className={`cursor-pointer flex items-center gap-2 p-2 rounded-[8px] border text-left transition-colors ${
                        deskFrameVariantId === m.id
                          ? "border-[#34483A] bg-[#EAE6DD] font-medium text-[#282A27]"
                          : "border-[#D8D2C7] text-[#77766F] hover:text-[#282A27]"
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: m.hex }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] truncate">{m.label}</div>
                        <div className="text-[9.5px] text-[#77766F] truncate">
                          {m.spec}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#D8D2C7] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[#282A27]">
                    Studio Environment
                  </span>
                  <button
                    type="button"
                    onClick={onTriggerRoomUpload}
                    className="cursor-pointer inline-flex items-center gap-1 text-[11px] text-[#34483A] hover:underline"
                  >
                    <ImagePlus className="w-3 h-3" />
                    Room Photo
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {catalogData.roomPresets.map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => setRoomPreset(rp.id)}
                      className={`cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] border text-left text-[11.5px] transition-colors ${
                        roomPresetId === rp.id
                          ? "border-[#34483A] bg-[#EAE6DD]/85 font-medium text-[#282A27]"
                          : "border-[#D8D2C7] text-[#77766F] hover:text-[#282A27]"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: rp.wallHex }}
                      />
                      <span className="truncate">{rp.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {studioMode === "build" && (
            <>
              {/* Expanded Hybrid Contextual Properties Inspector */}
              {inspectorSummary && (
                <div
                  data-testid="contextual-inspector"
                  className="rounded-[10px] border border-[#34483A]/45 bg-[#EAE6DD]/80 p-3 space-y-2.5 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded-[5px] bg-[#34483A]/12 text-[#34483A] font-medium">
                          {inspectorSummary.skuId}
                        </span>
                        <span className="text-[10px] text-[#77766F] truncate">
                          {inspectorSummary.subLabel}
                        </span>
                      </div>
                      <h3 className="text-[12.5px] font-semibold text-[#282A27] mt-1 leading-snug">
                        {inspectorSummary.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {selectedWallMod && (
                        <button
                          type="button"
                          onClick={() => removeWallModule(selectedWallMod.id)}
                          className="cursor-pointer p-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[#77766F] hover:text-[#C77D5B]"
                          title="Remove module"
                          aria-label="Remove module"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {selectedDesktopItem && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              duplicatePlacedItem(selectedDesktopItem.instanceId)
                            }
                            className="cursor-pointer p-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[#77766F] hover:text-[#282A27]"
                            title="Duplicate item"
                            aria-label="Duplicate item"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              removePlacedItem(selectedDesktopItem.instanceId)
                            }
                            className="cursor-pointer p-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[#77766F] hover:text-[#C77D5B]"
                            title="Remove item"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedTarget(null)}
                        title="Exit inspector"
                        aria-label="Exit inspector"
                        className="cursor-pointer inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10px] font-medium text-[#282A27] hover:border-[#34483A]"
                      >
                        <X className="w-3 h-3" />
                        Done
                      </button>
                    </div>
                  </div>

                  {/* Honest Compatibility Status Banner */}
                  <div
                    data-testid="compat-badge"
                    className={`rounded-[7px] border px-2.5 py-1.5 space-y-0.5 ${
                      inspectorSummary.compat.status === "confirmed"
                        ? "border-[#34483A]/35 bg-[#34483A]/10 text-[#26382B]"
                        : inspectorSummary.compat.status === "unconfirmed"
                          ? "border-[#805536]/35 bg-[#805536]/10 text-[#5C3C24]"
                          : "border-[#C77D5B]/55 bg-[#C77D5B]/15 text-[#8A3B1E]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10.5px] font-semibold">
                      {inspectorSummary.compat.status === "confirmed" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#34483A] shrink-0" />
                      ) : inspectorSummary.compat.status === "unconfirmed" ? (
                        <HelpCircle className="w-3.5 h-3.5 text-[#805536] shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#C77D5B] shrink-0" />
                      )}
                      <span>Compatibility: {inspectorSummary.compat.label}</span>
                    </div>
                    <p className="text-[10px] leading-snug opacity-90">
                      {inspectorSummary.compat.reason}
                    </p>
                  </div>

                  {/* Professional Properties Grid */}
                  <dl className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 rounded-[8px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 text-[10px]">
                    <div>
                      <dt className="text-[#77766F]">Dimensions</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5">
                        {inspectorSummary.dimensionsText}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77766F]">Quantity</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5">
                        {inspectorSummary.quantity} in setup
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77766F]">Material</dt>
                      <dd className="font-medium text-[#282A27] mt-0.5 flex items-center gap-1 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: inspectorSummary.materialHex }}
                        />
                        <span className="truncate">
                          {inspectorSummary.materialLabel}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77766F]">Position</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5 truncate">
                        {inspectorSummary.positionText}
                      </dd>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-[#D8D2C7]/70">
                      <dt className="text-[#77766F]">Connection Type</dt>
                      <dd className="font-medium text-[#282A27] mt-0.5">
                        {inspectorSummary.compat.connectionType}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#77766F]">Installation Method</dt>
                      <dd className="font-medium text-[#282A27] mt-0.5">
                        {inspectorSummary.compat.installationMethod}
                      </dd>
                    </div>
                  </dl>

                  {/* Contextual Quick Controls */}
                  {selectedWallMod && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveWallModuleY(selectedWallMod.id, 5)}
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10.5px] hover:border-[#34483A]"
                        >
                          <ArrowUp className="w-3 h-3" /> +5cm
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWallModuleY(selectedWallMod.id, -5)}
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10.5px] hover:border-[#34483A]"
                        >
                          <ArrowDown className="w-3 h-3" /> -5cm
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWallModulePhase(
                              selectedWallMod.id,
                              selectedWallMod.buyPhase === "phase_2"
                                ? "phase_1"
                                : "phase_2"
                            )
                          }
                          className={`cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border text-[10.5px] ${
                            selectedWallMod.buyPhase === "phase_2"
                              ? "border-[#71816E] bg-[#71816E]/18 text-[#34483A] font-medium"
                              : "border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27]"
                          }`}
                        >
                          {selectedWallMod.buyPhase === "phase_2"
                            ? "Phase 2 (Ghost)"
                            : "Phase 1 (Buy)"}
                        </button>
                        {(selectedWallMod.type === "drawer_cabinet" ||
                          selectedWallMod.type === "glass_cabinet") && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleWallModuleOpen(selectedWallMod.id)
                            }
                            className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#34483A] text-[#F6F3EC] text-[10.5px]"
                          >
                            <DoorOpen className="w-3 h-3" />
                            {selectedWallMod.isOpen ? "Close" : "Open"}
                          </button>
                        )}
                      </div>
                      {selectedWallMod.type !== "pegboard" ? (
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <span className="text-[10px] text-[#77766F]">
                            Finish:
                          </span>
                          {WOOD_SWATCHES.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              title={w.enName}
                              onClick={() =>
                                updateWallModuleFinish(selectedWallMod.id, w.id)
                              }
                              className="cursor-pointer w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: w.hex }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <span className="text-[10px] text-[#77766F]">
                            Pegboard Finish:
                          </span>
                          {METAL_SWATCHES.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              title={m.label}
                              onClick={() =>
                                updateWallModuleFinish(selectedWallMod.id, m.id)
                              }
                              className="cursor-pointer w-4 h-4 rounded-full border border-black/20"
                              style={{ backgroundColor: m.hex }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {selectedDesktopItem && selectedDesktopCatalog && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updatePlacedItem3D(
                              selectedDesktopItem.instanceId,
                              Math.max(
                                -Math.round(deskLength * 0.42),
                                selectedDesktopItem.xCm - 10
                              ),
                              selectedDesktopItem.zCm
                            )
                          }
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10.5px]"
                        >
                          <ArrowLeft className="w-3 h-3" /> -10cm
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlacedItem3D(
                              selectedDesktopItem.instanceId,
                              Math.min(
                                Math.round(deskLength * 0.42),
                                selectedDesktopItem.xCm + 10
                              ),
                              selectedDesktopItem.zCm
                            )
                          }
                          className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10.5px]"
                        >
                          +10cm <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlacedItem3D(
                              selectedDesktopItem.instanceId,
                              selectedDesktopItem.xCm,
                              Math.max(
                                -Math.round(deskDepthCm * 0.4),
                                selectedDesktopItem.zCm - 6
                              )
                            )
                          }
                          className="cursor-pointer px-1.5 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10px]"
                          title="Move back"
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlacedItem3D(
                              selectedDesktopItem.instanceId,
                              selectedDesktopItem.xCm,
                              Math.min(
                                Math.round(deskDepthCm * 0.4),
                                selectedDesktopItem.zCm + 6
                              )
                            )
                          }
                          className="cursor-pointer px-1.5 py-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[10px]"
                          title="Move forward"
                        >
                          Fwd
                        </button>
                        <div className="flex items-center gap-1 ml-auto">
                          {selectedDesktopCatalog.variants.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              title={v.enLabel}
                              onClick={() =>
                                updatePlacedItemVariant(
                                  selectedDesktopItem.instanceId,
                                  v.id
                                )
                              }
                              className={`cursor-pointer w-4 h-4 rounded-full border ${
                                selectedDesktopItem.variantId === v.id
                                  ? "border-[#282A27] scale-110"
                                  : "border-black/20"
                              }`}
                              style={{ backgroundColor: v.colorHex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Section 0: Room Space Bounds & Desk Toggle */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#282A27]">
                    Room &amp; Space
                  </span>
                  <button
                    type="button"
                    onClick={() => setHasDesk(!hasDesk)}
                    className={`cursor-pointer px-2 py-0.5 rounded-[6px] text-[10px] font-medium border transition-colors ${
                      hasDesk
                        ? "border-[#34483A] bg-[#34483A]/10 text-[#34483A]"
                        : "border-[#D8D2C7] bg-[#EAE6DD]/60 text-[#77766F]"
                    }`}
                  >
                    {hasDesk ? "Desk Included" : "Wall-Only Mode"}
                  </button>
                </div>

                {collision.messages.length > 0 && (
                  <div className="rounded-[8px] border border-[#B93829]/40 bg-[#B93829]/10 px-2.5 py-2 space-y-1 text-[10.5px] text-[#8E2418]">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#B93829] shrink-0" />
                      <span>Room Element Collision</span>
                    </div>
                    <p className="leading-snug opacity-95">{collision.messages[0]}</p>
                  </div>
                )}

                <div className="space-y-2 rounded-[9px] border border-[#D8D2C7] bg-[#EAE6DD]/35 p-2.5">
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#77766F]">Wall Width</span>
                      <span className="font-medium text-[#282A27] tabular-nums">
                        {wallWidthCm}cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={120}
                      max={400}
                      step={5}
                      value={wallWidthCm}
                      onChange={(e) => setWallWidthCm(Number(e.target.value))}
                      aria-label="Wall Width in cm"
                      className="w-full accent-[#34483A] cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#77766F]">Ceiling Height</span>
                      <span className="font-medium text-[#282A27] tabular-nums">
                        {ceilingHeightCm}cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={220}
                      max={320}
                      step={5}
                      value={ceilingHeightCm}
                      onChange={(e) => setCeilingHeightCm(Number(e.target.value))}
                      aria-label="Ceiling Height in cm"
                      className="w-full accent-[#34483A] cursor-pointer"
                    />
                  </label>
                </div>
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Section 1: Desk Configuration */}
              {hasDesk && (
                <>
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setDeskOpen((o) => !o)}
                        className="cursor-pointer flex items-center gap-1.5 text-left"
                      >
                        <span className="text-[13px] font-semibold text-[#282A27]">
                          Desk Configuration
                        </span>
                        {deskOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#77766F]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#77766F]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDeskPhase(
                            deskPhase === "phase_2" ? "phase_1" : "phase_2"
                          )
                        }
                        className={`cursor-pointer px-2 py-0.5 rounded-[5px] text-[10px] font-medium border ${
                          deskPhase === "phase_2"
                            ? "border-[#71816E] bg-[#71816E]/18 text-[#34483A]"
                            : "border-[#D8D2C7] bg-[#F6F3EC] text-[#77766F]"
                        }`}
                      >
                        {deskPhase === "phase_2" ? "P2 Ghost" : "Phase 1"}
                      </button>
                    </div>

                    {deskOpen && (
                      <div className="space-y-2.5 pt-0.5">
                        <div>
                          <div className="text-[11px] text-[#77766F] mb-1.5">
                            Width
                          </div>
                          <div className="grid grid-cols-5 gap-1">
                            {([120, 160, 180, 210, 220] as DeskSpanCm[]).map((len) => {
                              const active = deskLength === len;
                              return (
                                <button
                                  key={len}
                                  type="button"
                                  onClick={() => setDeskLength(len)}
                                  className={`cursor-pointer py-1 rounded-[7px] text-[11px] font-medium tabular-nums border transition-colors ${
                                    active
                                      ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                      : "bg-[#EAE6DD]/40 text-[#282A27] border-[#D8D2C7] hover:border-[#71816E]"
                                  }`}
                                >
                                  {len}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#77766F] mb-1.5">
                            <span>Depth</span>
                            <span className="text-[10px]">
                              {deskDepthCm === 76
                                ? "Standard 76cm"
                                : deskDepthCm < 65
                                  ? "Frame Clash (<65cm)"
                                  : "Custom Depth"}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[60, 70, 76, 80].map((d) => {
                              const active = deskDepthCm === d;
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setDeskDepthCm(d)}
                                  title={
                                    d === 76
                                      ? "Verified 76cm catalog desk depth"
                                      : `Custom ${d}cm depth`
                                  }
                                  className={`cursor-pointer py-1 rounded-[7px] text-[11.5px] font-medium tabular-nums border transition-colors ${
                                    active
                                      ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                      : "bg-[#EAE6DD]/40 text-[#282A27] border-[#D8D2C7] hover:border-[#71816E]"
                                  }`}
                                >
                                  {d}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </section>

                  <div className="h-px bg-[#D8D2C7]" />
                </>
              )}

              {/* Section 2: Finish & Material */}
              <section className="space-y-2.5">
                <div className="text-[13px] font-semibold text-[#282A27]">
                  Finish &amp; Material
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {WOOD_SWATCHES.map((w) => {
                      const active = deskTopVariantId === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          title={w.enName}
                          onClick={() => setDeskTopVariant(w.id)}
                          className={`cursor-pointer w-6 h-6 rounded-full border border-black/15 transition-all ${
                            active
                              ? "ring-[1.5px] ring-offset-2 ring-offset-[#F6F3EC] ring-[#282A27]"
                              : "opacity-85 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: w.hex }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    {METAL_SWATCHES.map((m) => {
                      const active = deskFrameVariantId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          title={m.label}
                          onClick={() => setDeskFrameVariant(m.id)}
                          className={`cursor-pointer w-5 h-5 rounded-full border border-black/20 transition-all ${
                            active
                              ? "ring-[1.5px] ring-offset-2 ring-offset-[#F6F3EC] ring-[#34483A]"
                              : "opacity-80 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: m.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Selected Material Preview Card matching P1 */}
                <button
                  type="button"
                  onClick={() => setStudioMode("materials")}
                  className="cursor-pointer w-full rounded-[9px] border border-[#D8D2C7] bg-[#EAE6DD]/65 hover:bg-[#EAE6DD] p-2.5 flex items-center gap-3 text-left transition-colors"
                >
                  <div
                    className="w-11 h-11 rounded-[6px] shrink-0 border border-black/10"
                    style={{
                      background: `repeating-linear-gradient(92deg, ${activeWood.hex} 0px, ${activeWood.hex} 5px, ${activeWood.grainHex} 6px)`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold text-[#282A27] truncate">
                      {activeWood.enName}
                    </div>
                    <div className="text-[10.5px] leading-snug text-[#77766F] line-clamp-2">
                      {activeWood.note}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#77766F] shrink-0" />
                </button>
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Section 3: Modules & Wall Track */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setModulesOpen((o) => !o)}
                    className="cursor-pointer flex items-center gap-1.5 text-[13px] font-semibold text-[#282A27]"
                  >
                    <span>Modules</span>
                    {modulesOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#77766F]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#77766F]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdvancedTrackOpen((o) => !o)}
                    className="cursor-pointer inline-flex items-center gap-1 text-[10.5px] text-[#77766F] hover:text-[#282A27]"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Tracks</span>
                  </button>
                </div>

                {modulesOpen && (
                  <div className="space-y-2.5">
                    {/* 4 P1-style miniature module selector tiles */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {moduleTiles.map((tile) => {
                        const catItem = catalogItemsBySku[tile.skuId];
                        if (!catItem) return null;
                        const variant = getVariant(
                          catItem,
                          tile.type === "pegboard"
                            ? deskFrameVariantId
                            : deskTopVariantId
                        );
                        return (
                          <button
                            key={tile.type}
                            type="button"
                            onClick={() => addWallModule(targetBayIdx, tile.type)}
                            title={`Add ${tile.label} to Bay ${targetBayIdx + 1}`}
                            className={`cursor-pointer relative h-12 rounded-[8px] border p-1 flex flex-col items-center justify-center transition-colors ${
                              tile.active
                                ? "border-[#34483A]/55 bg-[#EAE6DD]/75"
                                : "border-[#D8D2C7] bg-[#F6F3EC] hover:border-[#71816E]"
                            }`}
                          >
                            {tile.active && (
                              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#C77D5B]" />
                            )}
                            <ProductIllustration item={catItem} variant={variant} />
                          </button>
                        );
                      })}
                    </div>

                    {/* Dynamic + Add Bay / Remove Bay Controls */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => addWallBay(60)}
                        className="cursor-pointer flex-1 py-1 px-2 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[10.5px] font-medium text-[#282A27] hover:border-[#34483A] inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3 text-[#34483A]" />
                        <span>+60cm Bay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addWallBay(80)}
                        className="cursor-pointer flex-1 py-1 px-2 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[10.5px] font-medium text-[#282A27] hover:border-[#34483A] inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3 text-[#34483A]" />
                        <span>+80cm Bay</span>
                      </button>
                      {wallBays.length > 0 && (
                        <button
                          type="button"
                          onClick={() => removeWallBay()}
                          title="Remove last bay"
                          className="cursor-pointer p-1 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[#77766F] hover:text-[#9B2C20] hover:border-[#B93829]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Active target bay selector */}
                    {wallBays.length > 0 && (
                      <div className="flex items-center justify-between gap-1 text-[10.5px] text-[#77766F]">
                        <span>Target Bay:</span>
                        <div className="flex items-center gap-1">
                          {wallBays.map((b, bi) => (
                            <button
                              key={bi}
                              type="button"
                              onClick={() => setTargetBayIdx(bi)}
                              className={`cursor-pointer px-2 py-0.5 rounded-[6px] text-[10px] font-medium tabular-nums ${
                                targetBayIdx === bi
                                  ? "bg-[#34483A] text-[#F6F3EC]"
                                  : "bg-[#EAE6DD] text-[#77766F] hover:text-[#282A27]"
                              }`}
                            >
                              B{bi + 1} ({b.widthCm})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Expandable Track / Pillar Controls */}
                    {advancedTrackOpen && (
                      <div className="rounded-[9px] border border-[#D8D2C7] bg-[#EAE6DD]/45 p-2.5 space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMountMode("wall_track")}
                            className={`cursor-pointer py-1 px-2 rounded-[6px] text-[10.5px] border ${
                              mountMode === "wall_track"
                                ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7]"
                            }`}
                          >
                            Wall Track
                          </button>
                          <button
                            type="button"
                            onClick={() => setMountMode("floor_tension")}
                            className={`cursor-pointer py-1 px-2 rounded-[6px] text-[10.5px] border ${
                              mountMode === "floor_tension"
                                ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7]"
                            }`}
                          >
                            Tension Pole
                          </button>
                        </div>

                        {mountMode === "wall_track" && (
                          <div className="flex items-center gap-1">
                            {([90, 120, 150, 180, 200] as PillarHeightCm[]).map(
                              (h) => (
                                <button
                                  key={h}
                                  type="button"
                                  onClick={() => setPillarHeightCm(h)}
                                  className={`cursor-pointer flex-1 py-0.5 rounded-[5px] text-[10px] tabular-nums border ${
                                    pillarHeightCm === h
                                      ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                      : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7]"
                                  }`}
                                >
                                  {h}
                                </button>
                              )
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-1">
                          {BAY_PRESETS.map((bp) => {
                            const active =
                              bp.bays.length === wallBays.length &&
                              bp.bays.every(
                                (b, idx) => b.widthCm === wallBays[idx]?.widthCm
                              );
                            return (
                              <button
                                key={bp.id}
                                type="button"
                                onClick={() => {
                                  setWallBayLayout(bp.bays);
                                  setTargetBayIdx(0);
                                }}
                                className={`cursor-pointer py-1 px-1 rounded-[6px] text-[10px] border truncate ${
                                  active
                                    ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                    : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7]"
                                }`}
                              >
                                {bp.label.split(" · ")[1]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Primary Action Footer */}
        <div className="p-3.5 border-t border-[#D8D2C7] bg-[#F6F3EC] shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px] text-[#77766F] tabular-nums">
            <span>{totalPieces} pcs</span>
            <span title="Phase 1 Buy Now Total in USD">
              Phase 1: ${(phase1TotalUsd ?? totalPriceUsd).toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBomDrawerOpen(true)}
            className="cursor-pointer w-full py-2.5 px-4 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[12.5px] font-medium hover:bg-[#2A3B2F] transition-colors flex items-center justify-center gap-2"
          >
            <span>View BOM</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
