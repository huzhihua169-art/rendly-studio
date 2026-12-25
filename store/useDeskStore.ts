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
  OBSTACLE_TEMPLATES,
  ROOM_SETUPS,
  snap5Cm,
  type RoomObstacle,
  type SerializedSandboxPayload,
} from "@/lib/sandbox";
import { computeSnapPosition, getSmartClickPlacement } from "@/lib/snapping";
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

interface DeskGameStoreState {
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
  zoomRequest: { seq: number; factor: number } | null;
  showRulers: boolean;
  lampOn: boolean;
  isZooming: boolean;
  soundMuted: boolean;
  leadEmail: string;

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
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  deskPhase: BuyPhase;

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
  setDeskPhase: (phase: BuyPhase) => void;
  applyRoomSetup: (setupId: RoomSetupId) => void;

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
  moveWallModuleY: (moduleId: string, deltaCm: number) => void;
  setWallModulePos: (moduleId: string, bayIndex: number, yCm: number) => void;
  toggleWallModuleOpen: (moduleId: string) => void;
  updateWallModuleFinish: (
    moduleId: string,
    finishId: WoodFinishId | MetalFinishId | "warm_white"
  ) => void;
  setWallModulePhase: (moduleId: string, phase: BuyPhase) => void;
  duplicateWallModule: (moduleId: string) => void;
  removeWallModule: (moduleId: string) => void;

  // Room architectural elements (door / window / bay_window / outlet)
  addObstacle: (
    type: RoomObstacleType,
    overrideXCm?: number,
    overrideYCm?: number
  ) => string;
  updateObstacle: (id: string, patch: Partial<RoomObstacle>) => void;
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
  setPlacedItemPhase: (instanceId: string, phase: BuyPhase) => void;
  setPlacedItemMount: (
    instanceId: string,
    patch: { xCm?: number; zCm?: number; yCm?: number; mountZone?: PlacedItem["mountZone"]; wallModuleId?: string }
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

function buildInitialSetupState(setupId: RoomSetupId = "gaming_work") {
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

const DEFAULT_SETUP = buildInitialSetupState("gaming_work");

export const useDeskStore = create<DeskGameStoreState>()(
  persist(
    (set, get) => ({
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
      zoomRequest: null,
      showRulers: true,
      lampOn: true,
      isZooming: false,
      soundMuted: false,
      leadEmail: "",

      ...DEFAULT_SETUP,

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
      setActiveBayIndex: (bayIndex) =>
        set((state) => ({
          activeBayIndex: Math.max(0, Math.min(Math.max(0, state.wallBays.length - 1), bayIndex)),
        })),
      setStudioMode: (mode) => set({ studioMode: mode }),
      setViewDimension: (dim) => set({ viewDimension: dim }),
      toggleViewDimension: () =>
        set((state) => ({
          viewDimension: state.viewDimension === "3d" ? "2d" : "3d",
        })),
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
      setStatusToast: (msg) => set({ statusToast: msg }),
      triggerCameraZoom: (factor) =>
        set((state) => ({
          zoomRequest: {
            seq: (state.zoomRequest?.seq ?? 0) + 1,
            factor,
          },
        })),
      setDeskDepthCm: (depthCm) => set({ deskDepthCm: depthCm }),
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
          const clamped = clampWallWidthCm(widthCm);
          const adjustedObstacles = state.obstacles.map((o) => {
            const maxX = Math.max(0, clamped / 2 - o.widthCm / 2);
            return {
              ...o,
              xCm: Math.max(-maxX, Math.min(maxX, snap5Cm(o.xCm))),
            };
          });
          return {
            wallWidthCm: clamped,
            obstacles: adjustedObstacles,
          };
        }),

      setCeilingHeightCm: (heightCm) =>
        set((state) => {
          const clamped = clampCeilingHeightCm(heightCm);
          return {
            ceilingHeightCm: clamped,
            wallModules: state.wallModules.map((m) => ({
              ...m,
              yCm: clampModuleYCm(m.yCm, {
                hasDesk: state.hasDesk,
                ceilingHeightCm: clamped,
              }),
            })),
          };
        }),

      setHasDesk: (hasDesk) =>
        set((state) => {
          playSnapSound("snap");
          if (!hasDesk) {
            return {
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
          const modMap = new Map(adjustedModules.map((m) => [m.id, m]));
          const adjustedItems = hasLowConflict
            ? state.placedItems.map((it) => {
                if (!it.wallModuleId) return it;
                const mod = modMap.get(it.wallModuleId);
                if (!mod) return it;
                return {
                  ...it,
                  yCm: mod.type === "drawer_cabinet" ? mod.yCm + 15 : mod.yCm,
                };
              })
            : state.placedItems;

          return {
            hasDesk: true,
            wallModules: adjustedModules,
            placedItems: adjustedItems,
            statusToast: hasLowConflict
              ? "Desk added — raised low cabinets to clear 75cm desktop"
              : `Desk enabled (${state.deskLength}cm)`,
          };
        }),

      setDeskPhase: (phase) => {
        playSnapSound("snap");
        set({
          deskPhase: phase,
          statusToast:
            phase === "phase_2"
              ? "Desk saved for later in Cart"
              : "Desk set to Buy Now",
        });
      },

      applyRoomSetup: (setupId) => {
        const next = buildInitialSetupState(setupId);
        const setupDef =
          ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
        playSnapSound("place");
        set({
          ...next,
          studioMode: "build",
          selectedTarget: null,
          activeBayIndex: 0,
          explodedView: false,
          dragPreview: null,
          cameraPreset: "hero",
          statusToast: `Loaded ${setupDef.name}`,
        });
      },

      setDeskLength: (length) => {
        playSnapSound("snap");
        const prevHasDesk = get().hasDesk;
        if (!prevHasDesk) {
          get().setHasDesk(true);
        }
        set((state) => ({
          deskLength: length,
          hasDesk: true,
          wallWidthCm: Math.max(state.wallWidthCm, length),
          statusToast: `Desk width set to ${length}cm`,
        }));
      },

      setDeskTopVariant: (variantId) =>
        set((state) => ({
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
        set({
          deskFrameVariantId: variantId,
          statusToast:
            variantId === "brushed_silver"
              ? "Frame finish: Brushed Anodized Aluminum"
              : "Frame finish: Matte Black Steel",
        }),

      setMountMode: (mode) =>
        set((state) => ({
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
        set({
          pillarHeightCm: heightCm,
          statusToast: `Upright track height set to ${heightCm}cm`,
        }),

      setWallBayLayout: (bays) => {
        playSnapSound("snap");
        set((state) => {
          const validModules = state.wallModules.filter(
            (m) => m.bayIndex < bays.length
          );
          const totalCm = bays.reduce((a, b) => a + b.widthCm, 0);
          return {
            wallBays: bays,
            wallWidthCm: Math.max(state.wallWidthCm, totalCm),
            wallModules: validModules,
            selectedTarget: null,
            statusToast:
              bays.length > 0
                ? `Wall track layout: ${bays.map((b) => `${b.widthCm}cm`).join(" + ")}`
                : "Wall track bays cleared",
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
          set({ statusToast: "Maximum 6 modular bays supported in studio" });
          return false;
        }

        const nextBays = [...state.wallBays, { widthCm: chosenWidth }];
        playSnapSound("place");
        set({
          wallBays: nextBays,
          statusToast: `Added ${chosenWidth}cm bay · ${nextBays.length} bays (${currentWidth + chosenWidth}cm span)`,
        });
        return true;
      },

      removeWallBay: (bayIndex) =>
        set((state) => {
          if (state.wallBays.length === 0) return state;
          const idxToRemove =
            typeof bayIndex === "number" ? bayIndex : state.wallBays.length - 1;
          const nextBays = state.wallBays.filter((_, idx) => idx !== idxToRemove);
          const nextModules = state.wallModules
            .filter((m) => m.bayIndex !== idxToRemove)
            .map((m) =>
              m.bayIndex > idxToRemove
                ? { ...m, bayIndex: m.bayIndex - 1 }
                : m
            );
          playSnapSound("snap");
          return {
            wallBays: nextBays,
            wallModules: nextModules,
            selectedTarget: null,
            statusToast: `Removed Bay ${idxToRemove + 1} (${nextBays.length} bays active)`,
          };
        }),

      addWallModule: (bayIndex, type, explicitYCm) =>
        set((state) => {
          let nextBays = state.wallBays;
          if (nextBays.length === 0) {
            const firstW: 60 | 80 =
              type === "pegboard" || type === "drawer_cabinet" || type === "glass_cabinet"
                ? 80
                : state.wallWidthCm >= 80
                  ? 80
                  : 60;
            nextBays = [{ widthCm: firstW }];
          }
          const targetBay = Math.min(bayIndex, nextBays.length - 1);
          const existingInBay = state.wallModules.filter(
            (m) => m.bayIndex === targetBay
          );
          const occupiedYs = existingInBay.map((m) => m.yCm);
          const candidates = state.hasDesk
            ? [145, 185, 120, 165, 200]
            : [55, 120, 165, 195, 90];
          const chosenY =
            typeof explicitYCm === "number"
              ? clampModuleYCm(explicitYCm, {
                  hasDesk: state.hasDesk,
                  ceilingHeightCm: state.ceilingHeightCm,
                })
              : (candidates.find((cy) =>
                  occupiedYs.every((oy) => Math.abs(oy - cy) >= 24)
                ) ?? 150);

          const newMod: WallModule = {
            id: makeInstanceId("wm"),
            bayIndex: targetBay,
            type,
            yCm: chosenY,
            finishId:
              type === "pegboard" ? state.deskFrameVariantId : state.deskTopVariantId,
            isOpen: false,
            buyPhase: "phase_1",
          };
          const nextModules = [...state.wallModules, newMod];
          const collision = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: nextBays,
            wallModules: nextModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
          });
          playSnapSound(collision.collidingModuleIds.includes(newMod.id) ? "warn" : "place");

          const label =
            type === "shelf"
              ? "Timber Shelf"
              : type === "drawer_cabinet"
                ? "Dual-Drawer Module"
                : type === "glass_cabinet"
                  ? "Sliding Glass Cabinet"
                  : "Magnetic Steel Pegboard";
          return {
            wallBays: nextBays,
            wallModules: nextModules,
            selectedTarget: { type: "wall_module", moduleId: newMod.id },
            statusToast: collision.collidingModuleIds.includes(newMod.id)
              ? `Added ${label} · Overlaps obstacle in Bay ${targetBay + 1}`
              : `Added ${label} to Bay ${targetBay + 1} (${chosenY}cm)`,
          };
        }),

      moveWallModuleY: (moduleId, deltaCm) =>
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
          const nextItems = state.placedItems.map((it) => {
            if (it.wallModuleId !== moduleId) return it;
            const mod = nextModules.find((m) => m.id === moduleId);
            if (!mod) return it;
            return {
              ...it,
              yCm: mod.type === "drawer_cabinet" ? mod.yCm + 15 : mod.yCm,
            };
          });
          const collision = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: state.wallBays,
            wallModules: nextModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
          });
          playSnapSound(collision.collidingModuleIds.includes(moduleId) ? "warn" : "snap");
          return { wallModules: nextModules, placedItems: nextItems };
        }),

      setWallModulePos: (moduleId, bayIndex, yCm) =>
        set((state) => {
          const clampedBay = Math.max(
            0,
            Math.min(state.wallBays.length - 1, bayIndex)
          );
          const snappedY = clampModuleYCm(yCm, {
            hasDesk: state.hasDesk,
            ceilingHeightCm: state.ceilingHeightCm,
          });
          const { bays } = computeBayBoundsCm(state.wallBays);
          const targetBay = bays[clampedBay];
          const nextModules = state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, bayIndex: clampedBay, yCm: snappedY } : m
          );
          const nextItems = state.placedItems.map((it) => {
            if (it.wallModuleId !== moduleId || !targetBay) return it;
            const mod = nextModules.find((m) => m.id === moduleId);
            return {
              ...it,
              xCm: Math.max(targetBay.leftCm + 12, Math.min(targetBay.rightCm - 12, it.xCm)),
              yCm: mod?.type === "drawer_cabinet" ? snappedY + 15 : snappedY,
            };
          });
          const collision = detectRoomCollisions({
            obstacles: state.obstacles,
            wallBays: state.wallBays,
            wallModules: nextModules,
            pillarHeightCm: state.pillarHeightCm,
            mountMode: state.mountMode,
            ceilingHeightCm: state.ceilingHeightCm,
            hasDesk: state.hasDesk,
            deskLength: state.deskLength,
          });
          playSnapSound(collision.collidingModuleIds.includes(moduleId) ? "warn" : "snap");
          return { wallModules: nextModules, placedItems: nextItems };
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
          wallModules: state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, finishId } : m
          ),
          statusToast: `Module finish updated · ${finishId.replace("_", " ")}`,
        }));
      },

      setWallModulePhase: (moduleId, phase) => {
        playSnapSound("snap");
        set((state) => ({
          wallModules: state.wallModules.map((m) =>
            m.id === moduleId ? { ...m, buyPhase: phase } : m
          ),
          statusToast:
            phase === "phase_2"
              ? "Moved to Save for Later"
              : "Moved to Buy Now",
        }));
      },

      duplicateWallModule: (moduleId) =>
        set((state) => {
          const src = state.wallModules.find((m) => m.id === moduleId);
          if (!src) return state;
          const nextBay =
            src.bayIndex + 1 < state.wallBays.length ? src.bayIndex + 1 : src.bayIndex;
          const nextY = clampModuleYCm(
            nextBay === src.bayIndex ? src.yCm + 30 : src.yCm,
            {
              hasDesk: state.hasDesk,
              ceilingHeightCm: state.ceilingHeightCm,
            }
          );
          const dup: WallModule = {
            ...src,
            id: makeInstanceId("wm"),
            bayIndex: nextBay,
            yCm: nextY,
          };
          playSnapSound("place");
          return {
            wallModules: [...state.wallModules, dup],
            selectedTarget: { type: "wall_module", moduleId: dup.id },
            statusToast: `Duplicated ${src.type.replace("_", " ")} to Bay ${nextBay + 1}`,
          };
        }),

      removeWallModule: (moduleId) =>
        set((state) => {
          playSnapSound("snap");
          return {
            wallModules: state.wallModules.filter((m) => m.id !== moduleId),
            placedItems: state.placedItems.map((it) =>
              it.wallModuleId === moduleId
                ? { ...it, wallModuleId: undefined, mountZone: "desktop", yCm: undefined }
                : it
            ),
            selectedTarget:
              state.selectedTarget?.type === "wall_module" &&
              state.selectedTarget.moduleId === moduleId
                ? null
                : state.selectedTarget,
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
        });
        playSnapSound(collision.collidingObstacleIds.includes(id) ? "warn" : "place");
        set({
          obstacles: nextObstacles,
          selectedTarget: { type: "obstacle", obstacleId: id },
          statusToast: collision.collidingObstacleIds.includes(id)
            ? `${tpl.shortLabel} overlaps furniture — adjust position or bays`
            : `Placed ${tpl.label} on wall`,
        });
        return id;
      },

      updateObstacle: (id, patch) =>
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
          });
          playSnapSound(collision.collidingObstacleIds.includes(id) ? "warn" : "snap");
          return { obstacles: nextObstacles };
        }),

      removeObstacle: (id) =>
        set((state) => {
          playSnapSound("snap");
          return {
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
          x: snapped.x,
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
          snappedTarget: snapped.snappedTarget,
        };
        playSnapSound("place");
        set({
          placedItems: [...state.placedItems, newItem],
          nextZIndex: zIndex,
          selectedTarget: { type: "instance", instanceId },
          lastDroppedInstanceId: instanceId,
          statusToast: snapped.snappedTarget ?? `Placed ${item.shortName}`,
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
            hasDesk: true,
            deskLength: length,
            wallWidthCm: Math.max(state.wallWidthCm, length),
            selectedTarget: { type: "desk_top" },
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
        if (item.category === "overhead_shelf") {
          get().addWallModule(bayIdx, "shelf");
          return null;
        }
        if (item.category === "pegboard") {
          const pegBay =
            get().wallBays[bayIdx]?.widthCm === 80
              ? bayIdx
              : Math.max(0, get().wallBays.findIndex((b) => b.widthCm === 80));
          get().addWallModule(pegBay, "pegboard");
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

        // If no desk (e.g., Living Media Wall) and a shelf exists, place onto shelf automatically
        if (!state.hasDesk && !isPegAcc && shelfHosts.length > 0) {
          const { bays } = computeBayBoundsCm(state.wallBays);
          const host = shelfHosts[state.placedItems.length % shelfHosts.length];
          const bay = bays[host.bayIndex];
          const xCm = snap5Cm((bay?.centerCm ?? 0) + ((state.placedItems.length % 3) - 1) * 15);
          const yCm = host.type === "drawer_cabinet" ? host.yCm + 15 : host.yCm;
          return get().addPlacedItemAt(skuId, 50, 42, xCm, -30, {
            yCm,
            mountZone: "shelf",
            wallModuleId: host.id,
          });
        }

        if (!state.hasDesk && !isPegAcc && shelfHosts.length === 0) {
          playSnapSound("warn");
          set({
            statusToast: "Add a Shelf or enable Desk first to place this prop",
          });
          return null;
        }

        const snapped = getSmartClickPlacement(
          skuId,
          deskSpanToLegacyWidth(state.deskLength),
          state.placedItems
        );

        const instanceId = makeInstanceId(skuId);
        const zIndex = state.nextZIndex + 1;
        const halfSpan = Math.round(state.deskLength * 0.36);
        const sameCatCount = state.placedItems.filter((p) => p.skuId === skuId).length;
        const baseX =
          item.category === "monitor_riser" || item.category === "monitor_display"
            ? -10 + sameCatCount * 40
            : item.category === "ambient_gear" || item.category === "life_prop"
              ? skuId === "RND-LMP-WARM"
                ? -halfSpan
                : Math.min(halfSpan, -35 + state.placedItems.length * 25)
              : -25 + (state.placedItems.length % 5) * 15;
        const clampedX = snap5Cm(Math.max(-halfSpan, Math.min(halfSpan, baseX)));
        const zCm =
          item.category === "monitor_riser" || item.category === "monitor_display"
            ? -15
            : isPegAcc
              ? -34
              : 6;

        const newItem: PlacedItem = {
          instanceId,
          skuId,
          variantId: item.defaultVariantId,
          x: snapped.x,
          y: snapped.y,
          xCm: clampedX,
          zCm,
          mountZone: isPegAcc ? "pegboard" : "desktop",
          buyPhase: "phase_1",
          zIndex,
          scale: 1,
          snappedTarget: snapped.snappedTarget,
        };

        playSnapSound("place");
        set({
          placedItems: [...state.placedItems, newItem],
          nextZIndex: zIndex,
          selectedTarget: { type: "instance", instanceId },
          lastDroppedInstanceId: instanceId,
          statusToast: snapped.snappedTarget ?? `Placed ${item.shortName}`,
        });

        return instanceId;
      },

      updatePlacedItemPosition: (instanceId, x, y, snappedTarget) =>
        set((state) => ({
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
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId ? { ...p, variantId } : p
          ),
        }));
      },

      setPlacedItemPhase: (instanceId, phase) => {
        playSnapSound("snap");
        set((state) => ({
          placedItems: state.placedItems.map((p) =>
            p.instanceId === instanceId ? { ...p, buyPhase: phase } : p
          ),
          statusToast:
            phase === "phase_2"
              ? "Item moved to Phase 2 · Plan for Later"
              : "Item active in Phase 1 · Buy Now",
        }));
      },

      setPlacedItemMount: (instanceId, patch) => {
        playSnapSound("snap");
        set((state) => ({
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
        const copyId = makeInstanceId(src.skuId);
        const nextZ = state.nextZIndex + 1;
        const copyItem: PlacedItem = {
          ...src,
          instanceId: copyId,
          xCm: snap5Cm(Math.min(Math.round(state.deskLength * 0.4), src.xCm + 15)),
          zIndex: nextZ,
          snappedTarget: "Duplicated module",
        };
        playSnapSound("place");
        set({
          placedItems: [...state.placedItems, copyItem],
          nextZIndex: nextZ,
          selectedTarget: { type: "instance", instanceId: copyId },
          lastDroppedInstanceId: copyId,
          statusToast: "Duplicated selected item",
        });
      },

      removePlacedItem: (instanceId) =>
        set((state) => {
          playSnapSound("snap");
          return {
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
            studioMode: "build",
            hasDesk: true,
            deskLength: opt.deskLength,
            deskDepthCm: 76,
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
        set({
          wallModules: [],
          placedItems: [],
          obstacles: [],
          selectedTarget: null,
          lastDroppedInstanceId: null,
          statusToast: "Cleared setup — pick modules from the bottom library",
        });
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
          set({
            roomSetupId: parsed.roomSetupId ?? "gaming_work",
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
            statusToast: "Imported saved configuration",
          });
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
          wallWidthCm: clampWallWidthCm(parsed.ww ?? 240),
          ceilingHeightCm: clampCeilingHeightCm(parsed.ch ?? 260),
          hasDesk: typeof parsed.hd === "boolean" ? parsed.hd : true,
          deskLength: parsed.dl ?? 180,
          deskDepthCm: parsed.dd ?? 76,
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
          statusToast: "Restored shared studio setup from link",
        });
        return true;
      },

      setSelectedTarget: (target) => set({ selectedTarget: target }),
      setActiveDockTab: (tab) => set({ activeDockTab: tab }),
      setBomDrawerOpen: (open) => set({ bomDrawerOpen: open }),
      setPosterModalOpen: (open) =>
        set(
          open
            ? { posterModalOpen: true }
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
      name: "rendly-studio-config-v3",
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
  const deskPhase: BuyPhase = state.deskPhase ?? "phase_1";
  const topSku =
    state.deskLength === 120
      ? "RND-TOP-120"
      : state.deskLength === 160
        ? "RND-TOP-160"
        : state.deskLength === 180
          ? "RND-TOP-180"
          : state.deskLength === 210
            ? "RND-TOP-210"
            : "RND-TOP-220";
  const topItem = catalogItemsBySku[topSku];
  const frameItem = catalogItemsBySku["RND-FRM-DUAL"];
  const activeDepth = state.deskDepthCm ?? 76;

  if (hasDesk && topItem) {
    const v =
      topItem.variants.find((x) => x.id === state.deskTopVariantId) ??
      topItem.variants[0];
    lines.push({
      key: `${topSku}:${v.id}:${activeDepth}:${deskPhase}`,
      skuId: topSku,
      name:
        activeDepth === 76
          ? topItem.name
          : `${topItem.name} (${activeDepth}cm custom depth)`,
      variantId: v.id,
      variantLabel: v.enLabel ?? v.label,
      shopifyVariantId: v.shopifyVariantId,
      colorHex: v.colorHex,
      dimensionsCm: { ...topItem.dimensionsCm, d: activeDepth },
      unitPriceUsd: topItem.priceUsd,
      quantity: 1,
      subtotalUsd: topItem.priceUsd,
      isOwnedPlaceholder: false,
      isBaseStructure: true,
      buyPhase: deskPhase,
      instanceIds: [],
      supplierNote: topItem.supplier?.supplierName,
      observedPriceCny: topItem.supplier?.observedPriceCny,
      priceBasis: topItem.supplier?.priceBasis,
    });
  }

  if (hasDesk && frameItem) {
    const v =
      frameItem.variants.find((x) => x.id === state.deskFrameVariantId) ??
      frameItem.variants[0];
    lines.push({
      key: `${frameItem.sku_id}:${v.id}:${deskPhase}`,
      skuId: frameItem.sku_id,
      name: frameItem.name,
      variantId: v.id,
      variantLabel: v.enLabel ?? v.label,
      shopifyVariantId: v.shopifyVariantId,
      colorHex: v.colorHex,
      dimensionsCm: frameItem.dimensionsCm,
      unitPriceUsd: frameItem.priceUsd,
      quantity: 1,
      subtotalUsd: frameItem.priceUsd,
      isOwnedPlaceholder: false,
      isBaseStructure: true,
      buyPhase: deskPhase,
      instanceIds: [],
      supplierNote: frameItem.supplier?.supplierName,
      observedPriceCny: frameItem.supplier?.observedPriceCny,
      priceBasis: frameItem.supplier?.priceBasis,
    });
  }

  // Wall track pillars: belong to Phase 1 unless ALL wall modules are deferred to Phase 2
  const bays = state.wallBays ?? [];
  const mods = state.wallModules ?? [];
  if (bays.length > 0) {
    const pilItem = catalogItemsBySku["RND-PIL-SLIM"];
    if (pilItem) {
      const v =
        pilItem.variants.find((x) => x.id === state.deskFrameVariantId) ??
        pilItem.variants[0];
      const allModsPhase2 =
        mods.length > 0 && mods.every((m) => m.buyPhase === "phase_2");
      const pillarPhase: BuyPhase = allModsPhase2 ? "phase_2" : "phase_1";
      const qty = bays.length + 1;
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
    const skuId =
      mod.type === "shelf"
        ? widthCm === 60
          ? "RND-SHF-60"
          : "RND-SHF-80"
        : mod.type === "drawer_cabinet"
          ? "RND-DRW-80"
          : mod.type === "glass_cabinet"
            ? "RND-CAB-80"
            : "RND-PEG-8040";
    const item = catalogItemsBySku[skuId];
    if (!item) continue;
    const preferredFinish =
      mod.finishId ??
      (mod.type === "pegboard" ? state.deskFrameVariantId : state.deskTopVariantId);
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
        dimensionsCm: { ...item.dimensionsCm, w: widthCm },
        unitPriceUsd: item.priceUsd,
        quantity: 1,
        subtotalUsd: item.priceUsd,
        isOwnedPlaceholder: false,
        isBaseStructure: true,
        buyPhase: phase,
        instanceIds: [],
        moduleIds: [mod.id],
        supplierNote: item.supplier?.supplierName,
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
  };
}
