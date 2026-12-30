"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { playSnapSound, setAudioMuted } from "@/lib/audio";
import { catalogItemsBySku, getRoomPreset } from "@/lib/catalog";
import {
  buildShopifyCartUrl,
  clampCeilingHeightCm,
  clampModuleYCm,
  clampWallWidthCm,
  computeBayBoundsCm,
  decodeSandboxConfig,
  detectRoomCollisions,
  encodeSandboxConfig,
  getHostSurfaceYCm,
  OBSTACLE_TEMPLATES,
  ROOM_SETUPS,
  snap5Cm,
  type RoomObstacle,
  type SerializedSandboxPayload,
} from "@/lib/sandbox";
import {
  needs80cmSection,
} from "@/lib/compatibility";
import {
  buildingDragState,
  checkSurfacePropOverlapCm,
  compactEmptyWallBays,
  findAvailableModuleYInBay,
  isPegboardAccessorySku,
  realignShelfItemsToBays,
  type DragSession3D,
} from "@/lib/building/snapEngine3D";
import { computeSnapPosition } from "@/lib/snapping";
import {
  captureStructuralSnapshot,
  MAX_HISTORY_STEPS,
  pushSnapshotToHistory,
  sanitizeSelectedTarget,
  type StructuralSnapshot,
} from "@/store/historySlice";
import type {
  AiRecommendationOption,
  DeskSpanCm,
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
  WallModuleType,
} from "@/lib/supply-chain";
import type {
  BuyPhase,
  DockTabId,
  MetalFinishId,
  RoomObstacleType,
  RoomPreset,
  RoomSetupId,
  WoodFinishId,
} from "@/types/catalog";

export interface PlacedItem {
  instanceId: string;
  skuId: string;
  variantId: string;
  x: number;
  y: number;
  xCm: number;
  zCm: number;
  yCm?: number;
  mountZone?: "desktop" | "shelf" | "pegboard" | "floor";
  wallModuleId?: string;
  rotationDeg?: number;
  buyPhase?: BuyPhase;
  zIndex: number;
  scale: number;
  snappedTarget?: string;
}

export type SelectedTarget =
  | { type: "instance"; instanceId: string }
  | { type: "wall_module"; moduleId: string }
  | { type: "obstacle"; obstacleId: string }
  | { type: "desk_top" }
  | { type: "desk_frame" }
  | null;

export type StudioMode = "build" | "ai_design" | "materials";
export type CameraPreset = "hero" | "front" | "top" | "detail" | "wide";
export type OrbitTool = "rotate" | "pan";
export type BuilderStep = 1 | 2 | 3;

interface DeskGameStoreState {
  activeStep: BuilderStep;
  activeCreatorPresetId: string;
  sceneMode: "room" | "desk";
  studioMode: StudioMode;
  viewDimension: "3d" | "2d";
  searchQuery: string;
  cameraPreset: CameraPreset;
  cameraActionSeq: number;
  orbitTool: OrbitTool;
  showEditGrid: boolean;
  explodedView: boolean;
  dragPreview: { skuId: string; normX: number; normY: number } | null;
  pendingDragPlacement: {
    skuId: string;
    clientX: number;
    clientY: number;
  } | null;
  dragSession: DragSession3D | null;
  lastPlacedTarget: { id: string; at: number } | null;
  past: StructuralSnapshot[];
  future: StructuralSnapshot[];
  zoomRequest: { seq: number; factor: number } | null;
  showRulers: boolean;
  lampOn: boolean;
  isZooming: boolean;
  soundMuted: boolean;
  leadEmail: string;
  leadModalIntent: "reserve_first_batch" | "save_email_design" | null;
  setLeadModalIntent: (
    intent: "reserve_first_batch" | "save_email_design" | null
  ) => void;

  roomSetupId: RoomSetupId;
  wallWidthCm: number;
  ceilingHeightCm: number;
  roomPresetId: RoomPreset["id"];
  customRoomImageUrl: string | null;
  customWallHex: string | null;
  customWallIsDark: boolean;

  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskDepthCm: number;
  deskOffsetXCm: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  deskPhase: BuyPhase;
  onboardingOpen: boolean;

  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  obstacles: RoomObstacle[];

  placedItems: PlacedItem[];
  nextZIndex: number;
  selectedTarget: SelectedTarget;
  activeDockTab: DockTabId;
  activeBayIndex: number;

  lastDroppedInstanceId: string | null;
  statusToast: string | null;

  bomDrawerOpen: boolean;
  posterModalOpen: boolean;
  panelOpen: boolean;
  posterSnapshotDataUrl: string | null;
  captureRequestedAt: number;

  setSceneMode: (mode: "room" | "desk") => void;
  setActiveStep: (step: BuilderStep) => void;
  applyPalettePreset: (
    wood: WoodFinishId,
    metal: MetalFinishId,
    label?: string,
    moduleOverride?: WoodFinishId | MetalFinishId | "warm_white",
    pegboardOverride?: WoodFinishId | MetalFinishId | "warm_white"
  ) => void;
  setActiveBayIndex: (bayIndex: number) => void;
  setStudioMode: (mode: StudioMode) => void;
  setViewDimension: (dim: "3d" | "2d") => void;
  toggleViewDimension: () => void;
  setSearchQuery: (q: string) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  resetCameraView: () => void;
  setOrbitTool: (tool: OrbitTool) => void;
  setShowEditGrid: (show: boolean) => void;
  setExplodedView: (exploded: boolean) => void;
  toggleExplodedView: () => void;
  setDragPreview: (preview: { skuId: string; normX: number; normY: number } | null) => void;
  setPendingDragPlacement: (
    placement: { skuId: string; clientX: number; clientY: number } | null
  ) => void;
  setDragSession: (session: DragSession3D | null) => void;
  commitDragSession3D: () => boolean;
  tapToPlaceSku: string | null;
  startTapToPlace: (skuId: string) => void;
  cancelTapToPlace: () => void;
  placeFromTapSpot: (session: DragSession3D) => boolean;
  rotatePlacedItem: (instanceId: string, deltaDeg: number) => void;
  undo: () => void;
  redo: () => void;
  setStatusToast: (msg: string | null) => void;
  triggerCameraZoom: (factor: number) => void;
  setDeskDepthCm: (depthCm: number) => void;
  setShowRulers: (show: boolean) => void;
  setLampOn: (on: boolean) => void;
  setIsZooming: (zooming: boolean) => void;
  toggleSoundMuted: () => void;
  setLeadEmail: (email: string) => void;

  // Room dimensions, setup & backdrop controls
  setRoomPreset: (id: RoomPreset["id"]) => void;
  setCustomRoomPhoto: (dataUrl: string, wallHex: string, isDark: boolean) => void;
  clearCustomRoomPhoto: () => void;
  setWallWidthCm: (widthCm: number) => void;
  setCeilingHeightCm: (heightCm: number) => void;
  setHasDesk: (hasDesk: boolean) => void;
  setDeskOffsetXCm: (offsetCm: number, opts?: { discrete?: boolean }) => void;
  setDeskPhase: (phase: BuyPhase) => void;
  applyRoomSetup: (setupId: RoomSetupId) => void;
  applyOnboardingChoice: (
    setupId: RoomSetupId,
    referenceDeskWidthCm: number,
    woodFinish: WoodFinishId,
    metalFinish?: MetalFinishId
  ) => void;
  setOnboardingOpen: (open: boolean) => void;

  // Desk & base actions
  setDeskLength: (length: DeskSpanCm) => void;
  setDeskTopVariant: (variantId: WoodFinishId) => void;
  setDeskFrameVariant: (variantId: MetalFinishId) => void;

  // Wall track & modular bay actions
  setMountMode: (mode: MountMode) => void;
  setPillarHeightCm: (heightCm: PillarHeightCm) => void;
  setWallBayLayout: (bays: WallBaySpec[]) => void;
  addWallBay: (widthCm?: 60 | 80) => boolean;
  removeWallBay: (bayIndex?: number) => void;
  addWallModule: (bayIndex: number, type: WallModuleType, explicitYCm?: number) => void;
  moveWallModuleY: (moduleId: string, deltaCm: number, opts?: { discrete?: boolean }) => void;
  setWallModulePos: (moduleId: string, bayIndex: number, yCm: number, opts?: { discrete?: boolean }) => void;
  toggleWallModuleOpen: (moduleId: string) => void;
  updateWallModuleFinish: (
    moduleId: string,
    finishId: WoodFinishId | MetalFinishId | "warm_white"
  ) => void;
  setWallModulePhase: (moduleId: string | string[], phase: BuyPhase) => void;
  setWallModulesPhase: (moduleIds: string[], phase: BuyPhase) => void;
  setWallModuleWidth: (moduleId: string, widthCm: 60 | 80) => boolean;
  setWallModuleDepth: (moduleId: string, depthCm: 20 | 30) => void;
  duplicateWallModule: (moduleId: string) => void;
  removeWallModule: (moduleId: string) => void;

  // Room architectural elements (door / window / bay_window / outlet)
  addObstacle: (
    type: RoomObstacleType,
    overrideXCm?: number,
    overrideYCm?: number
  ) => string;
  updateObstacle: (id: string, patch: Partial<RoomObstacle>, opts?: { discrete?: boolean }) => void;
  removeObstacle: (id: string) => void;

  // Desktop / shelf props & pegboard items
  addPlacedItemAt: (
    skuId: string,
    rawX: number,
    rawY: number,
    overrideXCm?: number,
    overrideZCm?: number,
    extra?: {
      yCm?: number;
      mountZone?: PlacedItem["mountZone"];
      wallModuleId?: string;
      snappedTarget?: string;
    }
  ) => string | null;
  quickAddPlacedItem: (skuId: string) => string | null;
  updatePlacedItemPosition: (
    instanceId: string,
    x: number,
    y: number,
    snappedTarget?: string
  ) => void;
  updatePlacedItem3D: (instanceId: string, xCm: number, zCm: number) => void;
  updatePlacedItemVariant: (instanceId: string, variantId: string) => void;
  setPlacedItemPhase: (instanceId: string | string[], phase: BuyPhase) => void;
  setPlacedItemMount: (
    instanceId: string,
    patch: { xCm?: number; zCm?: number; yCm?: number; mountZone?: PlacedItem["mountZone"]; wallModuleId?: string },
    opts?: { discrete?: boolean }
  ) => void;
  duplicatePlacedItem: (instanceId: string) => void;
  removePlacedItem: (instanceId: string) => void;
  bringToFront: (instanceId: string) => void;

  // AI solver, setups, URL ?cfg=... serialization & JSON import/export
  applyAiRecommendation: (opt: AiRecommendationOption) => void;
  loadDemoPreset: () => void;
  clearPlacedItems: () => void;
  exportConfigJson: () => string;
  importConfigJson: (raw: string) => boolean;
  getShareConfigToken: () => string;
  hydrateFromQuery: (cfgToken: string) => boolean;

  // UI controls & modal capture
  setSelectedTarget: (target: SelectedTarget) => void;
  setActiveDockTab: (tab: DockTabId) => void;
  setBomDrawerOpen: (open: boolean) => void;
  setPosterModalOpen: (open: boolean) => void;
  setPanelOpen: (open: boolean) => void;
  requestPosterCapture: () => void;
  completePosterCapture: (dataUrl: string | null) => void;
  setPosterSnapshotDataUrl: (dataUrl: string | null) => void;
  clearStatusToast: () => void;
}

let instanceSeq = 100;
function makeInstanceId(prefix: string) {
  instanceSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${instanceSeq}`;
}

function deskSpanToLegacyWidth(d: DeskSpanCm): 210 | 220 {
  return d >= 220 ? 220 : 210;
}

function buildInitialSetupState(setupId: RoomSetupId = "minimal_work") {
  const setup =
    ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
  const wallModules: WallModule[] = setup.wallModules.map((m) => ({ ...m }));
  const moduleIdMap = new Map<string, string>();
  wallModules.forEach((m, idx) => {
    const freshId = `setup-${setup.id}-wm-${idx + 1}`;
    moduleIdMap.set(m.id, freshId);
    m.id = freshId;
  });

  const placedItems: PlacedItem[] = setup.placedItems.map((p, idx) => ({
    instanceId: `setup-${setup.id}-it-${idx + 1}`,
    skuId: p.skuId,
    variantId: p.variantId,
    x: 50 + (p.xCm / Math.max(120, setup.deskLength)) * 70,
    y: p.mountZone === "shelf" ? 42 : 65.5,
    xCm: p.xCm,
    zCm: p.zCm,
    yCm: p.yCm,
    mountZone: p.mountZone ?? "desktop",
    wallModuleId: p.wallModuleId ? moduleIdMap.get(p.wallModuleId) ?? p.wallModuleId : undefined,
    buyPhase: p.buyPhase ?? "phase_1",
    zIndex: 25 + idx,
    scale: 1,
    snappedTarget:
      p.mountZone === "shelf" ? "Snapped to shelf" : "Snapped to desktop",
  }));

  return {
    roomSetupId: setup.id,
    wallWidthCm: setup.wallWidthCm,
    ceilingHeightCm: setup.ceilingHeightCm,
    roomPresetId: setup.roomPresetId,
    customRoomImageUrl: null as string | null,
    customWallHex: null as string | null,
    customWallIsDark: Boolean(getRoomPreset(setup.roomPresetId).isDarkWall),
    hasDesk: setup.hasDesk,
    deskLength: setup.deskLength,
    deskDepthCm: setup.deskDepthCm,
    deskOffsetXCm: setup.deskOffsetXCm ?? 0,
    deskTopVariantId: setup.deskTopVariantId,
    deskFrameVariantId: setup.deskFrameVariantId,
    deskPhase: "phase_1" as BuyPhase,
    mountMode: setup.mountMode,
    pillarHeightCm: setup.pillarHeightCm,
    wallBays: setup.wallBays.map((b) => ({ ...b })),
    wallModules,
    obstacles: setup.obstacles.map((o) => ({ ...o })),
    placedItems,
  };
}

const DEFAULT_SETUP = buildInitialSetupState("minimal_work");

let lastHistoryCoalesce: { key: string; at: number } | null = null;

function withHistory(
  state: DeskGameStoreState,
  coalesceKey?: string
): { past: StructuralSnapshot[]; future: StructuralSnapshot[] } {
  const now = Date.now();
  if (
    coalesceKey &&
    lastHistoryCoalesce &&
    lastHistoryCoalesce.key === coalesceKey &&
    now - lastHistoryCoalesce.at < 450
  ) {
    lastHistoryCoalesce.at = now;
    return { past: state.past, future: [] };
  }
  lastHistoryCoalesce = coalesceKey ? { key: coalesceKey, at: now } : null;
  return {
    past: pushSnapshotToHistory(state.past, state),
    future: [],
  };
}

/**
 * Realign props attached to host modules and compact specified empty section indices
 * (or all empty sections when onlyEmptyIndices is omitted).
 */
function realignAndCompactBays(params: {
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  placedItems: PlacedItem[];
  oldWallBays: WallBaySpec[];
  oldWallModules: WallModule[];
  onlyEmptyIndices?: number[];
  clearAllWhenNoModules?: boolean;
}) {
  const result = compactEmptyWallBays(params);
  if (
    params.clearAllWhenNoModules &&
    result.wallModules.length === 0 &&
    result.wallBays.length > 0
  ) {
    return {
      ...result,
      wallBays: [],
      removedCount: result.wallBays.length,
      removedIndices: result.wallBays.map((_, i) => i),
    };
  }
  return result;
}

/**
 * Safely relocate items whose host module was removed onto remaining shelves or desktop.
 * Any items that truly have no surface are removed together with the host and counted.
 */
function relocateDetachedItems(params: {
  placedItems: PlacedItem[];
  removedModuleIds: Set<string>;
  nextModules: WallModule[];
  nextBays: WallBaySpec[];
  hasDesk: boolean;
  deskLength: number;
  deskDepthCm: number;
}): { placedItems: PlacedItem[]; droppedCount: number } {
  const {
    placedItems,
    removedModuleIds,
    nextModules,
    nextBays,
    hasDesk,
    deskLength,
    deskDepthCm,
  } = params;

  const { bays } = computeBayBoundsCm(nextBays);
  const hosts = nextModules.filter(
    (m) => m.type === "shelf" || m.type === "drawer_cabinet"
  );
  let cursor = 0;
  let droppedCount = 0;
  const result: PlacedItem[] = [];

  for (const it of placedItems) {
    const needsDetach =
      (it.wallModuleId && removedModuleIds.has(it.wallModuleId)) ||
      (it.wallModuleId &&
        (it.mountZone === "shelf" || it.mountZone === "pegboard") &&
        !nextModules.some((m) => m.id === it.wallModuleId));

    if (!needsDetach) {
      result.push(it);
      continue;
    }

    const cat = catalogItemsBySku[it.skuId];
    const wCm = cat?.dimensionsCm.w ?? 20;
    const dCm = cat?.dimensionsCm.d ?? 18;

    // Try remaining shelves first
    let placed = false;
    for (let k = 0; k < hosts.length * 12 && !placed; k++) {
      const host = hosts[(cursor + k) % Math.max(1, hosts.length)];
      if (!host || hosts.length === 0) break;
      const bay = bays[host.bayIndex];
      if (!bay) continue;
      const margin = Math.max(9, wCm / 2);
      const span = Math.max(0, bay.widthCm - margin * 2);
      if (wCm > bay.widthCm - 4) continue;
      const offsets = [0, -0.35, 0.35, -0.7, 0.7, -1, 1];
      const frac = offsets[Math.floor(k / hosts.length) % offsets.length];
      const cx = snap5Cm(bay.centerCm + (span / 2) * frac);
      const ov = checkSurfacePropOverlapCm({
        candidateXCm: cx,
        candidateZCm: -28,
        candidateWidthCm: wCm,
        candidateDepthCm: dCm,
        candidateSkuId: it.skuId,
        mountZone: "shelf",
        hostWallModuleId: host.id,
        placedItems: result,
      });
      if (ov.overlaps) continue;
      cursor += 1;
      result.push({
        ...it,
        xCm: Math.max(bay.leftCm + margin, Math.min(bay.rightCm - margin, cx)),
        mountZone: "shelf",
        wallModuleId: host.id,
        yCm: getHostSurfaceYCm(host),
      });
      placed = true;
    }
    if (placed) continue;

    // Try desktop if present
    if (hasDesk) {
      for (let off = 0; off <= deskLength; off += 15) {
        for (const sign of off === 0 ? [1] : [-1, 1]) {
          const halfSpan = Math.max(10, deskLength / 2 - wCm / 2 - 2);
          const cx = Math.max(-halfSpan, Math.min(halfSpan, snap5Cm(it.xCm + sign * off)));
          const cz = Math.max(-deskDepthCm / 2 + 8, Math.min(deskDepthCm / 2 - 8, it.zCm || -15));
          const ov = checkSurfacePropOverlapCm({
            candidateXCm: cx,
            candidateZCm: cz,
            candidateWidthCm: wCm,
            candidateDepthCm: dCm,
            candidateSkuId: it.skuId,
            mountZone: "desktop",
            placedItems: result,
          });
          if (ov.overlaps) continue;
          result.push({
            ...it,
            xCm: cx,
            zCm: cz,
            mountZone: "desktop",
            wallModuleId: undefined,
            yCm: undefined,
          });
          placed = true;
          break;
        }
        if (placed) break;
      }
    }

    if (!placed) {
      droppedCount += 1;
    }
  }

  return { placedItems: result, droppedCount };
}

export const useDeskStore = create<DeskGameStoreState>()(
  persist(
    (set, get) => ({
      activeStep: 1,
      activeCreatorPresetId: "minimal_work",
      sceneMode: "desk",
      studioMode: "build",
      viewDimension: "3d",
      searchQuery: "",
      cameraPreset: "hero",
      cameraActionSeq: 0,
      orbitTool: "rotate",
      showEditGrid: false,
      explodedView: false,
      dragPreview: null,
      pendingDragPlacement: null,
      dragSession: null,
      tapToPlaceSku: null,
      lastPlacedTarget: null,
      past: [],
      future: [],
      zoomRequest: null,
      showRulers: true,
      lampOn: true,
      isZooming: false,
      soundMuted: false,
      leadEmail: "",
      leadModalIntent: null,
      setLeadModalIntent: (intent) => set({ leadModalIntent: intent }),

      ...DEFAULT_SETUP,
      onboardingOpen: false,

      nextZIndex: 60,
      selectedTarget: null,
      activeDockTab: "shelves_boards",
      activeBayIndex: 0,

      lastDroppedInstanceId: null,
      statusToast: null,

      bomDrawerOpen: false,
      posterModalOpen: false,
      panelOpen: true,
      posterSnapshotDataUrl: null,
      captureRequestedAt: 0,

      setSceneMode: (mode) => set({ sceneMode: mode, selectedTarget: null }),
      setActiveStep: (step) => set({ activeStep: step }),
      applyPalettePreset: (wood, metal, label, moduleOverride, pegboardOverride) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          deskTopVariantId: wood,
          deskFrameVariantId: metal,
          wallModules: state.wallModules.map((m) => ({
            ...m,
            finishId:
              m.type === "pegboard"
                ? (pegboardOverride ?? metal)
                : m.type === "rail_bar"
                  ? metal
                  : (moduleOverride ?? wood),
          })),
          placedItems: state.placedItems.map((p) =>
            p.skuId === "RND-RSR-120" ? { ...p, variantId: wood } : p
          ),
          statusToast: label ? `Finish applied: ${label}` : "Updated finishes",
        }));
      },
      setActiveBayIndex: (bayIndex) =>
        set((state) => ({
          activeBayIndex: Math.max(0, Math.min(Math.max(0, state.wallBays.length - 1), bayIndex)),
        })),
      setStudioMode: (mode) => set({ studioMode: mode }),
      setViewDimension: (dim) =>
        set(dim === "2d" ? { viewDimension: dim, tapToPlaceSku: null } : { viewDimension: dim }),
      toggleViewDimension: () =>
        set((state) =>
          state.viewDimension === "3d"
            ? { viewDimension: "2d", tapToPlaceSku: null }
            : { viewDimension: "3d" }
        ),
      setSearchQuery: (q) => set({ searchQuery: q }),
      setCameraPreset: (preset) =>
        set((state) => ({
          cameraPreset: preset,
          cameraActionSeq: state.cameraActionSeq + 1,
        })),
      resetCameraView: () =>
        set((state) => ({
          cameraPreset: "hero",
          cameraActionSeq: state.cameraActionSeq + 1,
        })),
      setOrbitTool: (tool) => set({ orbitTool: tool }),
      setShowEditGrid: (show) => set({ showEditGrid: show }),
      setExplodedView: (exploded) =>
        set({
          explodedView: exploded,
          statusToast: exploded
            ? "Exploded view · Structural separation preview"
            : null,
        }),
      toggleExplodedView: () =>
        set((state) => {
          const next = !state.explodedView;
          return {
            explodedView: next,
            statusToast: next
              ? "Exploded view · Structural separation preview"
              : null,
          };
        }),
      setDragPreview: (preview) => set({ dragPreview: preview }),
      setPendingDragPlacement: (placement) =>
        set({ pendingDragPlacement: placement }),
      setDragSession: (session) => set({ dragSession: session }),
      undo: () =>
        set((state) => {
          if (state.past.length === 0) return state;
          const prevSnap = state.past[state.past.length - 1];
          const nextPast = state.past.slice(0, -1);
          const currentSnap = captureStructuralSnapshot(state);
          const nextFuture = [currentSnap, ...state.future].slice(
            0,
            MAX_HISTORY_STEPS
          );
          lastHistoryCoalesce = null;
          playSnapSound("snap");
          return {
            ...prevSnap,
            past: nextPast,
            future: nextFuture,
            dragSession: null,
            pendingDragPlacement: null,
            tapToPlaceSku: null,
            selectedTarget: sanitizeSelectedTarget(state.selectedTarget, prevSnap),
            statusToast: "Undid last change",
          };
        }),
      redo: () =>
        set((state) => {
          if (state.future.length === 0) return state;
          const nextSnap = state.future[0];
          const nextFuture = state.future.slice(1);
          const nextPast = pushSnapshotToHistory(state.past, state);
          lastHistoryCoalesce = null;
          playSnapSound("snap");
          return {
            ...nextSnap,
            past: nextPast,
            future: nextFuture,
            dragSession: null,
            pendingDragPlacement: null,
            tapToPlaceSku: null,
            selectedTarget: sanitizeSelectedTarget(state.selectedTarget, nextSnap),
            statusToast: "Redid change",
          };
        }),
      rotatePlacedItem: (instanceId, deltaDeg) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state, `rot:${instanceId}`),
          placedItems: state.placedItems.map((p) => {
            if (p.instanceId !== instanceId) return p;
            const nextDeg = (((p.rotationDeg ?? 0) + deltaDeg) % 360 + 360) % 360;
            return { ...p, rotationDeg: nextDeg };
          }),
        }));
      },
      commitDragSession3D: () => {
        const state = get();
        const session = state.dragSession;
        if (!session) return false;
        if (!session.isValid) {
          playSnapSound("warn");
          set({
            dragSession: null,
            pendingDragPlacement: null,
            statusToast: session.invalidReason ?? "Cannot place here",
          });
          return false;
        }

        // 1. Desk enablement or horizontal sliding on Y=0
        if (session.targetKind === "desk") {
          if (session.mode === "dragging_existing") {
            const nextOffX = session.snappedXCm;
            playSnapSound("place");
            set({
              ...withHistory(state),
              deskOffsetXCm: nextOffX,
              selectedTarget: { type: "desk_top" },
              dragSession: null,
              pendingDragPlacement: null,
              lastPlacedTarget: { id: "desk_top", at: Date.now() },
              statusToast: `Moved desk (${nextOffX >= 0 ? `+${nextOffX}` : nextOffX}cm)`,
            });
            return true;
          }
          const cat = catalogItemsBySku[session.sourceSkuId];
          const nextLength =
            cat?.category === "desk_top"
              ? ((cat.dimensionsCm.w >= 220
                  ? 220
                  : cat.dimensionsCm.w >= 210
                    ? 210
                    : cat.dimensionsCm.w >= 180
                      ? 180
                      : cat.dimensionsCm.w >= 160
                        ? 160
                        : 120) as DeskSpanCm)
              : state.deskLength;
          playSnapSound("place");
          set({
            ...withHistory(state),
            hasDesk: true,
            deskLength: nextLength,
            deskOffsetXCm: Math.max(
              -Math.max(0, (Math.max(state.wallWidthCm, nextLength) - nextLength) / 2),
              Math.min(
                Math.max(0, (Math.max(state.wallWidthCm, nextLength) - nextLength) / 2),
                session.snappedXCm
              )
            ),
            wallWidthCm: Math.max(state.wallWidthCm, nextLength),
            selectedTarget: { type: "desk_top" },
            dragSession: null,
            pendingDragPlacement: null,
            lastPlacedTarget: { id: "desk_top", at: Date.now() },
            statusToast: `Desk enabled (${nextLength}cm)`,
          });
          return true;
        }

        // 2. Room obstacle (new or moved)
        if (session.targetKind === "obstacle" && session.obstacleType) {
          if (session.mode === "dragging_existing" && session.draggingTargetId) {
            const obsId = session.draggingTargetId;
            playSnapSound("place");
            set((prev) => {
              const nextObstacles = prev.obstacles.map((o) => {
                if (o.id !== obsId) return o;
                const nextH = o.heightCm;
                const maxX = Math.max(0, prev.wallWidthCm / 2 - o.widthCm / 2);
                return {
                  ...o,
                  xCm: Math.max(-maxX, Math.min(maxX, session.snappedXCm)),
                  yCm:
                    o.type === "door"
                      ? 0
                      : Math.max(
                          0,
                          Math.min(prev.ceilingHeightCm - nextH, session.snappedYCm ?? o.yCm)
                        ),
                };
              });
              return {
                ...withHistory(prev),
                obstacles: nextObstacles,
                selectedTarget: { type: "obstacle", obstacleId: obsId },
                dragSession: null,
                pendingDragPlacement: null,
                lastPlacedTarget: { id: obsId, at: Date.now() },
                statusToast: session.targetLabel ?? "Moved room opening",
              };
            });
          } else {
            const newObsId = get().addObstacle(
              session.obstacleType,
              session.snappedXCm,
              session.snappedYCm ?? 0
            );
            set({
              dragSession: null,
              pendingDragPlacement: null,
              lastPlacedTarget: { id: newObsId, at: Date.now() },
            });
          }
          return true;
        }

        // 3. Wall Module (new or moved, with auto-extend / widen pillars)
        if (session.targetKind === "wall_module" && session.wallModuleType) {
          // Use exact candidate bays computed during ghost preview so preview === commit
          const candidateBays: WallBaySpec[] =
            session.candidateWallBays && session.candidateWallBays.length > 0
              ? session.candidateWallBays.map((b) => ({ ...b }))
              : session.willAutoExtendBay === "left"
                ? [
                    { widthCm: session.snappedWidthCm === 60 ? 60 : 80 },
                    ...state.wallBays.map((b) => ({ ...b })),
                  ]
                : session.willAutoExtendBay === "right"
                  ? [
                      ...state.wallBays.map((b) => ({ ...b })),
                      { widthCm: session.snappedWidthCm === 60 ? 60 : 80 },
                    ]
                  : state.wallBays.map((b) => ({ ...b }));

          const leftShift =
            state.wallBays.length > 0 && session.willAutoExtendBay === "left"
              ? 1
              : 0;
          const targetBayIdx = Math.max(
            0,
            Math.min(candidateBays.length - 1, session.snappedBayIndex ?? 0)
          );
          const targetY = session.snappedYCm ?? 150;

          let targetModId = session.draggingTargetId ?? "";
          let sourceOldBayIdx: number | null = null;
          let nextModules: WallModule[];

          if (session.mode === "dragging_existing" && session.draggingTargetId) {
            const existing = state.wallModules.find(
              (m) => m.id === session.draggingTargetId
            );
            sourceOldBayIdx = existing ? existing.bayIndex : null;
            nextModules = state.wallModules.map((m) =>
              m.id === session.draggingTargetId
                ? { ...m, bayIndex: targetBayIdx, yCm: targetY }
                : { ...m, bayIndex: m.bayIndex + leftShift }
            );
          } else {
            targetModId = makeInstanceId("wm");
            const newMod: WallModule = {
              id: targetModId,
              bayIndex: targetBayIdx,
              type: session.wallModuleType,
              yCm: targetY,
              ...(session.wallModuleType === "shelf"
                ? { depthCm: session.sourceSkuId.endsWith("20") ? 20 : 30 }
                : {}),
              finishId:
                session.wallModuleType === "pegboard"
                  ? "warm_white"
                  : session.wallModuleType === "rail_bar"
                    ? state.deskFrameVariantId
                    : state.deskTopVariantId,
              isOpen: false,
              buyPhase: "phase_1",
            };
            nextModules = [
              ...state.wallModules.map((m) => ({
                ...m,
                bayIndex: m.bayIndex + leftShift,
              })),
              newMod,
            ];
          }

          // Only reclaim a source bay that was actually vacated by this move
          const onlyEmptyIndices: number[] = [];
          if (
            session.mode === "dragging_existing" &&
            sourceOldBayIdx !== null &&
            nextModules.length > 0
          ) {
            const mappedSourceIdx = sourceOldBayIdx + leftShift;
            if (
              mappedSourceIdx !== targetBayIdx &&
              mappedSourceIdx < candidateBays.length &&
              !nextModules.some((m) => m.bayIndex === mappedSourceIdx)
            ) {
              onlyEmptyIndices.push(mappedSourceIdx);
            }
          }

          const compacted = realignAndCompactBays({
            wallBays: candidateBays,
            wallModules: nextModules,
            placedItems: state.placedItems,
            oldWallBays: state.wallBays,
            oldWallModules: state.wallModules,
            onlyEmptyIndices,
            clearAllWhenNoModules: true,
          });

          // Find final index of target module in compacted bays
          const finalMod = compacted.wallModules.find((m) => m.id === targetModId);
          const finalBayIdx = finalMod ? finalMod.bayIndex : targetBayIdx;
          const finalY = finalMod ? finalMod.yCm : targetY;

          playSnapSound("place");
          const label =
            session.wallModuleType === "shelf"
              ? "U-Shelf"
              : session.wallModuleType === "slanted_shelf"
                ? "Display Shelf"
                : session.wallModuleType === "rail_bar"
                  ? "Rail Bar"
                  : session.wallModuleType === "pegboard"
                    ? "Steel Pegboard"
                    : session.wallModuleType === "drawer_cabinet"
                      ? "Dual Drawers"
                      : "Glass Cabinet";
          const baseToast =
            state.wallBays.length === 0
              ? `Added ${label} with new pillars`
              : session.willAutoExtendBay
                ? `Added ${label} with auto-extended pillar`
                : session.willWidenBayIndex !== null
                  ? `Placed ${label} · Section widened to 80cm`
                  : session.mode === "dragging_existing"
                    ? `Moved ${label} to Section ${finalBayIdx + 1} (${finalY}cm)`
                    : `Placed ${label} in Section ${finalBayIdx + 1} (${finalY}cm)`;
          const reclaimNote =
            compacted.removedCount > 0
              ? ` · Reclaimed ${compacted.removedCount} empty ${compacted.removedCount === 1 ? "section" : "sections"}`
              : "";

          set({
            ...withHistory(state),
            wallBays: compacted.wallBays,
            wallModules: compacted.wallModules,
            placedItems: compacted.placedItems,
            activeBayIndex: Math.max(
              0,
              Math.min(compacted.wallBays.length - 1, finalBayIdx)
            ),
            selectedTarget: { type: "wall_module", moduleId: targetModId },
            dragSession: null,
            pendingDragPlacement: null,
            lastPlacedTarget: { id: targetModId, at: Date.now() },
            statusToast: `${baseToast}${reclaimNote}`,
          });
          return true;
        }

        // 4. Placed Desktop / Shelf Prop or Pegboard Accessory
        const cat = catalogItemsBySku[session.sourceSkuId];
        const isPegAccSession =
          session.targetKind === "pegboard_accessory" ||
          session.mountZone === "pegboard";
        if (
          session.mode === "dragging_existing" &&
          session.draggingTargetId
        ) {
          const itemId = session.draggingTargetId;
          playSnapSound("place");
          set((prev) => ({
            ...withHistory(prev),
            placedItems: prev.placedItems.map((it) =>
              it.instanceId === itemId
                ? {
                    ...it,
                    xCm: session.snappedXCm,
                    zCm: isPegAccSession ? it.zCm : session.snappedZCm,
                    yCm:
                      session.snappedYCm !== null
                        ? session.snappedYCm
                        : it.yCm,
                    mountZone:
                      session.mountZone ?? it.mountZone ?? "desktop",
                    wallModuleId:
                      (session.mountZone ?? it.mountZone) === "desktop" ||
                      (session.mountZone ?? it.mountZone) === "floor"
                        ? undefined
                        : (session.hostWallModuleId ?? it.wallModuleId),
                    snappedTarget: session.targetLabel,
                  }
                : it
            ),
            selectedTarget: { type: "instance", instanceId: itemId },
            dragSession: null,
            pendingDragPlacement: null,
            lastPlacedTarget: { id: itemId, at: Date.now() },
            statusToast: session.targetLabel ?? `Moved ${cat?.shortName ?? "item"}`,
          }));
          return true;
        } else {
          const newId = get().addPlacedItemAt(
            session.sourceSkuId,
            50,
            50,
            session.snappedXCm,
            session.snappedZCm,
            {
              yCm: session.snappedYCm ?? undefined,
              mountZone:
                session.mountZone ??
                (isPegAccSession ? "pegboard" : "desktop"),
              wallModuleId: session.hostWallModuleId,
              snappedTarget: session.targetLabel,
            }
          );
          set({
            dragSession: null,
            pendingDragPlacement: null,
            lastPlacedTarget: newId ? { id: newId, at: Date.now() } : null,
          });
          return Boolean(newId);
        }
      },

      startTapToPlace: (skuId) => {
        const st = get();
        if (st.bomDrawerOpen || st.posterModalOpen || st.onboardingOpen) return;
        const cat = catalogItemsBySku[skuId];
        if (!cat) return;

        if (cat.category === "desk_top" && st.hasDesk) {
          set({
            tapToPlaceSku: null,
            selectedTarget: { type: "desk_top" },
            viewDimension: "3d",
            dragSession: null,
            pendingDragPlacement: null,
            statusToast: "Desk selected — adjust below",
          });
          return;
        }

        if (isPegboardAccessorySku(skuId) && !st.wallModules.some((m) => m.type === "pegboard")) {
          playSnapSound("warn");
          set({
            tapToPlaceSku: null,
            statusToast: "Add a Steel Pegboard first for hooks & bins",
          });
          return;
        }

        buildingDragState.draggingFromLibrary = false;
        buildingDragState.draggingExisting = false;
        playSnapSound("snap");
        set({
          tapToPlaceSku: skuId,
          selectedTarget: null,
          dragSession: null,
          pendingDragPlacement: null,
          viewDimension: "3d",
          statusToast: null,
        });
      },

      cancelTapToPlace: () => {
        buildingDragState.draggingFromLibrary = false;
        buildingDragState.draggingExisting = false;
        set({
          tapToPlaceSku: null,
          dragSession: null,
          pendingDragPlacement: null,
        });
      },

      placeFromTapSpot: (session) => {
        if (!session || !session.isValid) {
          playSnapSound("warn");
          set({
            statusToast: session?.invalidReason ?? "Spot is not available right now",
          });
          return false;
        }
        // Clear placement mode first so commit runs cleanly and leaves the new item selected
        set({
          tapToPlaceSku: null,
          dragSession: { ...session, mode: "placing_new" },
        });
        const ok = get().commitDragSession3D();
        set({
          tapToPlaceSku: null,
          dragSession: null,
          pendingDragPlacement: null,
        });
        return ok;
      },

      setStatusToast: (msg) => set({ statusToast: msg }),
      triggerCameraZoom: (factor) =>
        set((state) => ({
          zoomRequest: {
            seq: (state.zoomRequest?.seq ?? 0) + 1,
            factor,
          },
        })),
      setDeskDepthCm: (depthCm) =>
        set((state) => ({
          ...withHistory(state),
          deskDepthCm: depthCm,
        })),
      setShowRulers: (show) => set({ showRulers: show }),
      setLampOn: (on) => set({ lampOn: on }),
      setIsZooming: (zooming) => set({ isZooming: zooming }),
      toggleSoundMuted: () =>
        set((state) => {
          const nextMuted = !state.soundMuted;
          setAudioMuted(nextMuted);
          if (!nextMuted) {
            playSnapSound("snap");
          }
          return {
            soundMuted: nextMuted,
            statusToast: nextMuted ? "Sound effects muted" : "Snap sound enabled",
          };
        }),
      setLeadEmail: (email) => set({ leadEmail: email }),

      setRoomPreset: (id) =>
        set({
          roomPresetId: id,
          customRoomImageUrl: null,
          customWallHex: null,
          customWallIsDark: Boolean(getRoomPreset(id).isDarkWall),
        }),

      setCustomRoomPhoto: (dataUrl, wallHex, isDark) =>
        set({
          customRoomImageUrl: dataUrl,
          customWallHex: wallHex,
          customWallIsDark: isDark,
          statusToast: "Applied room photo backdrop and sampled ambient wall tone",
        }),

      clearCustomRoomPhoto: () =>
        set((state) => ({
          customRoomImageUrl: null,
          customWallHex: null,
          customWallIsDark: Boolean(getRoomPreset(state.roomPresetId).isDarkWall),
        })),

      setWallWidthCm: (widthCm) =>
        set((state) => {
          const trackSpanCm = state.wallBays.reduce((a, b) => a + b.widthCm, 0);
          const minAllowed = Math.max(120, trackSpanCm);
          const clamped = clampWallWidthCm(Math.max(minAllowed, widthCm));
          const adjustedObstacles = state.obstacles.map((o) => {
            const maxX = Math.max(0, clamped / 2 - o.widthCm / 2);
            return {
              ...o,
              xCm: Math.max(-maxX, Math.min(maxX, snap5Cm(o.xCm))),
            };
          });
          const maxDeskOff = Math.max(0, (clamped - state.deskLength) / 2);
          return {
            ...withHistory(state, "slider:wallWidth"),
            wallWidthCm: clamped,
            deskOffsetXCm: Math.max(
              -maxDeskOff,
              Math.min(maxDeskOff, snap5Cm(state.deskOffsetXCm))
            ),
            obstacles: adjustedObstacles,
            statusToast:
              trackSpanCm > 0 && widthCm < trackSpanCm
                ? `Wall can't be narrower than current ${trackSpanCm}cm track span`
                : state.statusToast,
          };
        }),

      setCeilingHeightCm: (heightCm) =>
        set((state) => {
          const clamped = clampCeilingHeightCm(heightCm);
          const nextModules = state.wallModules.map((m) => ({
            ...m,
            yCm: clampModuleYCm(m.yCm, {
              hasDesk: state.hasDesk,
              ceilingHeightCm: clamped,
            }),
          }));
          return {
            ...withHistory(state, "slider:ceilingHeight"),
            ceilingHeightCm: clamped,
            wallModules: nextModules,
            placedItems: realignShelfItemsToBays(
              state.placedItems,
              nextModules,
              state.wallBays,
              state.wallBays,
              state.wallModules
            ),
          };
        }),

      setHasDesk: (hasDesk) =>
        set((state) => {
          playSnapSound("snap");
          if (!hasDesk) {
            return {
              ...withHistory(state),
              hasDesk: false,
              selectedTarget:
                state.selectedTarget?.type === "desk_top" ||
                state.selectedTarget?.type === "desk_frame"
                  ? null
                  : state.selectedTarget,
              statusToast: "Desk removed — switched to wall-only layout",
            };
          }
          // Avoid overlapping low floor/credenza cabinets (e.g. Living Media Wall y=55cm) when adding a 75cm desk
          const hasLowConflict = state.wallModules.some((m) => m.yCm < 115);
          const adjustedModules = hasLowConflict
            ? state.wallModules.map((m) =>
                m.yCm < 115
                  ? {
                      ...m,
                      yCm: clampModuleYCm(Math.max(125, m.yCm + 75), {
                        hasDesk: true,
                        ceilingHeightCm: state.ceilingHeightCm,
                      }),
                    }
                  : m
              )
            : state.wallModules;
          const adjustedItems = hasLowConflict
            ? realignShelfItemsToBays(
                state.placedItems,
                adjustedModules,
                state.wallBays,
                state.wallBays,
                state.wallModules
              )
            : state.placedItems;

          return {
            ...withHistory(state),
            hasDesk: true,
            wallModules: adjustedModules,
            placedItems: adjustedItems,
            statusToast: hasLowConflict
              ? "Desk added — raised low cabinets to clear 75cm desktop"
              : `Desk enabled (${state.deskLength}cm)`,
          };
        }),

      setDeskOffsetXCm: (offsetCm, opts) =>
        set((state) => {
          const maxOff = Math.max(0, (state.wallWidthCm - state.deskLength) / 2);
          const clamped = Math.max(-maxOff, Math.min(maxOff, snap5Cm(offsetCm)));
          return {
            ...withHistory(state, opts?.discrete ? undefined : "move:desk"),
            deskOffsetXCm: clamped,
          };
        }),

      setOnboardingOpen: (open) =>
        set(open ? { onboardingOpen: open, tapToPlaceSku: null } : { onboardingOpen: open }),

      applyOnboardingChoice: (setupId, targetDeskWidthCm, woodFinish, metalFinish) => {
        const next = buildInitialSetupState(setupId);
        const setupDef =
          ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
        const chosenDeskLen: DeskSpanCm =
          targetDeskWidthCm >= 160
            ? 160
            : targetDeskWidthCm >= 140
              ? 140
              : 120;
        const resolvedMetal: MetalFinishId = metalFinish ?? next.deskFrameVariantId;

        // Gracefully fit bays inside comfortable wall width around chosen Reference Desk ($0)
        const totalBayW = next.wallBays.reduce((sum, b) => sum + b.widthCm, 0);
        const safeWallWidth = clampWallWidthCm(
          Math.max(chosenDeskLen + 40, totalBayW + 40, 180)
        );
        const fittedBays: WallBaySpec[] = next.wallBays.map((b) => ({ ...b }));
        const fittedModules = next.wallModules.map((m) => ({
          ...m,
          finishId: m.type === "pegboard" ? resolvedMetal : woodFinish,
        }));
        const keptModIds = new Set(fittedModules.map((m) => m.id));
        const fittedItems = next.placedItems
          .filter(
            (p) =>
              p.mountZone !== "shelf" ||
              !p.wallModuleId ||
              keptModIds.has(p.wallModuleId)
          )
          .map((p) =>
            p.skuId === "RND-RSR-120" ? { ...p, variantId: woodFinish } : p
          );

        playSnapSound("place");
        set({
          ...next,
          wallWidthCm: safeWallWidth,
          hasDesk: true,
          deskLength: chosenDeskLen,
          deskOffsetXCm: 0,
          deskTopVariantId: woodFinish,
          deskFrameVariantId: resolvedMetal,
          wallBays: fittedBays,
          wallModules: fittedModules,
          placedItems: fittedItems,
          activeCreatorPresetId: setupDef.id,
          studioMode: "build",
          selectedTarget: null,
          activeBayIndex: 0,
          explodedView: false,
          dragPreview: null,
          dragSession: null,
          pendingDragPlacement: null,
          cameraPreset: "hero",
          onboardingOpen: false,
          past: [],
          future: [],
          statusToast: `Ready · ${setupDef.name}`,
        });
      },

      setDeskPhase: (phase) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          deskPhase: phase,
          statusToast:
            phase === "phase_2"
              ? "Desk saved for later in Cart"
              : "Desk set to Buy Now",
        }));
      },

      applyRoomSetup: (setupId) => {
        const next = buildInitialSetupState(setupId);
        const setupDef =
          ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
        playSnapSound("place");
        set((state) => ({
          ...withHistory(state),
          ...next,
          activeCreatorPresetId: setupDef.id,
          studioMode: "build",
          selectedTarget: null,
          activeBayIndex: 0,
          explodedView: false,
          dragPreview: null,
          cameraPreset: "hero",
          statusToast: `Loaded ${setupDef.name}`,
        }));
      },

      setDeskLength: (length) => {
        playSnapSound("snap");
        set((state) => {
          const hasLowConflict =
            !state.hasDesk && state.wallModules.some((m) => m.yCm < 115);
          const adjustedModules = hasLowConflict
            ? state.wallModules.map((m) =>
                m.yCm < 115
                  ? {
                      ...m,
                      yCm: clampModuleYCm(Math.max(125, m.yCm + 75), {
                        hasDesk: true,
                        ceilingHeightCm: state.ceilingHeightCm,
                      }),
                    }
                  : m
              )
            : state.wallModules;
          const nextWallW = Math.max(state.wallWidthCm, length);
          const maxOff = Math.max(0, (nextWallW - length) / 2);
          return {
            ...withHistory(state),
            deskLength: length,
            hasDesk: true,
            wallModules: adjustedModules,
            placedItems: hasLowConflict
              ? realignShelfItemsToBays(
                  state.placedItems,
                  adjustedModules,
                  state.wallBays,
                  state.wallBays,
                  state.wallModules
                )
              : state.placedItems,
            deskOffsetXCm: Math.max(-maxOff, Math.min(maxOff, snap5Cm(state.deskOffsetXCm))),
            wallWidthCm: nextWallW,
            statusToast: `Desk width set to ${length}cm`,
          };
        });
      },

      setDeskTopVariant: (variantId) =>
        set((state) => ({
          ...withHistory(state),
          deskTopVariantId: variantId,
          placedItems: state.placedItems.map((p) =>
            p.skuId === "RND-RSR-120" ? { ...p, variantId } : p
          ),
          statusToast:
            variantId === "birch"
              ? "Finish: Birch Marine Ply"
              : variantId === "walnut"
                ? "Finish: American Walnut"
                : "Finish: Nordic Light Oak",
        })),

      setDeskFrameVariant: (variantId) =>
        set((state) => ({
          ...withHistory(state),
          deskFrameVariantId: variantId,
          statusToast:
            variantId === "brushed_silver"
              ? "Frame finish: Brushed Anodized Aluminum"
              : "Frame finish: Matte Black Steel",
        })),

      setMountMode: (mode) =>
        set((state) => ({
          ...withHistory(state),
          mountMode: mode,
          pillarHeightCm:
            mode === "floor_tension"
              ? 200
              : state.pillarHeightCm === 200
                ? 150
                : state.pillarHeightCm,
          statusToast:
            mode === "floor_tension"
              ? "Switched to no-drill tension poles"
              : "Switched to wall-anchored slotted tracks",
        })),

      setPillarHeightCm: (heightCm) =>
        set((state) => ({
          ...withHistory(state),
          pillarHeightCm: heightCm,
          statusToast: `Upright track height set to ${heightCm}cm`,
        })),

      setWallBayLayout: (bays) => {
        set((state) => {
          const totalCm = bays.reduce((a, b) => a + b.widthCm, 0);
          if (totalCm > state.wallWidthCm) {
            playSnapSound("warn");
            return {
              statusToast: `Layout (${totalCm}cm) exceeds ${state.wallWidthCm}cm wall width`,
            };
          }
          for (const m of state.wallModules) {
            if (m.bayIndex >= bays.length) {
              playSnapSound("warn");
              return {
                statusToast: `Section ${m.bayIndex + 1} still has modules — move or remove them first`,
              };
            }
            if (needs80cmSection(m.type) && bays[m.bayIndex]?.widthCm < 80) {
              playSnapSound("warn");
              return {
                statusToast: `Section ${m.bayIndex + 1} must stay 80cm for its 80cm module`,
              };
            }
          }

          const baseCol = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: state.wallBays,
            wallModules: state.wallModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          const baseMsgs = new Set(baseCol.messages);
          const nextCol = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: bays,
            wallModules: state.wallModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          const newMsgs = nextCol.messages.filter((m) => !baseMsgs.has(m));
          if (newMsgs.length > 0) {
            playSnapSound("warn");
            return { statusToast: newMsgs[0] };
          }

          const realignedItems = realignShelfItemsToBays(
            state.placedItems,
            state.wallModules,
            state.wallBays,
            bays,
            state.wallModules
          );
          playSnapSound("snap");
          return {
            ...withHistory(state),
            wallBays: bays.map((b) => ({ ...b })),
            wallModules: state.wallModules.map((m) => ({ ...m })),
            placedItems: realignedItems,
            activeBayIndex: Math.min(state.activeBayIndex, Math.max(0, bays.length - 1)),
            selectedTarget: null,
            statusToast:
              bays.length > 0
                ? `Wall layout: ${bays.map((b) => `${b.widthCm}cm`).join(" + ")}`
                : "Wall sections cleared",
          };
        });
      },

      addWallBay: (widthCm = 60) => {
        const state = get();
        const currentWidth = state.wallBays.reduce((a, b) => a + b.widthCm, 0);
        const chosenWidth: 60 | 80 =
          currentWidth + widthCm <= state.wallWidthCm
            ? widthCm
            : currentWidth + 60 <= state.wallWidthCm
              ? 60
              : widthCm;

        if (currentWidth + chosenWidth > state.wallWidthCm) {
          playSnapSound("warn");
          set({
            statusToast: `Wall width (${state.wallWidthCm}cm) is full — widen wall above ${currentWidth + 60}cm first`,
          });
          return false;
        }
        if (state.wallBays.length >= 6) {
          playSnapSound("warn");
          set({ statusToast: "Maximum 6 wall sections supported in studio" });
          return false;
        }

        const nextBays = [...state.wallBays.map((b) => ({ ...b })), { widthCm: chosenWidth }];
        const realigned = realignShelfItemsToBays(
          state.placedItems,
          state.wallModules,
          state.wallBays,
          nextBays,
          state.wallModules
        );
        playSnapSound("place");
        set({
          ...withHistory(state),
          wallBays: nextBays,
          placedItems: realigned,
          activeBayIndex: nextBays.length - 1,
          statusToast: `Added ${chosenWidth}cm section · ${nextBays.length} ${nextBays.length === 1 ? "section" : "sections"} (${currentWidth + chosenWidth}cm span)`,
        });
        return true;
      },

      removeWallBay: (bayIndex) => {
        const state = get();
        if (state.wallBays.length === 0) return;
        const idxToRemove =
          typeof bayIndex === "number" ? bayIndex : state.wallBays.length - 1;
        const modsInBay = state.wallModules.filter((m) => m.bayIndex === idxToRemove);
        if (modsInBay.length > 0) {
          playSnapSound("warn");
          set({
            statusToast: `Section ${idxToRemove + 1} still has modules — remove or move them first`,
          });
          return;
        }
        const nextBays = state.wallBays.filter((_, idx) => idx !== idxToRemove);
        const nextModules = state.wallModules.map((m) => ({
          ...m,
          bayIndex: m.bayIndex > idxToRemove ? m.bayIndex - 1 : m.bayIndex,
        }));
        const realigned = realignShelfItemsToBays(
          state.placedItems,
          nextModules,
          state.wallBays,
          nextBays,
          state.wallModules
        );
        playSnapSound("snap");
        set({
          ...withHistory(state),
          wallBays: nextBays,
          wallModules: nextModules,
          placedItems: realigned,
          activeBayIndex: Math.min(state.activeBayIndex, Math.max(0, nextBays.length - 1)),
          statusToast: `Removed Section ${idxToRemove + 1} (${nextBays.length} ${nextBays.length === 1 ? "section" : "sections"} active)`,
        });
      },

      addWallModule: (bayIndex, type, explicitYCm) => {
        const state = get();
        const needs80 = needs80cmSection(type);
        const label =
          type === "shelf"
            ? "U-Shelf"
            : type === "slanted_shelf"
              ? "Display Shelf"
              : type === "rail_bar"
                ? "Rail Bar"
                : type === "drawer_cabinet"
                  ? "Dual Drawers"
                  : type === "glass_cabinet"
                    ? "Glass Cabinet"
                    : "Steel Pegboard";

        const baseCol = detectRoomCollisions({
          obstacles: state.obstacles,
          wallBays: state.wallBays,
          wallModules: state.wallModules,
          pillarHeightCm: state.pillarHeightCm,
          mountMode: state.mountMode,
          ceilingHeightCm: state.ceilingHeightCm,
          hasDesk: state.hasDesk,
          deskLength: state.deskLength,
          deskOffsetXCm: state.deskOffsetXCm,
        });
        const baseMsgs = new Set(baseCol.messages);

        interface BayPlan {
          bays: WallBaySpec[];
          bayIdx: number;
          leftShift: number;
          note: string;
        }

        const currentTotalW = state.wallBays.reduce((a, b) => a + b.widthCm, 0);
        const plans: BayPlan[] = [];

        // 1. Preferred bay (or initial bay if wall empty)
        if (state.wallBays.length === 0) {
          const w: 60 | 80 = needs80 ? 80 : state.wallWidthCm >= 80 ? 80 : 60;
          plans.push({ bays: [{ widthCm: w }], bayIdx: 0, leftShift: 0, note: "" });
        } else {
          const prefIdx = Math.max(
            0,
            Math.min(state.wallBays.length - 1, bayIndex)
          );
          const order = [
            prefIdx,
            ...state.wallBays.map((_, i) => i).filter((i) => i !== prefIdx),
          ];
          for (const bIdx of order) {
            const existingW = state.wallBays[bIdx].widthCm;
            if (existingW >= (needs80 ? 80 : 60)) {
              plans.push({
                bays: state.wallBays.map((b) => ({ ...b })),
                bayIdx: bIdx,
                leftShift: 0,
                note: "",
              });
            } else if (
              needs80 &&
              currentTotalW + 20 <= state.wallWidthCm
            ) {
              const widened = state.wallBays.map((b, i) =>
                i === bIdx ? { widthCm: 80 as const } : { ...b }
              );
              plans.push({
                bays: widened,
                bayIdx: bIdx,
                leftShift: 0,
                note: `Section ${bIdx + 1} widened to 80cm`,
              });
            }
          }

          // 2. Auto-extend a new outer section if existing bays cannot fit cleanly
          if (state.wallBays.length < 6) {
            const extW: 60 | 80 = needs80 ? 80 : 60;
            if (currentTotalW + extW <= state.wallWidthCm) {
              plans.push({
                bays: [...state.wallBays.map((b) => ({ ...b })), { widthCm: extW }],
                bayIdx: state.wallBays.length,
                leftShift: 0,
                note: `Added new ${extW}cm section`,
              });
              plans.push({
                bays: [{ widthCm: extW }, ...state.wallBays.map((b) => ({ ...b }))],
                bayIdx: 0,
                leftShift: 1,
                note: `Added new ${extW}cm section`,
              });
            }
          }
        }

        for (const plan of plans) {
          const nextBays = plan.bays;
          const bIdx = plan.bayIdx;
          const nextModulesBase = state.wallModules.map((m) => ({
            ...m,
            bayIndex: m.bayIndex + plan.leftShift,
          }));
          const nextCol = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: nextBays,
            wallModules: nextModulesBase,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          // Reject plans that introduce new structural/upright collisions (module's own Y checked below)
          const newStructuralMsgs = nextCol.messages.filter(
            (msg) => !baseMsgs.has(msg)
          );
          if (newStructuralMsgs.length > 0) continue;

          const chosenY = findAvailableModuleYInBay({
            type,
            bayIndex: bIdx,
            wallBays: nextBays,
            wallModules: nextModulesBase,
            obstacles: state.obstacles,
            placedItems: state.placedItems,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            ceilingHeightCm: state.ceilingHeightCm,
            mountMode: state.mountMode,
            pillarHeightCm: state.pillarHeightCm,
            preferredY: explicitYCm,
          });
          if (chosenY === null) continue;

          const newMod: WallModule = {
            id: makeInstanceId("wm"),
            bayIndex: bIdx,
            type,
            yCm: chosenY,
            ...(type === "shelf" ? { depthCm: 20 as const } : {}),
            finishId:
              type === "pegboard"
                ? "warm_white"
                : type === "rail_bar"
                  ? state.deskFrameVariantId
                  : state.deskTopVariantId,
            isOpen: false,
            buyPhase: "phase_1",
          };
          const nextModules = [...nextModulesBase, newMod];
          const realignedItems = realignShelfItemsToBays(
            state.placedItems,
            nextModules,
            state.wallBays,
            nextBays,
            state.wallModules
          );
          playSnapSound("place");
          set({
            ...withHistory(state),
            wallBays: nextBays,
            wallModules: nextModules,
            placedItems: realignedItems,
            activeBayIndex: bIdx,
            selectedTarget: { type: "wall_module", moduleId: newMod.id },
            lastPlacedTarget: { id: newMod.id, at: Date.now() },
            statusToast: plan.note
              ? `Added ${label} to Section ${bIdx + 1} · ${plan.note}`
              : `Added ${label} to Section ${bIdx + 1} (${chosenY}cm)`,
          });
          return;
        }

        playSnapSound("warn");
        set({
          statusToast: needs80
            ? "Needs an 80cm section — widen wall or move modules first"
            : "No free space on this wall — move modules or widen wall",
        });
      },

      moveWallModuleY: (moduleId, deltaCm, opts) =>
        set((state) => {
          const nextModules = state.wallModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  yCm: clampModuleYCm(m.yCm + deltaCm, {
                    hasDesk: state.hasDesk,
                    ceilingHeightCm: state.ceilingHeightCm,
                  }),
                }
              : m
          );
          const nextItems = realignShelfItemsToBays(
            state.placedItems,
            nextModules,
            state.wallBays,
            state.wallBays,
            state.wallModules
          );
          const collision = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: state.wallBays,
            wallModules: nextModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          playSnapSound(collision.collidingModuleIds.includes(moduleId) ? "warn" : "snap");
          return {
            ...withHistory(state, opts?.discrete ? undefined : `moveMod:${moduleId}`),
            wallModules: nextModules,
            placedItems: nextItems,
          };
        }),

      setWallModulePos: (moduleId, bayIndex, yCm, opts) =>
        set((state) => {
          if (state.wallBays.length === 0) return state;
          const targetMod = state.wallModules.find((m) => m.id === moduleId);
          if (!targetMod) return state;
          const clampedBay = Math.max(
            0,
            Math.min(state.wallBays.length - 1, bayIndex)
          );
          if (needs80cmSection(targetMod.type) && state.wallBays[clampedBay].widthCm < 80) {
            playSnapSound("warn");
            return { statusToast: "Needs an 80cm section" };
          }
          const snappedY = clampModuleYCm(yCm, {
            hasDesk: state.hasDesk,
            ceilingHeightCm: state.ceilingHeightCm,
          });
          const nextModules = state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, bayIndex: clampedBay, yCm: snappedY } : m
          );
          const nextItems = realignShelfItemsToBays(
            state.placedItems,
            nextModules,
            state.wallBays,
            state.wallBays,
            state.wallModules
          );
          const collision = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: state.wallBays,
            wallModules: nextModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          playSnapSound(collision.collidingModuleIds.includes(moduleId) ? "warn" : "snap");
          return {
            ...withHistory(state, opts?.discrete ? undefined : `posMod:${moduleId}`),
            wallModules: nextModules,
            placedItems: nextItems,
          };
        }),

      toggleWallModuleOpen: (moduleId) =>
        set((state) => {
          playSnapSound("snap");
          return {
            wallModules: state.wallModules.map((m) =>
              m.id === moduleId ? { ...m, isOpen: !m.isOpen } : m
            ),
          };
        }),

      updateWallModuleFinish: (moduleId, finishId) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          wallModules: state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, finishId } : m
          ),
          statusToast: `Module finish updated · ${finishId.replace("_", " ")}`,
        }));
      },

      setWallModulePhase: (moduleId, phase) => {
        const ids = new Set(Array.isArray(moduleId) ? moduleId : [moduleId]);
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          wallModules: state.wallModules.map((m) =>
            ids.has(m.id) ? { ...m, buyPhase: phase } : m
          ),
          statusToast:
            phase === "phase_2"
              ? "Moved to Save for Later"
              : "Moved to Buy Now",
        }));
      },

      setWallModulesPhase: (moduleIds, phase) => {
        if (moduleIds.length === 0) return;
        get().setWallModulePhase(moduleIds, phase);
      },

      setWallModuleWidth: (moduleId, widthCm) => {
        const state = get();
        const mod = state.wallModules.find((m) => m.id === moduleId);
        if (
          !mod ||
          (mod.type !== "shelf" &&
            mod.type !== "slanted_shelf" &&
            mod.type !== "pegboard" &&
            mod.type !== "rail_bar")
        )
          return false;
        const bay = state.wallBays[mod.bayIndex];
        if (!bay || bay.widthCm === widthCm) return false;

        const nextBays = state.wallBays.map((b, i) =>
          i === mod.bayIndex ? { widthCm } : { ...b }
        );
        const totalW = nextBays.reduce((a, b) => a + b.widthCm, 0);
        if (totalW > state.wallWidthCm) {
          playSnapSound("warn");
          set({
            statusToast: `Needs ${totalW}cm+ wall width to fit this ${widthCm}cm shelf`,
          });
          return false;
        }
        if (
          widthCm === 60 &&
          state.wallModules.some(
            (m) => m.bayIndex === mod.bayIndex && needs80cmSection(m.type)
          )
        ) {
          playSnapSound("warn");
          set({
            statusToast: "Section has an 80cm module and must stay 80cm wide",
          });
          return false;
        }

        // Check module Y still passes monitor clearance at this width; if not, adjust to nearest valid Y
        let targetY = mod.yCm;
        const yCheck = findAvailableModuleYInBay({
          type: "shelf",
          bayIndex: mod.bayIndex,
          wallBays: nextBays,
          wallModules: state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, bayIndex: mod.bayIndex } : m
          ),
          obstacles: state.obstacles,
          placedItems: state.placedItems,
          hasDesk: state.hasDesk,
          deskLength: state.deskLength,
          ceilingHeightCm: state.ceilingHeightCm,
          mountMode: state.mountMode,
          pillarHeightCm: state.pillarHeightCm,
          preferredY: mod.yCm,
          ignoreModuleId: moduleId,
        });
        if (yCheck === null) {
          playSnapSound("warn");
          set({ statusToast: `Cannot resize Section ${mod.bayIndex + 1} without overlapping` });
          return false;
        }
        targetY = yCheck;

        const nextModules = state.wallModules.map((m) =>
          m.id === moduleId ? { ...m, yCm: targetY } : m
        );
        const baseCol = detectRoomCollisions({
          obstacles: state.obstacles,
          wallBays: state.wallBays,
          wallModules: state.wallModules,
          pillarHeightCm: state.pillarHeightCm,
          mountMode: state.mountMode,
          ceilingHeightCm: state.ceilingHeightCm,
          hasDesk: state.hasDesk,
          deskLength: state.deskLength,
          deskOffsetXCm: state.deskOffsetXCm,
        });
        const baseMsgs = new Set(baseCol.messages);
        const nextCol = detectRoomCollisions({
          obstacles: state.obstacles,
          wallBays: nextBays,
          wallModules: nextModules,
          pillarHeightCm: state.pillarHeightCm,
          mountMode: state.mountMode,
          ceilingHeightCm: state.ceilingHeightCm,
          hasDesk: state.hasDesk,
          deskLength: state.deskLength,
          deskOffsetXCm: state.deskOffsetXCm,
        });
        const newMsgs = nextCol.messages.filter((m) => !baseMsgs.has(m));
        if (newMsgs.length > 0) {
          playSnapSound("warn");
          set({ statusToast: newMsgs[0] });
          return false;
        }

        const realigned = realignShelfItemsToBays(
          state.placedItems,
          nextModules,
          state.wallBays,
          nextBays,
          state.wallModules
        );
        playSnapSound("place");
        set({
          ...withHistory(state),
          wallBays: nextBays,
          wallModules: nextModules,
          placedItems: realigned,
          statusToast: `Shelf width set to ${widthCm}cm (auto-updated SKU & pillars)`,
        });
        return true;
      },

      setWallModuleDepth: (moduleId, depthCm) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          wallModules: state.wallModules.map((m) =>
            m.id === moduleId && m.type === "shelf" ? { ...m, depthCm } : m
          ),
          statusToast: `Shelf depth updated to ${depthCm === 20 ? '8" (20cm)' : '12" (30cm)'}`,
        }));
      },

      duplicateWallModule: (moduleId) => {
        const state = get();
        const src = state.wallModules.find((m) => m.id === moduleId);
        if (!src) return;
        const needs80 = needs80cmSection(src.type);
        const label =
          src.type === "shelf"
            ? "U-Shelf"
            : src.type === "slanted_shelf"
              ? "Display Shelf"
              : src.type === "rail_bar"
                ? "Rail Bar"
                : src.type === "drawer_cabinet"
                  ? "Dual Drawers"
                  : src.type === "glass_cabinet"
                    ? "Glass Cabinet"
                    : "Steel Pegboard";

        // Candidate bay indices ordered by proximity: adjacent right, adjacent left, self, others
        const bayOrder: number[] = [];
        const pushIdx = (i: number) => {
          if (i >= 0 && i < state.wallBays.length && !bayOrder.includes(i)) {
            bayOrder.push(i);
          }
        };
        pushIdx(src.bayIndex + 1);
        pushIdx(src.bayIndex - 1);
        pushIdx(src.bayIndex);
        state.wallBays.forEach((_, i) => pushIdx(i));

        for (const bIdx of bayOrder) {
          const bayW = state.wallBays[bIdx].widthCm;
          if (needs80 && bayW < 80) continue;
          const y = findAvailableModuleYInBay({
            type: src.type,
            bayIndex: bIdx,
            wallBays: state.wallBays,
            wallModules: state.wallModules,
            obstacles: state.obstacles,
            placedItems: state.placedItems,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            ceilingHeightCm: state.ceilingHeightCm,
            mountMode: state.mountMode,
            pillarHeightCm: state.pillarHeightCm,
            preferredY: bIdx === src.bayIndex ? src.yCm + 35 : src.yCm,
          });
          if (y === null) continue;

          const dup: WallModule = {
            ...src,
            id: makeInstanceId("wm"),
            bayIndex: bIdx,
            yCm: y,
          };
          playSnapSound("place");
          set({
            ...withHistory(state),
            wallModules: [...state.wallModules, dup],
            activeBayIndex: bIdx,
            selectedTarget: { type: "wall_module", moduleId: dup.id },
            lastPlacedTarget: { id: dup.id, at: Date.now() },
            statusToast: `Duplicated ${label} to Section ${bIdx + 1} (${y}cm)`,
          });
          return;
        }

        // Fallback: auto-extend a new outer section if width allows
        const extW: 60 | 80 = needs80 ? 80 : state.wallBays[src.bayIndex]?.widthCm ?? 60;
        const totalW = state.wallBays.reduce((a, b) => a + b.widthCm, 0);
        if (state.wallBays.length < 6 && totalW + extW <= state.wallWidthCm) {
          const nextBays: WallBaySpec[] = [
            ...state.wallBays.map((b) => ({ ...b })),
            { widthCm: extW },
          ];
          const bIdx = nextBays.length - 1;
          const y =
            findAvailableModuleYInBay({
              type: src.type,
              bayIndex: bIdx,
              wallBays: nextBays,
              wallModules: state.wallModules,
              obstacles: state.obstacles,
              placedItems: state.placedItems,
              hasDesk: state.hasDesk,
              deskLength: state.deskLength,
              ceilingHeightCm: state.ceilingHeightCm,
              mountMode: state.mountMode,
              pillarHeightCm: state.pillarHeightCm,
              preferredY: src.yCm,
            }) ?? clampModuleYCm(src.yCm, { hasDesk: state.hasDesk, ceilingHeightCm: state.ceilingHeightCm });
          const dup: WallModule = {
            ...src,
            id: makeInstanceId("wm"),
            bayIndex: bIdx,
            yCm: y,
          };
          playSnapSound("place");
          set({
            ...withHistory(state),
            wallBays: nextBays,
            wallModules: [...state.wallModules, dup],
            activeBayIndex: bIdx,
            selectedTarget: { type: "wall_module", moduleId: dup.id },
            lastPlacedTarget: { id: dup.id, at: Date.now() },
            statusToast: `Duplicated ${label} with new ${extW}cm section & pillar`,
          });
          return;
        }

        playSnapSound("warn");
        set({
          statusToast: needs80
            ? "No free 80cm spot — widen wall or move modules first"
            : "No free spot to duplicate — adjust heights first",
        });
      },

      removeWallModule: (moduleId) =>
        set((state) => {
          const target = state.wallModules.find((m) => m.id === moduleId);
          if (!target) return state;
          playSnapSound("snap");

          const removedSet = new Set([moduleId]);
          const rawNextModules = state.wallModules.filter((m) => m.id !== moduleId);

          // Reclaim end sections that became empty (and all bays if no wall modules remain)
          const emptyEndIndices: number[] = [];
          if (rawNextModules.length > 0) {
            const lastIdx = state.wallBays.length - 1;
            if (
              state.wallBays.length > 0 &&
              !rawNextModules.some((m) => m.bayIndex === lastIdx)
            ) {
              emptyEndIndices.push(lastIdx);
            }
            if (
              state.wallBays.length > 1 &&
              !rawNextModules.some((m) => m.bayIndex === 0)
            ) {
              emptyEndIndices.push(0);
            }
          }

          // First relocate detached props relative to un-compacted bays, then compact & realign
          const detached = relocateDetachedItems({
            placedItems: state.placedItems,
            removedModuleIds: removedSet,
            nextModules: rawNextModules,
            nextBays: state.wallBays,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskDepthCm: state.deskDepthCm,
          });

          const compacted = realignAndCompactBays({
            wallBays: state.wallBays,
            wallModules: rawNextModules,
            placedItems: detached.placedItems,
            oldWallBays: state.wallBays,
            oldWallModules: state.wallModules,
            onlyEmptyIndices: emptyEndIndices,
            clearAllWhenNoModules: true,
          });

          // If detachment placed items onto a shelf host, ensure final Y follows compacted host
          const finalItems = realignShelfItemsToBays(
            compacted.placedItems,
            compacted.wallModules,
            compacted.wallBays,
            compacted.wallBays,
            compacted.wallModules
          );

          const label =
            target.type === "shelf"
              ? "U-Shelf"
              : target.type === "slanted_shelf"
                ? "Display Shelf"
                : target.type === "rail_bar"
                  ? "Rail Bar"
                  : target.type === "drawer_cabinet"
                    ? "Dual Drawers"
                    : target.type === "glass_cabinet"
                      ? "Glass Cabinet"
                      : "Steel Pegboard";

          return {
            ...withHistory(state),
            wallBays: compacted.wallBays,
            wallModules: compacted.wallModules,
            placedItems: finalItems,
            activeBayIndex: Math.min(
              state.activeBayIndex,
              Math.max(0, compacted.wallBays.length - 1)
            ),
            selectedTarget:
              state.selectedTarget?.type === "wall_module" &&
              state.selectedTarget.moduleId === moduleId
                ? null
                : state.selectedTarget,
            statusToast:
              compacted.removedCount > 0
                ? `Removed ${label} · Reclaimed ${compacted.removedCount} empty ${compacted.removedCount === 1 ? "section" : "sections"} & pillars`
                : detached.droppedCount > 0
                  ? `Removed ${label} and ${detached.droppedCount} attached ${detached.droppedCount === 1 ? "item" : "items"}`
                  : `Removed ${label}`,
          };
        }),

      addObstacle: (type, overrideXCm, overrideYCm) => {
        const state = get();
        const tpl =
          OBSTACLE_TEMPLATES.find((t) => t.type === type) ??
          OBSTACLE_TEMPLATES[0];
        const id = makeInstanceId("obs");
        const maxOffset = Math.max(0, state.wallWidthCm / 2 - tpl.defaultWidthCm / 2);
        const defaultOffset =
          typeof overrideXCm === "number"
            ? Math.max(-maxOffset, Math.min(maxOffset, snap5Cm(overrideXCm)))
            : snap5Cm(Math.min(maxOffset, Math.max(-maxOffset, state.obstacles.length * 45 - 60)));
        const obs: RoomObstacle = {
          id,
          type,
          label: tpl.shortLabel,
          xCm: defaultOffset,
          yCm:
            typeof overrideYCm === "number"
              ? Math.max(0, snap5Cm(overrideYCm))
              : tpl.defaultYCm,
          widthCm: tpl.defaultWidthCm,
          heightCm: tpl.defaultHeightCm,
        };
        const nextObstacles = [...state.obstacles, obs];
        const collision = detectRoomCollisions({
          obstacles: nextObstacles,
          wallBays: state.wallBays,
          wallModules: state.wallModules,
          pillarHeightCm: state.pillarHeightCm,
          mountMode: state.mountMode,
          ceilingHeightCm: state.ceilingHeightCm,
          hasDesk: state.hasDesk,
          deskLength: state.deskLength,
          deskOffsetXCm: state.deskOffsetXCm,
        });
        playSnapSound(collision.collidingObstacleIds.includes(id) ? "warn" : "place");
        set({
          ...withHistory(state),
          obstacles: nextObstacles,
          selectedTarget: { type: "obstacle", obstacleId: id },
          lastPlacedTarget: { id, at: Date.now() },
          statusToast: collision.collidingObstacleIds.includes(id)
            ? `${tpl.shortLabel} overlaps furniture — adjust position or sections`
            : `Placed ${tpl.label} on wall`,
        });
        return id;
      },

      updateObstacle: (id, patch, opts) =>
        set((state) => {
          const nextObstacles = state.obstacles.map((o) => {
            if (o.id !== id) return o;
            const nextW = Math.max(
              10,
              Math.min(state.wallWidthCm, snap5Cm(patch.widthCm ?? o.widthCm))
            );
            const nextH = Math.max(
              10,
              Math.min(state.ceilingHeightCm, snap5Cm(patch.heightCm ?? o.heightCm))
            );
            const maxX = Math.max(0, state.wallWidthCm / 2 - nextW / 2);
            const nextX = Math.max(
              -maxX,
              Math.min(maxX, snap5Cm(patch.xCm ?? o.xCm))
            );
            const nextY =
              o.type === "door"
                ? 0
                : Math.max(
                    0,
                    Math.min(state.ceilingHeightCm - nextH, snap5Cm(patch.yCm ?? o.yCm))
                  );
            return {
              ...o,
              ...patch,
              widthCm: nextW,
              heightCm: nextH,
              xCm: nextX,
              yCm: nextY,
            };
          });
          const collision = detectRoomCollisions({
            obstacles: nextObstacles,
            wallBays: state.wallBays,
            wallModules: state.wallModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
            deskOffsetXCm: state.deskOffsetXCm,
          });
          playSnapSound(collision.collidingObstacleIds.includes(id) ? "warn" : "snap");
          return {
            ...withHistory(state, opts?.discrete ? undefined : `obs:${id}`),
            obstacles: nextObstacles,
          };
        }),

      removeObstacle: (id) =>
        set((state) => {
          playSnapSound("snap");
          return {
            ...withHistory(state),
            obstacles: state.obstacles.filter((o) => o.id !== id),
            selectedTarget:
              state.selectedTarget?.type === "obstacle" &&
              state.selectedTarget.obstacleId === id
                ? null
                : state.selectedTarget,
          };
        }),

      addPlacedItemAt: (skuId, rawX, rawY, overrideXCm, overrideZCm, extra) => {
        const item = catalogItemsBySku[skuId];
        if (!item) return null;
        const state = get();
        const snapped = computeSnapPosition(
          skuId,
          rawX,
          rawY,
          deskSpanToLegacyWidth(state.deskLength),
          state.placedItems
        );
        const instanceId = makeInstanceId(skuId);
        const zIndex = state.nextZIndex + 1;
        const xCm =
          typeof overrideXCm === "number"
            ? snap5Cm(overrideXCm)
            : snap5Cm(((snapped.x - 50) / 70) * state.deskLength);
        const defaultZ =
          item.category === "monitor_riser" || item.category === "monitor_display"
            ? -15
            : item.category === "headphone_hook" ||
                item.category === "small_hook" ||
                item.category === "storage_box"
              ? -34
              : extra?.mountZone === "shelf"
                ? -30
                : 4;
        const newItem: PlacedItem = {
          instanceId,
          skuId,
          variantId: item.defaultVariantId,
          x:
            typeof overrideXCm === "number"
              ? Math.max(2, Math.min(98, 50 + (xCm / Math.max(120, state.deskLength)) * 70))
              : snapped.x,
          y: snapped.y,
          xCm,
          zCm: typeof overrideZCm === "number" ? overrideZCm : defaultZ,
          yCm: extra?.yCm,
          mountZone:
            extra?.mountZone ??
            (item.category === "headphone_hook" ||
            item.category === "small_hook" ||
            item.category === "storage_box"
              ? "pegboard"
              : "desktop"),
          wallModuleId: extra?.wallModuleId,
          buyPhase: "phase_1",
          zIndex,
          scale: 1,
          snappedTarget: extra?.snappedTarget ?? snapped.snappedTarget,
        };
        playSnapSound("place");
        set({
          ...withHistory(state),
          placedItems: [...state.placedItems, newItem],
          nextZIndex: zIndex,
          selectedTarget: { type: "instance", instanceId },
          lastDroppedInstanceId: instanceId,
          lastPlacedTarget: { id: instanceId, at: Date.now() },
          statusToast:
            extra?.snappedTarget ??
            snapped.snappedTarget ??
            `Placed ${item.shortName}`,
        });
        return instanceId;
      },

      quickAddPlacedItem: (skuId) => {
        const item = catalogItemsBySku[skuId];
        if (!item) return null;

        if (item.category === "desk_top") {
          const length: DeskSpanCm =
            item.dimensionsCm.w >= 220
              ? 220
              : item.dimensionsCm.w >= 210
                ? 210
                : item.dimensionsCm.w >= 180
                  ? 180
                  : item.dimensionsCm.w >= 160
                    ? 160
                    : 120;
          playSnapSound("place");
          set((state) => ({
            ...withHistory(state),
            hasDesk: true,
            deskLength: length,
            wallWidthCm: Math.max(state.wallWidthCm, length),
            selectedTarget: { type: "desk_top" },
            lastPlacedTarget: { id: "desk_top", at: Date.now() },
            statusToast: `Desktop span set to ${length}cm`,
          }));
          return null;
        }
        if (item.category === "desk_frame") {
          get().setHasDesk(true);
          set({
            selectedTarget: { type: "desk_frame" },
          });
          return null;
        }
        if (item.category === "pillar") {
          get().addWallBay(60);
          return null;
        }
        const bayIdx = Math.max(
          0,
          Math.min(Math.max(0, get().wallBays.length - 1), get().activeBayIndex)
        );
        if (item.category === "overhead_shelf" || item.category === "u_shelf") {
          get().addWallModule(bayIdx, "shelf");
          return null;
        }
        if (item.category === "slanted_shelf") {
          get().addWallModule(bayIdx, "slanted_shelf");
          return null;
        }
        if (item.category === "rail_bar") {
          get().addWallModule(bayIdx, "rail_bar");
          return null;
        }
        if (item.category === "pegboard") {
          get().addWallModule(bayIdx, "pegboard");
          return null;
        }
        if (item.category === "cabinet_drawer") {
          get().addWallModule(bayIdx, "drawer_cabinet");
          return null;
        }
        if (item.category === "cabinet_glass") {
          get().addWallModule(bayIdx, "glass_cabinet");
          return null;
        }

        const state = get();
        const shelfHosts = state.wallModules.filter(
          (m) => m.type === "shelf" || m.type === "drawer_cabinet"
        );
        const isPegAcc =
          skuId === "RND-HOK-01" ||
          skuId === "RND-HK-SMALL" ||
          skuId === "RND-BOX-ORG";

        const { bays } = computeBayBoundsCm(state.wallBays);
        const dims = item.dimensionsCm;
        const wCm = dims.w;
        const dCm = dims.d;

        // Pegboard accessories: snap to real pegboard hole slots without overlapping other hooks
        if (isPegAcc) {
          const pegHosts = state.wallModules.filter((m) => m.type === "pegboard");
          if (pegHosts.length === 0) {
            playSnapSound("warn");
            set({ statusToast: "Add a Steel Pegboard first for pegboard hooks & bins" });
            return null;
          }
          const offsets = [-20, 20, -10, 10, 0, 30, -30, 25, -25, 35, -35];
          const rowDeltas = [-5, 8, -12, 14];
          for (let attempt = 0; attempt < pegHosts.length; attempt++) {
            const host = pegHosts[(state.activeBayIndex + attempt) % pegHosts.length];
            const bay = bays[host.bayIndex];
            if (!bay) continue;
            for (const dy of rowDeltas) {
              for (const off of offsets) {
                const cx = snap5Cm(bay.centerCm + off);
                if (cx < bay.leftCm + 8 || cx > bay.rightCm - 8) continue;
                const cy = snap5Cm(
                  Math.max(host.yCm - 15, Math.min(host.yCm + 15, host.yCm + dy))
                );
                const overlapsPeg = state.placedItems.some((p) => {
                  if ((p.mountZone ?? "desktop") !== "pegboard") return false;
                  if (p.wallModuleId && p.wallModuleId !== host.id) return false;
                  const pc = catalogItemsBySku[p.skuId];
                  return (
                    Math.abs(p.xCm - cx) <
                      ((pc?.dimensionsCm.w ?? 10) + wCm) / 2 - 2 &&
                    Math.abs((p.yCm ?? host.yCm) - cy) <
                      ((pc?.dimensionsCm.h ?? 10) + dims.h) / 2 - 2
                  );
                });
                if (overlapsPeg) continue;
                return get().addPlacedItemAt(skuId, 50, 40, cx, -34, {
                  yCm: cy,
                  mountZone: "pegboard",
                  wallModuleId: host.id,
                  snappedTarget: `Snapped to Pegboard (Section ${host.bayIndex + 1})`,
                });
              }
            }
          }
          playSnapSound("warn");
          set({ statusToast: "Pegboard is full — remove a hook first" });
          return null;
        }

        // Build ordered candidate surfaces (desktop first when desk exists, else shelves first)
        type SurfaceCand =
          | { kind: "desktop" }
          | { kind: "shelf"; host: WallModule }
          | { kind: "floor" };
        const surfaces: SurfaceCand[] = [];
        const pushShelves = () => {
          for (const h of shelfHosts) surfaces.push({ kind: "shelf", host: h });
        };
        if (state.hasDesk) {
          surfaces.push({ kind: "desktop" });
          pushShelves();
        } else {
          pushShelves();
          surfaces.push({ kind: "floor" });
        }

        const isBackItem =
          item.category === "monitor_riser" || item.category === "monitor_display";

        for (const surf of surfaces) {
          if (surf.kind === "desktop") {
            const maxAbsX = Math.max(0, state.deskLength / 2 - wCm / 2 - 2);
            const minZ = -state.deskDepthCm / 2 + dCm / 2 + 2;
            const maxZ = state.deskDepthCm / 2 - dCm / 2 - 2;
            if (minZ > maxZ) continue;
            const zRows = isBackItem
              ? [Math.max(minZ, Math.min(maxZ, -15))]
              : [-14, 2, -24, 10]
                  .map((z) => Math.max(minZ, Math.min(maxZ, z)))
                  .filter((z, i, arr) => arr.indexOf(z) === i);

            for (let dx = 0; dx <= maxAbsX; dx += 5) {
              for (const sign of dx === 0 ? [1] : [-1, 1]) {
                const cx = snap5Cm(sign * dx);
                for (const cz of zRows) {
                  const ov = checkSurfacePropOverlapCm({
                    candidateXCm: cx,
                    candidateZCm: cz,
                    candidateWidthCm: wCm,
                    candidateDepthCm: dCm,
                    candidateSkuId: skuId,
                    mountZone: "desktop",
                    placedItems: state.placedItems,
                  });
                  if (ov.overlaps) continue;
                  const instanceId = makeInstanceId(skuId);
                  const zIndex = state.nextZIndex + 1;
                  const newItem: PlacedItem = {
                    instanceId,
                    skuId,
                    variantId: item.defaultVariantId,
                    x: 50 + (cx / Math.max(120, state.deskLength)) * 60,
                    y: 62,
                    xCm: cx,
                    zCm: cz,
                    mountZone: "desktop",
                    buyPhase: "phase_1",
                    zIndex,
                    scale: 1,
                    snappedTarget: "Placed on desktop",
                  };
                  playSnapSound("place");
                  set({
                    ...withHistory(state),
                    placedItems: [...state.placedItems, newItem],
                    nextZIndex: zIndex,
                    selectedTarget: { type: "instance", instanceId },
                    lastDroppedInstanceId: instanceId,
                    lastPlacedTarget: { id: instanceId, at: Date.now() },
                    statusToast: `Added ${item.shortName} · Placed on desktop`,
                  });
                  return instanceId;
                }
              }
            }
          } else if (surf.kind === "shelf") {
            const host = surf.host;
            const bay = bays[host.bayIndex];
            if (!bay || wCm > bay.widthCm - 4) continue;
            const minX = bay.leftCm + wCm / 2 + 1;
            const maxX = bay.rightCm - wCm / 2 - 1;
            if (minX > maxX) continue;
            for (let dx = 0; dx <= bay.widthCm; dx += 5) {
              for (const sign of dx === 0 ? [1] : [-1, 1]) {
                const rawX = bay.centerCm + sign * dx;
                if (rawX < minX - 4 || rawX > maxX + 4) continue;
                const cx = snap5Cm(Math.max(minX, Math.min(maxX, rawX)));
                const ov = checkSurfacePropOverlapCm({
                  candidateXCm: cx,
                  candidateZCm: -28,
                  candidateWidthCm: wCm,
                  candidateDepthCm: dCm,
                  candidateSkuId: skuId,
                  mountZone: "shelf",
                  hostWallModuleId: host.id,
                  placedItems: state.placedItems,
                });
                if (ov.overlaps) continue;
                const instanceId = makeInstanceId(skuId);
                const zIndex = state.nextZIndex + 1;
                const newItem: PlacedItem = {
                  instanceId,
                  skuId,
                  variantId: item.defaultVariantId,
                  x: 50,
                  y: 42,
                  xCm: cx,
                  zCm: -28,
                  yCm: getHostSurfaceYCm(host),
                  mountZone: "shelf",
                  wallModuleId: host.id,
                  buyPhase: "phase_1",
                  zIndex,
                  scale: 1,
                  snappedTarget: `Snapped to Section ${host.bayIndex + 1} Shelf`,
                };
                playSnapSound("place");
                set({
                  ...withHistory(state),
                  placedItems: [...state.placedItems, newItem],
                  nextZIndex: zIndex,
                  selectedTarget: { type: "instance", instanceId },
                  lastDroppedInstanceId: instanceId,
                  lastPlacedTarget: { id: instanceId, at: Date.now() },
                  statusToast: `Added ${item.shortName} · Section ${host.bayIndex + 1} shelf`,
                });
                return instanceId;
              }
            }
          } else {
            // Floor fallback (only sensible freestanding props) along the open wall floor
            const minX = -state.wallWidthCm / 2 + wCm / 2 + 6;
            const maxX = state.wallWidthCm / 2 - wCm / 2 - 6;
            if (minX > maxX) continue;
            for (let x = minX; x <= maxX; x += 10) {
              const cx = snap5Cm(x);
              const ov = checkSurfacePropOverlapCm({
                candidateXCm: cx,
                candidateZCm: 34,
                candidateWidthCm: wCm,
                candidateDepthCm: dCm,
                candidateSkuId: skuId,
                mountZone: "floor",
                placedItems: state.placedItems,
              });
              if (ov.overlaps) continue;
              return get().addPlacedItemAt(skuId, 50, 78, cx, 34, {
                yCm: 0,
                mountZone: "floor",
                snappedTarget: `Placed ${item.shortName} on floor`,
              });
            }
          }
        }

        playSnapSound("warn");
        set({ statusToast: `No free spot for ${item.shortName} — move or remove an item first` });
        return null;
      },

      updatePlacedItemPosition: (instanceId, x, y, snappedTarget) =>
        set((state) => ({
          ...withHistory(state, `pos2d:${instanceId}`),
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId
              ? {
                  ...p,
                  x,
                  y,
                  xCm: snap5Cm(((x - 50) / 70) * state.deskLength),
                  snappedTarget: snappedTarget ?? p.snappedTarget,
                }
              : p
          ),
          statusToast: snappedTarget ?? state.statusToast,
        })),

      updatePlacedItem3D: (instanceId, xCm, zCm) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state, `pos3d:${instanceId}`),
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId
              ? { ...p, xCm: snap5Cm(xCm), zCm: snap5Cm(zCm) }
              : p
          ),
        }));
      },

      updatePlacedItemVariant: (instanceId, variantId) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId ? { ...p, variantId } : p
          ),
        }));
      },

      setPlacedItemPhase: (instanceId, phase) => {
        const ids = new Set(Array.isArray(instanceId) ? instanceId : [instanceId]);
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          placedItems: state.placedItems.map((p) =>
            ids.has(p.instanceId) ? { ...p, buyPhase: phase } : p
          ),
          statusToast:
            phase === "phase_2"
              ? "Item moved to Phase 2 · Plan for Later"
              : "Item active in Phase 1 · Buy Now",
        }));
      },

      setPlacedItemMount: (instanceId, patch, opts) => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state, opts?.discrete ? undefined : `mount:${instanceId}`),
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId
              ? {
                  ...p,
                  ...patch,
                  xCm:
                    typeof patch.xCm === "number" ? snap5Cm(patch.xCm) : p.xCm,
                }
              : p
          ),
        }));
      },

      duplicatePlacedItem: (instanceId) => {
        const state = get();
        const src = state.placedItems.find((p) => p.instanceId === instanceId);
        if (!src) return;
        const cat = catalogItemsBySku[src.skuId];
        const wCm = cat?.dimensionsCm.w ?? 20;
        const dCm = cat?.dimensionsCm.d ?? 18;
        const zone = src.mountZone ?? "desktop";

        if (zone === "pegboard") {
          const host =
            (src.wallModuleId
              ? state.wallModules.find((m) => m.id === src.wallModuleId)
              : undefined) ?? state.wallModules.find((m) => m.type === "pegboard");
          const bay = host ? computeBayBoundsCm(state.wallBays).bays[host.bayIndex] : undefined;
          if (host && bay) {
            for (let off = 15; off <= 70; off += 10) {
              for (const sign of [1, -1]) {
                const cx = snap5Cm(Math.max(bay.leftCm + 8, Math.min(bay.rightCm - 8, src.xCm + sign * off)));
                const overlaps = state.placedItems.some((p) => {
                  if (p.instanceId === src.instanceId) return false;
                  if ((p.mountZone ?? "desktop") !== "pegboard") return false;
                  if (p.wallModuleId && p.wallModuleId !== host.id) return false;
                  const pc = catalogItemsBySku[p.skuId];
                  return (
                    Math.abs(p.xCm - cx) < ((pc?.dimensionsCm.w ?? 10) + wCm) / 2 - 2 &&
                    Math.abs((p.yCm ?? host.yCm) - (src.yCm ?? host.yCm)) <
                      ((pc?.dimensionsCm.h ?? 10) + (cat?.dimensionsCm.h ?? 10)) / 2 - 2
                  );
                });
                if (overlaps) continue;
                const copyId = makeInstanceId(src.skuId);
                const nextZ = state.nextZIndex + 1;
                playSnapSound("place");
                set({
                  ...withHistory(state),
                  placedItems: [
                    ...state.placedItems,
                    {
                      ...src,
                      instanceId: copyId,
                      xCm: cx,
                      wallModuleId: host.id,
                      zIndex: nextZ,
                      snappedTarget: "Duplicated on pegboard",
                    },
                  ],
                  nextZIndex: nextZ,
                  selectedTarget: { type: "instance", instanceId: copyId },
                  lastDroppedInstanceId: copyId,
                  lastPlacedTarget: { id: copyId, at: Date.now() },
                  statusToast: "Duplicated item on pegboard",
                });
                return;
              }
            }
          }
          playSnapSound("warn");
          set({ statusToast: "No free space nearby on the pegboard" });
          return;
        }

        if (zone === "floor") {
          for (let off = 25; off <= state.wallWidthCm; off += 15) {
            for (const sign of [1, -1]) {
              const cx = snap5Cm(
                Math.max(
                  -state.wallWidthCm / 2 + wCm / 2,
                  Math.min(state.wallWidthCm / 2 - wCm / 2, src.xCm + sign * off)
                )
              );
              const ov = checkSurfacePropOverlapCm({
                candidateXCm: cx,
                candidateZCm: src.zCm,
                candidateWidthCm: wCm,
                candidateDepthCm: dCm,
                candidateSkuId: src.skuId,
                mountZone: "floor",
                placedItems: state.placedItems,
              });
              if (ov.overlaps) continue;
              const copyId = makeInstanceId(src.skuId);
              const nextZ = state.nextZIndex + 1;
              playSnapSound("place");
              set({
                ...withHistory(state),
                placedItems: [
                  ...state.placedItems,
                  {
                    ...src,
                    instanceId: copyId,
                    xCm: cx,
                    zCm: src.zCm,
                    yCm: 0,
                    mountZone: "floor",
                    wallModuleId: undefined,
                    zIndex: nextZ,
                    snappedTarget: "Duplicated on floor",
                  },
                ],
                nextZIndex: nextZ,
                selectedTarget: { type: "instance", instanceId: copyId },
                lastDroppedInstanceId: copyId,
                lastPlacedTarget: { id: copyId, at: Date.now() },
                statusToast: "Duplicated item on floor",
              });
              return;
            }
          }
          playSnapSound("warn");
          set({ statusToast: "No free floor spot nearby" });
          return;
        }

        const hostMod =
          zone === "shelf" && src.wallModuleId
            ? state.wallModules.find((m) => m.id === src.wallModuleId)
            : undefined;
        const hostBay =
          hostMod !== undefined
            ? computeBayBoundsCm(state.wallBays).bays[hostMod.bayIndex]
            : undefined;

        const minX = hostBay
          ? hostBay.leftCm + wCm / 2
          : -state.deskLength / 2 + wCm / 2;
        const maxX = hostBay
          ? hostBay.rightCm - wCm / 2
          : state.deskLength / 2 - wCm / 2;

        for (let off = 15; off <= state.deskLength; off += 10) {
          for (const sign of [1, -1]) {
            const rawX = src.xCm + sign * off;
            if (rawX < minX - 1 || rawX > maxX + 1) continue;
            const cx = snap5Cm(Math.max(minX, Math.min(maxX, rawX)));
            const cz = hostBay
              ? -28
              : Math.max(-state.deskDepthCm / 2 + dCm / 2, Math.min(state.deskDepthCm / 2 - dCm / 2, src.zCm));
            const ov = checkSurfacePropOverlapCm({
              candidateXCm: cx,
              candidateZCm: cz,
              candidateWidthCm: wCm,
              candidateDepthCm: dCm,
              candidateSkuId: src.skuId,
              mountZone: zone === "shelf" ? "shelf" : "desktop",
              hostWallModuleId: hostMod?.id,
              placedItems: state.placedItems,
            });
            if (ov.overlaps) continue;

            const copyId = makeInstanceId(src.skuId);
            const nextZ = state.nextZIndex + 1;
            playSnapSound("place");
            set({
              ...withHistory(state),
              placedItems: [
                ...state.placedItems,
                {
                  ...src,
                  instanceId: copyId,
                  xCm: cx,
                  zCm: cz,
                  yCm: hostMod ? getHostSurfaceYCm(hostMod) : src.yCm,
                  zIndex: nextZ,
                  snappedTarget: "Duplicated module",
                },
              ],
              nextZIndex: nextZ,
              selectedTarget: { type: "instance", instanceId: copyId },
              lastDroppedInstanceId: copyId,
              lastPlacedTarget: { id: copyId, at: Date.now() },
              statusToast: "Duplicated selected item",
            });
            return;
          }
        }

        playSnapSound("warn");
        set({ statusToast: `Surface is full — no free spot to duplicate ${cat?.shortName ?? "item"}` });
      },

      removePlacedItem: (instanceId) =>
        set((state) => {
          playSnapSound("snap");
          return {
            ...withHistory(state),
            placedItems: state.placedItems.filter((p) => p.instanceId !== instanceId),
            selectedTarget:
              state.selectedTarget?.type === "instance" &&
              state.selectedTarget.instanceId === instanceId
                ? null
                : state.selectedTarget,
          };
        }),

      bringToFront: (instanceId) =>
        set((state) => {
          const nextZ = state.nextZIndex + 1;
          return {
            nextZIndex: nextZ,
            placedItems: state.placedItems.map((p) =>
              p.instanceId === instanceId ? { ...p, zIndex: nextZ } : p
            ),
          };
        }),

      applyAiRecommendation: (opt) =>
        set((state) => {
          playSnapSound("place");
          const desktop: PlacedItem[] = opt.desktopSkus.map((d, i) => ({
            instanceId: makeInstanceId(d.skuId),
            skuId: d.skuId,
            variantId: d.variantId,
            x: 50 + (d.xCm / opt.deskLength) * 70,
            y: 65,
            xCm: d.xCm,
            zCm: d.zCm,
            mountZone: "desktop",
            buyPhase: "phase_1",
            zIndex: 25 + i,
            scale: 1,
            snappedTarget: "Auto-placed by Space Solver",
          }));
          return {
            ...withHistory(state),
            studioMode: "build",
            hasDesk: true,
            deskLength: opt.deskLength,
            deskDepthCm: 76,
            deskOffsetXCm: 0,
            wallWidthCm: Math.max(state.wallWidthCm, opt.deskLength),
            deskTopVariantId: opt.woodFinish,
            deskFrameVariantId: opt.metalFinish,
            mountMode: opt.mountMode,
            pillarHeightCm: opt.pillarHeightCm,
            wallBays: opt.wallBays,
            wallModules: opt.wallModules.map((m) => ({
              ...m,
              id: makeInstanceId("wm"),
              buyPhase: "phase_1",
            })),
            placedItems: desktop,
            selectedTarget: null,
            cameraPreset: "hero",
            statusToast: `Applied setup: ${opt.title}`,
          };
        }),

      loadDemoPreset: () => {
        get().applyRoomSetup("gaming_work");
      },

      clearPlacedItems: () => {
        playSnapSound("snap");
        set((state) => ({
          ...withHistory(state),
          wallBays: [],
          wallModules: [],
          placedItems: [],
          obstacles: [],
          selectedTarget: null,
          lastDroppedInstanceId: null,
          statusToast: "Cleared wall setup — pillars removed from cart too",
        }));
      },

      exportConfigJson: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 2,
            roomSetupId: s.roomSetupId,
            wallWidthCm: s.wallWidthCm,
            ceilingHeightCm: s.ceilingHeightCm,
            hasDesk: s.hasDesk,
            deskLength: s.deskLength,
            deskDepthCm: s.deskDepthCm,
            deskOffsetXCm: s.deskOffsetXCm,
            deskTopVariantId: s.deskTopVariantId,
            deskFrameVariantId: s.deskFrameVariantId,
            deskPhase: s.deskPhase,
            mountMode: s.mountMode,
            pillarHeightCm: s.pillarHeightCm,
            wallBays: s.wallBays,
            wallModules: s.wallModules,
            placedItems: s.placedItems,
            obstacles: s.obstacles,
            roomPresetId: s.roomPresetId,
          },
          null,
          2
        );
      },

      importConfigJson: (raw) => {
        try {
          const parsed = JSON.parse(raw) as Partial<DeskGameStoreState>;
          if (!parsed || typeof parsed.deskLength !== "number") return false;
          set((state) => ({
            ...withHistory(state),
            roomSetupId: parsed.roomSetupId ?? "gaming_work",
            activeCreatorPresetId: parsed.roomSetupId ?? "gaming_work",
            wallWidthCm:
              typeof parsed.wallWidthCm === "number"
                ? clampWallWidthCm(parsed.wallWidthCm)
                : 240,
            ceilingHeightCm:
              typeof parsed.ceilingHeightCm === "number"
                ? clampCeilingHeightCm(parsed.ceilingHeightCm)
                : 260,
            hasDesk: typeof parsed.hasDesk === "boolean" ? parsed.hasDesk : true,
            deskLength: parsed.deskLength,
            deskDepthCm:
              typeof parsed.deskDepthCm === "number" ? parsed.deskDepthCm : 76,
            deskOffsetXCm:
              typeof parsed.deskOffsetXCm === "number" ? snap5Cm(parsed.deskOffsetXCm) : 0,
            deskTopVariantId: parsed.deskTopVariantId ?? "walnut",
            deskFrameVariantId: parsed.deskFrameVariantId ?? "matte_black",
            deskPhase: parsed.deskPhase ?? "phase_1",
            mountMode: parsed.mountMode ?? "wall_track",
            pillarHeightCm: parsed.pillarHeightCm ?? 150,
            wallBays: Array.isArray(parsed.wallBays)
              ? parsed.wallBays
              : [{ widthCm: 80 }, { widthCm: 60 }],
            wallModules: Array.isArray(parsed.wallModules) ? parsed.wallModules : [],
            placedItems: Array.isArray(parsed.placedItems) ? parsed.placedItems : [],
            obstacles: Array.isArray(parsed.obstacles) ? parsed.obstacles : [],
            roomPresetId: parsed.roomPresetId ?? "limewash",
            selectedTarget: null,
            dragSession: null,
            pendingDragPlacement: null,
            statusToast: "Imported saved configuration",
          }));
          return true;
        } catch {
          return false;
        }
      },

      getShareConfigToken: () => {
        const s = get();
        const payload: SerializedSandboxPayload = {
          v: 2,
          rs: s.roomSetupId,
          ww: s.wallWidthCm,
          ch: s.ceilingHeightCm,
          hd: s.hasDesk,
          dl: s.deskLength,
          dd: s.deskDepthCm,
          ...(s.deskOffsetXCm ? { dx: s.deskOffsetXCm } : {}),
          dt: s.deskTopVariantId,
          df: s.deskFrameVariantId,
          dp: s.deskPhase,
          mm: s.mountMode,
          ph: s.pillarHeightCm,
          rp: s.roomPresetId,
          wb: s.wallBays.map((b) => b.widthCm),
          wm: s.wallModules.map((m) => ({
            i: m.id,
            b: m.bayIndex,
            t: m.type,
            y: m.yCm,
            ...(m.depthCm ? { d: m.depthCm } : {}),
            f: m.finishId,
            o: m.isOpen,
            p: m.buyPhase,
          })),
          pi: s.placedItems.map((p) => ({
            i: p.instanceId,
            s: p.skuId,
            v: p.variantId,
            x: p.x,
            y: p.y,
            xc: p.xCm,
            zc: p.zCm,
            yc: p.yCm,
            mz: p.mountZone,
            wm: p.wallModuleId,
            ...(p.rotationDeg ? { r: p.rotationDeg } : {}),
            p: p.buyPhase,
          })),
          ob: s.obstacles.map((o) => ({
            i: o.id,
            t: o.type,
            l: o.label,
            x: o.xCm,
            y: o.yCm,
            w: o.widthCm,
            h: o.heightCm,
          })),
        };
        return encodeSandboxConfig(payload);
      },

      hydrateFromQuery: (cfgToken) => {
        const parsed = decodeSandboxConfig(cfgToken);
        if (!parsed) return false;
        set({
          roomSetupId: parsed.rs ?? "gaming_work",
          activeCreatorPresetId: parsed.rs ?? "gaming_work",
          wallWidthCm: clampWallWidthCm(parsed.ww ?? 240),
          ceilingHeightCm: clampCeilingHeightCm(parsed.ch ?? 260),
          hasDesk: typeof parsed.hd === "boolean" ? parsed.hd : true,
          deskLength: parsed.dl ?? 180,
          deskDepthCm: parsed.dd ?? 76,
          deskOffsetXCm: typeof parsed.dx === "number" ? snap5Cm(parsed.dx) : 0,
          deskTopVariantId: parsed.dt ?? "walnut",
          deskFrameVariantId: parsed.df ?? "matte_black",
          deskPhase: parsed.dp ?? "phase_1",
          mountMode: parsed.mm ?? "wall_track",
          pillarHeightCm: parsed.ph ?? 150,
          roomPresetId: parsed.rp ?? "limewash",
          customRoomImageUrl: null,
          customWallHex: null,
          customWallIsDark: Boolean(getRoomPreset(parsed.rp ?? "limewash").isDarkWall),
          wallBays: parsed.wb.map((w) => ({ widthCm: w === 60 ? 60 : 80 })),
          wallModules: parsed.wm.map((m) => ({
            id: m.i,
            bayIndex: m.b,
            type: m.t,
            yCm: m.y,
            ...(m.d === 20 || m.d === 30 ? { depthCm: m.d } : {}),
            finishId: m.f as WallModule["finishId"],
            isOpen: m.o,
            buyPhase: m.p ?? "phase_1",
          })),
          placedItems: (parsed.pi ?? []).map((p, idx) => ({
            instanceId: p.i,
            skuId: p.s,
            variantId: p.v,
            x: p.x,
            y: p.y,
            xCm: p.xc,
            zCm: p.zc,
            yCm: p.yc,
            mountZone: p.mz ?? "desktop",
            wallModuleId: p.wm,
            rotationDeg: typeof p.r === "number" ? p.r : 0,
            buyPhase: p.p ?? "phase_1",
            zIndex: 25 + idx,
            scale: 1,
          })),
          obstacles: (parsed.ob ?? []).map((o) => ({
            id: o.i,
            type: o.t,
            label: o.l,
            xCm: o.x,
            yCm: o.y,
            widthCm: o.w,
            heightCm: o.h,
          })),
          selectedTarget: null,
          past: [],
          future: [],
          dragSession: null,
          pendingDragPlacement: null,
          statusToast: "Restored shared studio setup from link",
        });
        return true;
      },

      setSelectedTarget: (target) => set({ selectedTarget: target }),
      setActiveDockTab: (tab) => set({ activeDockTab: tab }),
      setBomDrawerOpen: (open) =>
        set(open ? { bomDrawerOpen: open, tapToPlaceSku: null } : { bomDrawerOpen: open }),
      setPosterModalOpen: (open) =>
        set(
          open
            ? { posterModalOpen: true, tapToPlaceSku: null }
            : { posterModalOpen: false, captureRequestedAt: 0 }
        ),
      setPanelOpen: (open) => set({ panelOpen: open }),
      requestPosterCapture: () =>
        set((state) =>
          state.viewDimension === "2d"
            ? { posterSnapshotDataUrl: null, posterModalOpen: true, captureRequestedAt: 0 }
            : { captureRequestedAt: Date.now() }
        ),
      completePosterCapture: (dataUrl) =>
        set({
          posterSnapshotDataUrl: dataUrl,
          posterModalOpen: true,
          captureRequestedAt: 0,
        }),
      setPosterSnapshotDataUrl: (dataUrl) => set({ posterSnapshotDataUrl: dataUrl }),
      clearStatusToast: () => set({ statusToast: null }),
    }),
    {
      name: "rendly-studio-config-v4",
      version: 5,
      migrate: (persisted: unknown) => {
        const st = (persisted as Record<string, unknown>) ?? {};
        return {
          ...st,
          deskOffsetXCm:
            typeof st.deskOffsetXCm === "number" ? st.deskOffsetXCm : 0,
        };
      },
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          setAudioMuted(Boolean(state.soundMuted));
          if ((state.studioMode as string) === "supply_trace") {
            state.setStudioMode("build");
          }
        }
      },
      partialize: (state) => ({
        studioMode: state.studioMode,
        viewDimension: state.viewDimension,
        roomSetupId: state.roomSetupId,
        wallWidthCm: state.wallWidthCm,
        ceilingHeightCm: state.ceilingHeightCm,
        roomPresetId: state.roomPresetId,
        hasDesk: state.hasDesk,
        deskLength: state.deskLength,
        deskDepthCm: state.deskDepthCm,
        deskOffsetXCm: state.deskOffsetXCm,
        deskTopVariantId: state.deskTopVariantId,
        deskFrameVariantId: state.deskFrameVariantId,
        deskPhase: state.deskPhase,
        mountMode: state.mountMode,
        pillarHeightCm: state.pillarHeightCm,
        wallBays: state.wallBays,
        wallModules: state.wallModules,
        obstacles: state.obstacles,
        placedItems: state.placedItems,
        showRulers: state.showRulers,
        lampOn: state.lampOn,
        soundMuted: state.soundMuted,
      }),
    }
  )
);

export interface BomLineItem {
  key: string;
  skuId: string;
  name: string;
  variantId: string;
  variantLabel: string;
  shopifyVariantId?: string;
  colorHex: string;
  dimensionsCm: { w: number; d: number; h: number };
  unitPriceUsd: number;
  quantity: number;
  subtotalUsd: number;
  isOwnedPlaceholder: boolean;
  isBaseStructure: boolean;
  buyPhase: BuyPhase;
  instanceIds: string[];
  moduleIds?: string[];
  supplierNote?: string;
  offerId?: string;
  supplierSkuCode?: string;
  unitCostCny?: number;
  observedPriceCny?: string | null;
  priceBasis?: "detail_sku" | "listing_promo" | "pending_detail" | "owned";
}

export function computeBomSummary(state: {
  hasDesk?: boolean;
  deskPhase?: BuyPhase;
  deskLength: DeskSpanCm;
  deskDepthCm?: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  wallBays?: WallBaySpec[];
  wallModules?: WallModule[];
  placedItems: PlacedItem[];
}) {
  const lines: BomLineItem[] = [];
  const hasDesk = state.hasDesk !== false;
  // Business refocus: customers bring their own desk -> Desk is a $0 Reference Desk
  // excluded from billable cart lines, totals, and Shopify cart URLs.
  const referenceDeskWidthCm = hasDesk ? state.deskLength : null;

  // Wall track pillars: belong to Phase 1 unless ALL wall modules are deferred to Phase 2
  const bays = state.wallBays ?? [];
  const mods = state.wallModules ?? [];
  let railFrameCount = 0;
  let railFrameTotalUsd = 0;
  if (bays.length > 0 && mods.length > 0) {
    const pilItem = catalogItemsBySku["RND-PIL-SLIM"];
    if (pilItem) {
      const v =
        pilItem.variants.find((x) => x.id === state.deskFrameVariantId) ??
        pilItem.variants[0];
      const allModsPhase2 =
        mods.length > 0 && mods.every((m) => m.buyPhase === "phase_2");
      const pillarPhase: BuyPhase = allModsPhase2 ? "phase_2" : "phase_1";
      const qty = bays.length + 1;
      railFrameCount = qty;
      railFrameTotalUsd = pilItem.priceUsd * qty;
      lines.push({
        key: `${pilItem.sku_id}:${v.id}:${pillarPhase}`,
        skuId: pilItem.sku_id,
        name: pilItem.name,
        variantId: v.id,
        variantLabel: v.enLabel ?? v.label,
        shopifyVariantId: v.shopifyVariantId,
        colorHex: v.colorHex,
        dimensionsCm: pilItem.dimensionsCm,
        unitPriceUsd: pilItem.priceUsd,
        quantity: qty,
        subtotalUsd: pilItem.priceUsd * qty,
        isOwnedPlaceholder: false,
        isBaseStructure: true,
        buyPhase: pillarPhase,
        instanceIds: [],
        supplierNote: pilItem.supplier?.supplierName,
        observedPriceCny: pilItem.supplier?.observedPriceCny,
        priceBasis: pilItem.supplier?.priceBasis,
      });
    }
  }

  // Wall modules grouped by SKU + variant + phase
  const wallGrouped = new Map<string, BomLineItem>();
  for (const mod of mods) {
    const bay = bays[mod.bayIndex];
    const widthCm = bay?.widthCm ?? 80;
    const phase: BuyPhase = mod.buyPhase ?? "phase_1";
    const depthCm = mod.depthCm === 20 ? 20 : 30;
    const skuId =
      mod.type === "shelf"
        ? widthCm === 60
          ? depthCm === 20
            ? "RND-USHF-6020"
            : "RND-SHF-60"
          : depthCm === 20
            ? "RND-USHF-8020"
            : "RND-SHF-80"
        : mod.type === "slanted_shelf"
          ? widthCm === 60
            ? "RND-SLNT-60"
            : "RND-SLNT-80"
          : mod.type === "rail_bar"
            ? widthCm === 60
              ? "RND-RAILBAR-60"
              : "RND-RAILBAR-80"
            : mod.type === "drawer_cabinet"
              ? "RND-DRW-80"
              : mod.type === "glass_cabinet"
                ? "RND-CAB-80"
                : widthCm === 60
                  ? "RND-PEG-6060"
                  : "RND-PEG-8060";
    const item = catalogItemsBySku[skuId];
    if (!item) continue;
    const preferredFinish =
      mod.finishId ??
      (mod.type === "pegboard"
        ? "warm_white"
        : mod.type === "rail_bar"
          ? state.deskFrameVariantId
          : state.deskTopVariantId);
    const v =
      item.variants.find((x) => x.id === preferredFinish) ??
      item.variants.find((x) => x.id === item.defaultVariantId) ??
      item.variants[0];
    const key = `wall:${skuId}:${v.id}:${phase}`;
    const existing = wallGrouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.subtotalUsd = existing.unitPriceUsd * existing.quantity;
      existing.moduleIds = [...(existing.moduleIds ?? []), mod.id];
    } else {
      wallGrouped.set(key, {
        key,
        skuId,
        name: item.name,
        variantId: v.id,
        variantLabel: v.enLabel ?? v.label,
        shopifyVariantId: v.shopifyVariantId,
        colorHex: v.colorHex,
        dimensionsCm:
          mod.type === "shelf"
            ? { ...item.dimensionsCm, w: widthCm, d: depthCm }
            : { ...item.dimensionsCm, w: widthCm },
        unitPriceUsd: item.priceUsd,
        quantity: 1,
        subtotalUsd: item.priceUsd,
        isOwnedPlaceholder: false,
        isBaseStructure: true,
        buyPhase: phase,
        instanceIds: [],
        moduleIds: [mod.id],
        supplierNote: item.supplier?.supplierName,
        offerId: item.supplier?.offerId,
        supplierSkuCode: item.supplier?.supplierSkuCode,
        unitCostCny: item.supplier?.unitCostCny,
        observedPriceCny: item.supplier?.observedPriceCny,
        priceBasis: item.supplier?.priceBasis,
      });
    }
  }

  // Placed desktop/shelf/pegboard items grouped by SKU + variant + phase
  const grouped = new Map<string, BomLineItem>();
  for (const placed of state.placedItems) {
    const item = catalogItemsBySku[placed.skuId];
    if (!item) continue;
    const v =
      item.variants.find((x) => x.id === placed.variantId) ?? item.variants[0];
    const phase: BuyPhase = item.isOwnedPlaceholder
      ? "phase_1"
      : (placed.buyPhase ?? "phase_1");
    const key = `${placed.skuId}:${v.id}:${phase}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.subtotalUsd = item.isOwnedPlaceholder
        ? 0
        : existing.unitPriceUsd * existing.quantity;
      existing.instanceIds.push(placed.instanceId);
    } else {
      grouped.set(key, {
        key,
        skuId: placed.skuId,
        name: item.name,
        variantId: v.id,
        variantLabel: v.enLabel ?? v.label,
        shopifyVariantId: v.shopifyVariantId,
        colorHex: v.colorHex,
        dimensionsCm: item.dimensionsCm,
        unitPriceUsd: item.priceUsd,
        quantity: 1,
        subtotalUsd: item.isOwnedPlaceholder ? 0 : item.priceUsd,
        isOwnedPlaceholder: Boolean(item.isOwnedPlaceholder),
        isBaseStructure: false,
        buyPhase: phase,
        instanceIds: [placed.instanceId],
        supplierNote: item.supplier?.supplierName,
        observedPriceCny: item.supplier?.observedPriceCny,
        priceBasis: item.supplier?.priceBasis,
      });
    }
  }

  const allLines = [...lines, ...wallGrouped.values(), ...grouped.values()];
  const phase1Lines = allLines.filter(
    (l) => !l.isOwnedPlaceholder && l.buyPhase === "phase_1"
  );
  const phase2Lines = allLines.filter(
    (l) => !l.isOwnedPlaceholder && l.buyPhase === "phase_2"
  );
  const lifePropLines = allLines.filter((l) => l.isOwnedPlaceholder);

  const phase1TotalUsd = phase1Lines.reduce((acc, l) => acc + l.subtotalUsd, 0);
  const phase2TotalUsd = phase2Lines.reduce((acc, l) => acc + l.subtotalUsd, 0);
  const totalPriceUsd = phase1TotalUsd + phase2TotalUsd;
  const cartQuantity = phase1Lines.reduce((acc, l) => acc + l.quantity, 0);
  const totalPieces = cartQuantity;
  const shopifyCartUrl = buildShopifyCartUrl(phase1Lines);
  const hardwareIncluded = true;

  return {
    lines: allLines,
    phase1Lines,
    phase2Lines,
    lifePropLines,
    phase1TotalUsd,
    phase2TotalUsd,
    totalPriceUsd,
    cartQuantity,
    totalPieces,
    shopifyCartUrl,
    placedCount: state.placedItems.length + mods.length,
    railFrameCount,
    railFrameTotalUsd,
    hardwareIncluded,
    referenceDeskWidthCm,
  };
}
