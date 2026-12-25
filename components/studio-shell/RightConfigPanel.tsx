"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShoppingBag,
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
  OBSTACLE_TEMPLATES,
  ROOM_SETUPS,
  type RoomObstacle,
} from "@/lib/sandbox";
import { AiSolverPanel } from "@/components/AiSolverPanel";
import { ProductIllustration } from "@/components/ProductIllustration";
import {
  computeBomSummary,
  useDeskStore,
  type BuilderStep,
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

function getWallModuleSkuAndName(mod: WallModule, sectionWidthCm: number) {
  const skuId =
    mod.type === "shelf"
      ? sectionWidthCm === 60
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
      subLabel: "Room Opening",
      dimensionsText: `${obs.widthCm} × ${obs.heightCm} cm`,
      materialLabel:
        obs.type === "outlet" ? "Recessed Outlet" : "Clearance Zone",
      materialHex: obs.type === "door" ? "#C7A47C" : "#DCE5E8",
      positionText: `X ${obs.xCm >= 0 ? `+${obs.xCm}` : obs.xCm}cm · Y ${obs.yCm}cm`,
      quantity: 1,
      compat: {
        status: "unconfirmed",
        label: "Clearance Check",
        reason:
          "Drag on the 3D wall or use the stage bar to keep uprights clear.",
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
      dimensionsText: `${deskLength} × ${deskDepthCm} × 3 cm`,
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
      subLabel: "Included Base Frame",
      dimensionsText: "180 × 64 × 72 cm",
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
    const section = wallBays[mod.bayIndex];
    const sectionW = section?.widthCm ?? 80;
    const { skuId, catItem } = getWallModuleSkuAndName(mod, sectionW);
    const finishId =
      mod.finishId ??
      (mod.type === "pegboard" ? deskFrameVariantId : deskTopVariantId);
    const variant = catItem ? getVariant(catItem, finishId) : undefined;
    const dims = catItem?.dimensionsCm;
    return {
      skuId,
      name: catItem?.editorialLabel ?? mod.type,
      subLabel: `Section ${mod.bayIndex + 1} (${sectionW}cm width)`,
      dimensionsText: dims ? `${sectionW} × ${dims.d} × ${dims.h} cm` : `${sectionW}cm`,
      materialLabel: variant?.enLabel ?? finishId,
      materialHex: variant?.colorHex ?? "#C9CDD1",
      positionText: `Section ${mod.bayIndex + 1} · Y ${mod.yCm}cm`,
      quantity: wallModules.filter(
        (m) =>
          getWallModuleSkuAndName(m, wallBays[m.bayIndex]?.widthCm ?? 80)
            .skuId === skuId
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
    const placed = placedItems.find(
      (p) => p.instanceId === selectedTarget.instanceId
    );
    if (!placed) return null;
    const item = catalogItemsBySku[placed.skuId];
    if (!item) return null;
    const variant = getVariant(item, placed.variantId);
    return {
      skuId: item.sku_id,
      name: item.editorialLabel,
      subLabel: item.isOwnedPlaceholder ? "Decor (Free)" : item.shortName,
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

const PALETTE_PRESETS: Array<{
  id: string;
  label: string;
  wood: WoodFinishId;
  metal: MetalFinishId;
  woodHex: string;
  metalHex: string;
}> = [
  {
    id: "walnut_black",
    label: "Walnut & Charcoal",
    wood: "walnut",
    metal: "matte_black",
    woodHex: "#805536",
    metalHex: "#282A27",
  },
  {
    id: "birch_silver",
    label: "Birch & Silver",
    wood: "birch",
    metal: "brushed_silver",
    woodHex: "#D4C1A5",
    metalHex: "#C9CDD1",
  },
  {
    id: "oak_black",
    label: "Oak & Charcoal",
    wood: "oak",
    metal: "matte_black",
    woodHex: "#C7A47C",
    metalHex: "#282A27",
  },
];

const SECTION_PRESETS: { id: string; label: string; bays: WallBaySpec[] }[] = [
  { id: "1sec", label: "80cm", bays: [{ widthCm: 80 }] },
  { id: "2sec", label: "80+60", bays: [{ widthCm: 80 }, { widthCm: 60 }] },
  {
    id: "3sec",
    label: "60+80+60",
    bays: [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
  },
];

const STEPS: Array<{ id: BuilderStep; num: string; label: string }> = [
  { id: 1, num: "1", label: "Space" },
  { id: 2, num: "2", label: "Customize" },
  { id: 3, num: "3", label: "Review & Buy" },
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
  const activeStep = useDeskStore((s) => s.activeStep);
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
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
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const roomPresetId = useDeskStore((s) => s.roomPresetId);

  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const setActiveStep = useDeskStore((s) => s.setActiveStep);
  const applyRoomSetup = useDeskStore((s) => s.applyRoomSetup);
  const applyPalettePreset = useDeskStore((s) => s.applyPalettePreset);
  const setWallWidthCm = useDeskStore((s) => s.setWallWidthCm);
  const setCeilingHeightCm = useDeskStore((s) => s.setCeilingHeightCm);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskDepthCm = useDeskStore((s) => s.setDeskDepthCm);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setMountMode = useDeskStore((s) => s.setMountMode);
  const setPillarHeightCm = useDeskStore((s) => s.setPillarHeightCm);
  const setWallBayLayout = useDeskStore((s) => s.setWallBayLayout);
  const setActiveBayIndex = useDeskStore((s) => s.setActiveBayIndex);
  const addWallBay = useDeskStore((s) => s.addWallBay);
  const removeWallBay = useDeskStore((s) => s.removeWallBay);
  const addWallModule = useDeskStore((s) => s.addWallModule);
  const addObstacle = useDeskStore((s) => s.addObstacle);
  const removeObstacle = useDeskStore((s) => s.removeObstacle);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setRoomPreset = useDeskStore((s) => s.setRoomPreset);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const loadDemoPreset = useDeskStore((s) => s.loadDemoPreset);

  const [advancedTrackOpen, setAdvancedTrackOpen] = useState(false);
  const [boxDetailsOpen, setBoxDetailsOpen] = useState(true);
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

  const bom = useMemo(
    () =>
      computeBomSummary({
        hasDesk,
        deskPhase,
        deskLength,
        deskDepthCm,
        deskTopVariantId,
        deskFrameVariantId,
        wallBays,
        wallModules,
        placedItems,
      }),
    [
      hasDesk,
      deskPhase,
      deskLength,
      deskDepthCm,
      deskTopVariantId,
      deskFrameVariantId,
      wallBays,
      wallModules,
      placedItems,
    ]
  );

  const activeWood =
    WOOD_SWATCHES.find((w) => w.id === deskTopVariantId) ?? WOOD_SWATCHES[0];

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

  const moduleTiles = [
    {
      type: "shelf" as const,
      skuId: "RND-SHF-80",
      label: "Wall Shelf",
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

  const effectiveSubtotal = phase1TotalUsd ?? totalPriceUsd;

  return (
    <aside
      aria-label="Configuration Panel"
      className="w-full lg:w-[296px] xl:w-[318px] shrink-0 lg:py-4 lg:pr-6 xl:pr-8 flex flex-col min-h-0"
    >
      <div className="rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] shadow-[0_14px_32px_-20px_rgba(40,42,39,0.18)] flex flex-col overflow-hidden h-full">
        {/* Header: either 1-2-3 Step Switcher (Build) or Mode Header (Ideas / Materials) */}
        {studioMode === "build" ? (
          <div className="px-3 pt-3 pb-2.5 border-b border-[#D8D2C7] bg-[#F6F3EC] shrink-0">
            <div
              role="tablist"
              aria-label="Build steps"
              className="grid grid-cols-3 gap-1 p-1 rounded-[9px] bg-[#EAE6DD]/80 border border-[#D8D2C7]/70"
            >
              {STEPS.map((st) => {
                const active = activeStep === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-builder-step={st.id}
                    onClick={() => setActiveStep(st.id)}
                    className={`cursor-pointer py-1.5 px-1.5 rounded-[7px] text-[10.5px] leading-tight transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
                      active
                        ? "bg-[#34483A] text-[#F6F3EC] font-medium shadow-2xs"
                        : "text-[#77766F] hover:text-[#282A27]"
                    }`}
                  >
                    <span className="tabular-nums opacity-85">{st.num}.</span>
                    <span>{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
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
          className="flex-1 overflow-y-auto editorial-scroll p-4 space-y-4"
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
                  Frame &amp; Track Metal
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

          {/* STEP 1: SPACE */}
          {studioMode === "build" && activeStep === 1 && (
            <div className="space-y-4">
              {/* Quick Curated & Creator Pick */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#282A27]">
                    Pick a Look
                  </span>
                  <span className="text-[10px] text-[#77766F]">
                    Creator &amp; Space
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROOM_SETUPS.map((setup) => {
                    const active = roomSetupId === setup.id;
                    return (
                      <button
                        key={setup.id}
                        type="button"
                        onClick={() => applyRoomSetup(setup.id)}
                        className={`cursor-pointer rounded-[8px] border p-2 text-left transition-colors ${
                          active
                            ? "border-[#34483A] bg-[#EAE6DD]/85"
                            : "border-[#D8D2C7] bg-[#F6F3EC] hover:border-[#71816E]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 min-h-[24px]">
                          <span className="text-[10.5px] leading-[1.2] font-medium text-[#282A27]">
                            {setup.name}
                          </span>
                          {setup.id === "gaming_work" && (
                            <span
                              className="mt-1 w-1.5 h-1.5 rounded-full bg-[#C77D5B] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="mt-0.5 text-[9.5px] text-[#77766F] tabular-nums truncate">
                          {setup.wallWidthCm}cm ·{" "}
                          {setup.referencePriceUsd > 0
                            ? `$${setup.referencePriceUsd.toLocaleString()}`
                            : "Empty"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Wall Width & Ceiling Height */}
              <section className="space-y-2.5">
                <div className="text-[12.5px] font-semibold text-[#282A27]">
                  Your Wall Size
                </div>
                <div className="space-y-2.5 rounded-[9px] border border-[#D8D2C7] bg-[#EAE6DD]/35 p-3">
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
                      onChange={(e) =>
                        setCeilingHeightCm(Number(e.target.value))
                      }
                      aria-label="Ceiling Height in cm"
                      className="w-full accent-[#34483A] cursor-pointer"
                    />
                  </label>
                </div>
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Desk Toggle & Span */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#282A27]">
                    Desk Station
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

                {hasDesk && (
                  <div className="space-y-2">
                    <div>
                      <div className="text-[10.5px] text-[#77766F] mb-1">
                        Desk Width (cm)
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {([120, 160, 180, 210, 220] as DeskSpanCm[]).map(
                          (len) => (
                            <button
                              key={len}
                              type="button"
                              onClick={() => setDeskLength(len)}
                              className={`cursor-pointer py-1 rounded-[7px] text-[11px] font-medium tabular-nums border transition-colors ${
                                deskLength === len
                                  ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                  : "bg-[#EAE6DD]/40 text-[#282A27] border-[#D8D2C7] hover:border-[#71816E]"
                              }`}
                            >
                              {len}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[10.5px] text-[#77766F] mb-1">
                        <span>Depth (cm)</span>
                        <span>
                          {deskDepthCm === 76
                            ? "Standard 76cm"
                            : deskDepthCm < 65
                              ? "Compact (<65cm)"
                              : "Custom"}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[60, 70, 76, 80].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDeskDepthCm(d)}
                            className={`cursor-pointer py-1 rounded-[7px] text-[11px] font-medium tabular-nums border transition-colors ${
                              deskDepthCm === d
                                ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                : "bg-[#EAE6DD]/40 text-[#282A27] border-[#D8D2C7] hover:border-[#71816E]"
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Room Openings (Doors & Windows) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#282A27]">
                    Doors &amp; Windows
                  </span>
                  <span className="text-[10px] text-[#77766F] tabular-nums">
                    {obstacles.length} placed
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {OBSTACLE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.type}
                      type="button"
                      onClick={() => addObstacle(tpl.type)}
                      className="cursor-pointer py-1.5 px-2 rounded-[7px] border border-[#D8D2C7] bg-[#EAE6DD]/40 hover:bg-[#EAE6DD] hover:border-[#71816E] text-[10.5px] font-medium text-[#282A27] flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3 h-3 text-[#34483A]" />
                      <span>{tpl.shortLabel}</span>
                    </button>
                  ))}
                </div>

                {obstacles.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {obstacles.map((obs) => (
                      <div
                        key={obs.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#EAE6DD]/45 text-[10.5px]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTarget({
                              type: "obstacle",
                              obstacleId: obs.id,
                            })
                          }
                          className="cursor-pointer min-w-0 flex-1 text-left truncate text-[#282A27] hover:underline tabular-nums"
                        >
                          {obs.label} · {obs.widthCm}cm ({obs.xCm >= 0 ? `+${obs.xCm}` : obs.xCm}cm)
                        </button>
                        <button
                          type="button"
                          onClick={() => removeObstacle(obs.id)}
                          aria-label={`Remove ${obs.label}`}
                          className="cursor-pointer p-0.5 text-[#77766F] hover:text-[#9B2C20]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* STEP 2: CUSTOMIZE */}
          {studioMode === "build" && activeStep === 2 && (
            <div className="space-y-4">
              {/* Read-only Selected Piece Summary */}
              {inspectorSummary && (
                <div
                  data-testid="contextual-inspector"
                  className="rounded-[10px] border border-[#34483A]/45 bg-[#EAE6DD]/80 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[12.5px] font-semibold text-[#282A27] leading-snug">
                        {inspectorSummary.name}
                      </h3>
                      <div className="text-[10.5px] text-[#77766F] mt-0.5">
                        {inspectorSummary.subLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedTarget(null)}
                      aria-label="Clear selection"
                      className="cursor-pointer p-1 rounded-[6px] bg-[#F6F3EC] border border-[#D8D2C7] text-[#77766F] hover:text-[#282A27] shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {inspectorSummary.compat.status === "incompatible" && (
                    <div className="rounded-[7px] border border-[#C77D5B]/55 bg-[#C77D5B]/15 px-2.5 py-1.5 text-[10px] text-[#8A3B1E] leading-snug">
                      {inspectorSummary.compat.reason}
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 rounded-[8px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 text-[10px]">
                    <div>
                      <dt className="text-[#77766F]">Dimensions</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5">
                        {inspectorSummary.dimensionsText}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77766F]">In Setup</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5">
                        {inspectorSummary.quantity}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#77766F]">Finish</dt>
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
                      <dt className="text-[#77766F]">Placement</dt>
                      <dd className="font-medium text-[#282A27] tabular-nums mt-0.5 truncate">
                        {inspectorSummary.positionText}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[10px] text-[#77766F]">
                    Drag directly in 3D to move, snap, or extend sections.
                  </p>
                </div>
              )}

              {/* Palette & Finishes */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#282A27]">
                    Color Palette
                  </span>
                  <button
                    type="button"
                    onClick={() => setStudioMode("materials")}
                    className="cursor-pointer text-[10.5px] text-[#34483A] hover:underline"
                  >
                    Room Backdrop
                  </button>
                </div>

                {/* 1-click Palette Presets */}
                <div className="grid grid-cols-3 gap-1.5">
                  {PALETTE_PRESETS.map((pal) => {
                    const active =
                      deskTopVariantId === pal.wood &&
                      deskFrameVariantId === pal.metal;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() =>
                          applyPalettePreset(pal.wood, pal.metal, pal.label)
                        }
                        className={`cursor-pointer p-1.5 rounded-[8px] border text-left transition-colors ${
                          active
                            ? "border-[#34483A] bg-[#EAE6DD]/85"
                            : "border-[#D8D2C7] bg-[#F6F3EC] hover:border-[#71816E]"
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: pal.woodHex }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: pal.metalHex }}
                          />
                        </div>
                        <div className="text-[9.5px] font-medium text-[#282A27] truncate">
                          {pal.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    {WOOD_SWATCHES.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        title={w.enName}
                        onClick={() => setDeskTopVariant(w.id)}
                        className={`cursor-pointer w-5.5 h-5.5 rounded-full border border-black/15 transition-all ${
                          deskTopVariantId === w.id
                            ? "ring-[1.5px] ring-offset-2 ring-offset-[#F6F3EC] ring-[#282A27]"
                            : "opacity-85 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: w.hex }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {METAL_SWATCHES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        title={m.label}
                        onClick={() => setDeskFrameVariant(m.id)}
                        className={`cursor-pointer w-5 h-5 rounded-full border border-black/20 transition-all ${
                          deskFrameVariantId === m.id
                            ? "ring-[1.5px] ring-offset-2 ring-offset-[#F6F3EC] ring-[#34483A]"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: m.hex }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStudioMode("materials")}
                  className="cursor-pointer w-full rounded-[9px] border border-[#D8D2C7] bg-[#EAE6DD]/65 hover:bg-[#EAE6DD] p-2.5 flex items-center gap-3 text-left transition-colors"
                >
                  <div
                    className="w-10 h-10 rounded-[6px] shrink-0 border border-black/10"
                    style={{
                      background: `repeating-linear-gradient(92deg, ${activeWood.hex} 0px, ${activeWood.hex} 5px, ${activeWood.grainHex} 6px)`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-semibold text-[#282A27] truncate">
                      {activeWood.enName}
                    </div>
                    <div className="text-[10px] text-[#77766F] truncate">
                      {activeWood.note}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#77766F] shrink-0" />
                </button>
              </section>

              <div className="h-px bg-[#D8D2C7]" />

              {/* Quick Add Modules & Section Management */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#282A27]">
                    Add Wall Modules
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdvancedTrackOpen((o) => !o)}
                    className="cursor-pointer inline-flex items-center gap-1 text-[10.5px] text-[#77766F] hover:text-[#282A27]"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Mounting</span>
                  </button>
                </div>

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
                        onClick={() => addWallModule(activeBayIndex, tile.type)}
                        title={`Add ${tile.label} to Section ${activeBayIndex + 1}`}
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

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => addWallBay(60)}
                    className="cursor-pointer flex-1 py-1 px-2 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[10.5px] font-medium text-[#282A27] hover:border-[#34483A] inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-[#34483A]" />
                    <span>+60cm Section</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addWallBay(80)}
                    className="cursor-pointer flex-1 py-1 px-2 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[10.5px] font-medium text-[#282A27] hover:border-[#34483A] inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-[#34483A]" />
                    <span>+80cm Section</span>
                  </button>
                  {wallBays.length > 0 && (
                    <button
                      type="button"
                      onClick={() => removeWallBay()}
                      title="Remove last section"
                      className="cursor-pointer p-1 rounded-[6px] border border-[#D8D2C7] bg-[#F6F3EC] text-[#77766F] hover:text-[#9B2C20] hover:border-[#B93829]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {wallBays.length > 0 && (
                  <div className="text-[10px] text-[#77766F]">
                    Active column:{" "}
                    <span className="font-medium text-[#282A27]">
                      Section {activeBayIndex + 1} ({wallBays[activeBayIndex]?.widthCm ?? 80}cm)
                    </span>{" "}
                    · click any module or drag onto edges
                  </div>
                )}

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
                        No-Drill Tension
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
                      {SECTION_PRESETS.map((sp) => {
                        const active =
                          sp.bays.length === wallBays.length &&
                          sp.bays.every(
                            (b, idx) => b.widthCm === wallBays[idx]?.widthCm
                          );
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              setWallBayLayout(sp.bays);
                              setActiveBayIndex(0);
                            }}
                            className={`cursor-pointer py-1 px-1 rounded-[6px] text-[10px] border truncate ${
                              active
                                ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A]"
                                : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7]"
                            }`}
                          >
                            {sp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* STEP 3: REVIEW & BUY */}
          {studioMode === "build" && activeStep === 3 && (
            <div className="space-y-3.5">
              {/* All Hardware Included Confidence Card */}
              <div className="rounded-[10px] border border-[#34483A]/35 bg-[#34483A]/8 p-3 space-y-1.5">
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#34483A] text-[#F6F3EC] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3" />
                  </span>
                  <div>
                    <div className="text-[12px] font-semibold text-[#282A27]">
                      Your Custom Setup
                    </div>
                    <p className="text-[11px] text-[#34483A] leading-snug mt-0.5 font-medium">
                      All pillars, frames &amp; mounting hardware included
                    </p>
                  </div>
                </div>
              </div>

              {/* Price & Installments Card */}
              <div className="rounded-[10px] border border-[#D8D2C7] bg-[#EAE6DD]/45 p-3 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-[#77766F]">
                    Complete Build ({bom.cartQuantity}{" "}
                    {bom.cartQuantity === 1 ? "piece" : "pieces"})
                  </span>
                  <span className="text-[20px] font-semibold text-[#282A27] tabular-nums">
                    ${bom.phase1TotalUsd.toLocaleString()}
                  </span>
                </div>
                <div className="text-[10.5px] text-[#77766F] tabular-nums">
                  Or 4 interest-free payments of{" "}
                  <span className="font-medium text-[#282A27]">
                    ${Math.max(0, Math.ceil(bom.phase1TotalUsd / 4)).toLocaleString()}
                  </span>
                </div>
                {bom.phase2TotalUsd > 0 && (
                  <div className="text-[10px] text-[#71816E] tabular-nums">
                    +${bom.phase2TotalUsd.toLocaleString()} saved for later in Cart
                  </div>
                )}
              </div>

              {/* Expandable What's in the Box */}
              <div className="rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBoxDetailsOpen((o) => !o)}
                  className="cursor-pointer w-full px-3 py-2.5 flex items-center justify-between text-left text-[11.5px] font-medium text-[#282A27] hover:bg-[#EAE6DD]/40"
                >
                  <span>What&apos;s Included ({bom.phase1Lines.length} lines)</span>
                  {boxDetailsOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[#77766F]" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#77766F]" />
                  )}
                </button>
                {boxDetailsOpen && (
                  <div className="px-3 pb-3 pt-1 border-t border-[#D8D2C7]/70 space-y-2">
                    {bom.phase1Lines.length === 0 ? (
                      <div className="text-[11px] text-[#77766F] py-2">
                        Add shelves, cabinets, or a desk to build your kit.
                      </div>
                    ) : (
                      bom.phase1Lines.map((line) => (
                        <div
                          key={line.key}
                          className="flex items-start justify-between gap-2 text-[10.5px]"
                        >
                          <div className="min-w-0 flex items-start gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0 mt-1"
                              style={{ backgroundColor: line.colorHex }}
                            />
                            <div className="min-w-0">
                              <div className="text-[#282A27] font-medium truncate">
                                {line.name} ×{line.quantity}
                              </div>
                              <div className="text-[9.5px] text-[#77766F] truncate">
                                {line.variantLabel}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-medium text-[#282A27] tabular-nums">
                            ${line.subtotalUsd.toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}

                    {bom.lifePropLines.length > 0 && (
                      <div className="pt-1.5 border-t border-[#D8D2C7]/60 flex items-center justify-between text-[10px] text-[#71816E]">
                        <span>
                          Decor Props ({bom.lifePropLines.length} reference)
                        </span>
                        <span>$0 Free</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setBomDrawerOpen(true)}
                className="cursor-pointer w-full py-1.5 px-3 rounded-[8px] border border-[#D8D2C7] bg-[#EAE6DD]/50 text-[11px] font-medium text-[#282A27] hover:border-[#34483A] transition-colors"
              >
                Edit Quantities &amp; Save for Later
              </button>
            </div>
          )}
        </div>

        {/* Primary Action Footer */}
        <div className="p-3.5 border-t border-[#D8D2C7] bg-[#F6F3EC] shrink-0 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] text-[#77766F] tabular-nums">
            <span>
              {totalPieces} {totalPieces === 1 ? "item" : "items"} in cart
            </span>
            <span>Subtotal: ${effectiveSubtotal.toLocaleString()}</span>
          </div>

          {studioMode === "build" && activeStep === 1 && (
            <button
              type="button"
              onClick={() => setActiveStep(2)}
              className="cursor-pointer w-full py-2.5 px-4 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[12.5px] font-medium hover:bg-[#2A3B2F] transition-colors flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <span>Next: Customize</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {studioMode === "build" && activeStep === 2 && (
            <button
              type="button"
              onClick={() => setActiveStep(3)}
              className="cursor-pointer w-full py-2.5 px-4 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[12.5px] font-medium hover:bg-[#2A3B2F] transition-colors flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <span>
                Review &amp; Buy · ${effectiveSubtotal.toLocaleString()}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {(studioMode !== "build" || activeStep === 3) && (
            <div className="space-y-1.5">
              <a
                href={bom.shopifyCartUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={bom.phase1Lines.length === 0}
                className={`w-full py-2.5 px-4 rounded-[8px] text-[12.5px] font-medium inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] ${
                  bom.phase1Lines.length === 0
                    ? "bg-[#77766F]/40 text-[#F6F3EC] pointer-events-none"
                    : "bg-[#34483A] text-[#F6F3EC] hover:bg-[#2A3B2F]"
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#D4C1A5]" />
                <span>
                  Add to Cart · ${effectiveSubtotal.toLocaleString()}
                </span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>

              <button
                type="button"
                onClick={() => requestPosterCapture()}
                className="cursor-pointer w-full py-1.5 px-3 rounded-[8px] border border-[#D8D2C7] bg-[#EAE6DD]/50 text-[11px] font-medium text-[#282A27] hover:border-[#34483A] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3 h-3 text-[#34483A]" />
                <span>Save &amp; Share Setup</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
