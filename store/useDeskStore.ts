"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { catalogItemsBySku, getRoomPreset } from "@/lib/catalog";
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
  DockTabId,
  MetalFinishId,
  RoomPreset,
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
  zIndex: number;
  scale: number;
  snappedTarget?: string;
}

export type SelectedTarget =
  | { type: "instance"; instanceId: string }
  | { type: "wall_module"; moduleId: string }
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

  roomPresetId: RoomPreset["id"];
  customRoomImageUrl: string | null;
  customWallHex: string | null;
  customWallIsDark: boolean;

  deskLength: DeskSpanCm;
  deskDepthCm: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;

  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];

  placedItems: PlacedItem[];
  nextZIndex: number;
  selectedTarget: SelectedTarget;
  activeDockTab: DockTabId;

  lastDroppedInstanceId: string | null;
  statusToast: string | null;

  bomDrawerOpen: boolean;
  posterModalOpen: boolean;
  panelOpen: boolean;
  posterSnapshotDataUrl: string | null;
  captureRequestedAt: number;

  // 视角与模式控制
  setSceneMode: (mode: "room" | "desk") => void;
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

  // 房间背景控制
  setRoomPreset: (id: RoomPreset["id"]) => void;
  setCustomRoomPhoto: (dataUrl: string, wallHex: string, isDark: boolean) => void;
  clearCustomRoomPhoto: () => void;

  // 桌板底座动作
  setDeskLength: (length: DeskSpanCm) => void;
  setDeskTopVariant: (variantId: WoodFinishId) => void;
  setDeskFrameVariant: (variantId: MetalFinishId) => void;

  // 墙面轨道参数化动作
  setMountMode: (mode: MountMode) => void;
  setPillarHeightCm: (heightCm: PillarHeightCm) => void;
  setWallBayLayout: (bays: WallBaySpec[]) => void;
  addWallModule: (bayIndex: number, type: WallModuleType) => void;
  moveWallModuleY: (moduleId: string, deltaCm: number) => void;
  toggleWallModuleOpen: (moduleId: string) => void;
  updateWallModuleFinish: (
    moduleId: string,
    finishId: WoodFinishId | MetalFinishId | "warm_white"
  ) => void;
  removeWallModule: (moduleId: string) => void;

  // 桌面与挂件实例动作
  addPlacedItemAt: (
    skuId: string,
    rawX: number,
    rawY: number,
    overrideXCm?: number,
    overrideZCm?: number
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
  duplicatePlacedItem: (instanceId: string) => void;
  removePlacedItem: (instanceId: string) => void;
  bringToFront: (instanceId: string) => void;

  // AI 推荐整套应用 & 示范预设
  applyAiRecommendation: (opt: AiRecommendationOption) => void;
  loadDemoPreset: () => void;
  clearPlacedItems: () => void;
  exportConfigJson: () => string;
  importConfigJson: (raw: string) => boolean;

  // UI 控制与海报截图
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

let instanceSeq = 10;
function makeInstanceId(prefix: string) {
  instanceSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${instanceSeq}`;
}

function makeDefaultWallModules(): WallModule[] {
  return [
    { id: "wm-1", bayIndex: 0, type: "shelf", yCm: 138 },
    { id: "wm-2", bayIndex: 0, type: "glass_cabinet", yCm: 174, isOpen: false },
    { id: "wm-3", bayIndex: 1, type: "pegboard", yCm: 148 },
    { id: "wm-4", bayIndex: 1, type: "shelf", yCm: 186 },
    { id: "wm-5", bayIndex: 2, type: "drawer_cabinet", yCm: 138, isOpen: false },
    { id: "wm-6", bayIndex: 2, type: "shelf", yCm: 174 },
  ];
}

function makeDefaultDesktopItems(): PlacedItem[] {
  return [
    {
      instanceId: "init-riser-1",
      skuId: "RND-RSR-120",
      variantId: "birch",
      x: 48,
      y: 65.5,
      xCm: -12,
      zCm: -14,
      zIndex: 22,
      scale: 1,
      snappedTarget: "Snapped to desktop",
    },
    {
      instanceId: "init-mon-1",
      skuId: "RND-OWN-MONITOR",
      variantId: "brushed_silver",
      x: 48,
      y: 61.6,
      xCm: -12,
      zCm: -16,
      zIndex: 29,
      scale: 1,
      snappedTarget: "Placed on monitor riser",
    },
    {
      instanceId: "init-lamp-1",
      skuId: "RND-LMP-WARM",
      variantId: "matte_black",
      x: 24,
      y: 65.5,
      xCm: -78,
      zCm: -14,
      zIndex: 30,
      scale: 1,
      snappedTarget: "Snapped to desktop",
    },
    {
      instanceId: "init-tray-1",
      skuId: "RND-TRY-01",
      variantId: "walnut",
      x: 68,
      y: 65.5,
      xCm: 36,
      zCm: 8,
      zIndex: 27,
      scale: 1,
      snappedTarget: "Snapped to desktop",
    },
    {
      instanceId: "init-plant-1",
      skuId: "RND-PLT-MINI",
      variantId: "terracotta",
      x: 31,
      y: 37,
      xCm: -58,
      zCm: 10,
      zIndex: 28,
      scale: 1,
      snappedTarget: "Snapped to desktop",
    },
    {
      instanceId: "init-marshall-1",
      skuId: "RND-OWN-MARSHALL",
      variantId: "cream_brass",
      x: 78,
      y: 65.5,
      xCm: 72,
      zCm: -12,
      zIndex: 30,
      scale: 1,
      snappedTarget: "Snapped to desktop",
    },
    {
      instanceId: "init-hook-1",
      skuId: "RND-HOK-01",
      variantId: "matte_black",
      x: 69,
      y: 43,
      xCm: -18,
      zCm: -34,
      zIndex: 32,
      scale: 1,
      snappedTarget: "Mounted to pegboard",
    },
    {
      instanceId: "init-box-1",
      skuId: "RND-BOX-ORG",
      variantId: "warm_white",
      x: 75,
      y: 38,
      xCm: 16,
      zCm: -34,
      zIndex: 32,
      scale: 1,
      snappedTarget: "Mounted to pegboard",
    },
  ];
}

function deskSpanToLegacyWidth(d: DeskSpanCm): 210 | 220 {
  return d >= 220 ? 220 : 210;
}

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

  roomPresetId: "limewash",
  customRoomImageUrl: null,
  customWallHex: null,
  customWallIsDark: false,

  deskLength: 210,
  deskDepthCm: 76,
  deskTopVariantId: "birch",
  deskFrameVariantId: "matte_black",

  mountMode: "wall_track",
  pillarHeightCm: 120,
  wallBays: [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
  wallModules: makeDefaultWallModules(),

  placedItems: makeDefaultDesktopItems(),
  nextZIndex: 60,
  selectedTarget: null,
  activeDockTab: "shelves_boards",

  lastDroppedInstanceId: null,
  statusToast: null,

  bomDrawerOpen: false,
  posterModalOpen: false,
  panelOpen: true,
  posterSnapshotDataUrl: null,
  captureRequestedAt: 0,

  setSceneMode: (mode) => set({ sceneMode: mode, selectedTarget: null }),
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

  setDeskLength: (length) =>
    set({
      deskLength: length,
      statusToast: `Desktop span updated to ${length}cm`,
    }),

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
      pillarHeightCm: mode === "floor_tension" ? 200 : state.pillarHeightCm === 200 ? 150 : state.pillarHeightCm,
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

  setWallBayLayout: (bays) =>
    set((state) => {
      const validModules = state.wallModules.filter(
        (m) => m.bayIndex < bays.length
      );
      return {
        wallBays: bays,
        wallModules: validModules,
        selectedTarget: null,
        statusToast: `Wall track layout: ${bays.map((b) => `${b.widthCm}cm`).join(" + ")}`,
      };
    }),

  addWallModule: (bayIndex, type) =>
    set((state) => {
      const targetBay = Math.min(bayIndex, Math.max(0, state.wallBays.length - 1));
      const existingInBay = state.wallModules.filter((m) => m.bayIndex === targetBay);
      const occupiedYs = existingInBay.map((m) => m.yCm);
      // Find a clean vertical slot between 116cm and 195cm
      const candidateYs = [122, 152, 178, 136, 166, 192];
      let chosenY = 148;
      for (const cy of candidateYs) {
        if (occupiedYs.every((oy) => Math.abs(oy - cy) >= 24)) {
          chosenY = cy;
          break;
        }
      }
      const newMod: WallModule = {
        id: makeInstanceId("wm"),
        bayIndex: targetBay,
        type,
        yCm: chosenY,
        isOpen: false,
      };
      const label =
        type === "shelf"
          ? "Timber Shelf"
          : type === "drawer_cabinet"
            ? "Dual-Drawer Module"
            : type === "glass_cabinet"
              ? "Sliding Glass Cabinet"
              : "Magnetic Steel Pegboard";
      return {
        wallModules: [...state.wallModules, newMod],
        selectedTarget: { type: "wall_module", moduleId: newMod.id },
        statusToast: `Added ${label} to Bay ${targetBay + 1}`,
      };
    }),

  moveWallModuleY: (moduleId, deltaCm) =>
    set((state) => ({
      wallModules: state.wallModules.map((m) =>
        m.id === moduleId
          ? {
              ...m,
              yCm: Math.max(108, Math.min(202, m.yCm + deltaCm)),
            }
          : m
      ),
    })),

  toggleWallModuleOpen: (moduleId) =>
    set((state) => ({
      wallModules: state.wallModules.map((m) =>
        m.id === moduleId ? { ...m, isOpen: !m.isOpen } : m
      ),
    })),

  updateWallModuleFinish: (moduleId, finishId) =>
    set((state) => ({
      wallModules: state.wallModules.map((m) =>
        m.id === moduleId ? { ...m, finishId } : m
      ),
    })),

  removeWallModule: (moduleId) =>
    set((state) => ({
      wallModules: state.wallModules.filter((m) => m.id !== moduleId),
      selectedTarget:
        state.selectedTarget?.type === "wall_module" &&
        state.selectedTarget.moduleId === moduleId
          ? null
          : state.selectedTarget,
    })),

  addPlacedItemAt: (skuId, rawX, rawY, overrideXCm, overrideZCm) => {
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
        ? overrideXCm
        : Math.round(((snapped.x - 50) / 70) * state.deskLength);
    const defaultZ =
      item.category === "monitor_riser" || item.category === "monitor_display"
        ? -15
        : item.category === "headphone_hook" ||
            item.category === "small_hook" ||
            item.category === "storage_box"
          ? -34
          : 4;
    const newItem: PlacedItem = {
      instanceId,
      skuId,
      variantId: item.defaultVariantId,
      x: snapped.x,
      y: snapped.y,
      xCm,
      zCm: typeof overrideZCm === "number" ? overrideZCm : defaultZ,
      zIndex,
      scale: 1,
      snappedTarget: snapped.snappedTarget,
    };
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
      const length =
        item.dimensionsCm.w >= 220
          ? 220
          : item.dimensionsCm.w >= 210
            ? 210
            : item.dimensionsCm.w >= 180
              ? 180
              : 160;
      set({
        deskLength: length,
        selectedTarget: { type: "desk_top" },
        statusToast: `Desktop span set to ${length}cm`,
      });
      return null;
    }
    if (item.category === "desk_frame") {
      set({
        selectedTarget: { type: "desk_frame" },
        statusToast: "Selected heavy-duty steel desk frame",
      });
      return null;
    }
    if (item.category === "pillar") {
      const bays = get().wallBays;
      const nextBays: WallBaySpec[] =
        bays.length >= 3 ? bays : [...bays, { widthCm: 60 }];
      set({
        wallBays: nextBays,
        statusToast: `Track layout updated to ${nextBays.length + 1} uprights`,
      });
      return null;
    }
    if (item.category === "overhead_shelf") {
      get().addWallModule(0, "shelf");
      return null;
    }
    if (item.category === "pegboard") {
      get().addWallModule(Math.min(1, get().wallBays.length - 1), "pegboard");
      return null;
    }
    if (item.category === "cabinet_drawer") {
      get().addWallModule(0, "drawer_cabinet");
      return null;
    }
    if (item.category === "cabinet_glass") {
      get().addWallModule(0, "glass_cabinet");
      return null;
    }

    const state = get();
    const snapped = getSmartClickPlacement(
      skuId,
      deskSpanToLegacyWidth(state.deskLength),
      state.placedItems
    );

    const instanceId = makeInstanceId(skuId);
    const zIndex = state.nextZIndex + 1;
    // Pick clean non-overlapping desktop X offset in cm
    const halfSpan = Math.round(state.deskLength * 0.36);
    const sameCatCount = state.placedItems.filter((p) => p.skuId === skuId).length;
    const baseX =
      item.category === "monitor_riser" || item.category === "monitor_display"
        ? -10 + sameCatCount * 42
        : item.category === "ambient_gear"
          ? skuId === "RND-LMP-WARM"
            ? -halfSpan
            : halfSpan
          : -28 + (state.placedItems.length % 5) * 18;
    const clampedX = Math.max(-halfSpan, Math.min(halfSpan, baseX));
    const zCm =
      item.category === "monitor_riser" || item.category === "monitor_display"
        ? -15
        : item.category === "headphone_hook" ||
            item.category === "small_hook" ||
            item.category === "storage_box"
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
      zIndex,
      scale: 1,
      snappedTarget: snapped.snappedTarget,
    };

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
              xCm: Math.round(((x - 50) / 70) * state.deskLength),
              snappedTarget: snappedTarget ?? p.snappedTarget,
            }
          : p
      ),
      statusToast: snappedTarget ?? state.statusToast,
    })),

  updatePlacedItem3D: (instanceId, xCm, zCm) =>
    set((state) => ({
      placedItems: state.placedItems.map((p) =>
        p.instanceId === instanceId ? { ...p, xCm, zCm } : p
      ),
    })),

  updatePlacedItemVariant: (instanceId, variantId) =>
    set((state) => ({
      placedItems: state.placedItems.map((p) =>
        p.instanceId === instanceId ? { ...p, variantId } : p
      ),
    })),

  duplicatePlacedItem: (instanceId) => {
    const state = get();
    const src = state.placedItems.find((p) => p.instanceId === instanceId);
    if (!src) return;
    const copyId = makeInstanceId(src.skuId);
    const nextZ = state.nextZIndex + 1;
    const copyItem: PlacedItem = {
      ...src,
      instanceId: copyId,
      xCm: Math.min(Math.round(state.deskLength * 0.4), src.xCm + 16),
      zIndex: nextZ,
      snappedTarget: "Duplicated module",
    };
    set({
      placedItems: [...state.placedItems, copyItem],
      nextZIndex: nextZ,
      selectedTarget: { type: "instance", instanceId: copyId },
      lastDroppedInstanceId: copyId,
      statusToast: "Duplicated selected module",
    });
  },

  removePlacedItem: (instanceId) =>
    set((state) => ({
      placedItems: state.placedItems.filter((p) => p.instanceId !== instanceId),
      selectedTarget:
        state.selectedTarget?.type === "instance" &&
        state.selectedTarget.instanceId === instanceId
          ? null
          : state.selectedTarget,
    })),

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
    set(() => {
      const desktop: PlacedItem[] = opt.desktopSkus.map((d, i) => ({
        instanceId: makeInstanceId(d.skuId),
        skuId: d.skuId,
        variantId: d.variantId,
        x: 50 + (d.xCm / opt.deskLength) * 70,
        y: 65,
        xCm: d.xCm,
        zCm: d.zCm,
        zIndex: 25 + i,
        scale: 1,
        snappedTarget: "Auto-placed by Space Solver",
      }));
      return {
        studioMode: "build",
        deskLength: opt.deskLength,
        deskDepthCm: 76,
        deskTopVariantId: opt.woodFinish,
        deskFrameVariantId: opt.metalFinish,
        mountMode: opt.mountMode,
        pillarHeightCm: opt.pillarHeightCm,
        wallBays: opt.wallBays,
        wallModules: opt.wallModules.map((m) => ({
          ...m,
          id: makeInstanceId("wm"),
        })),
        placedItems: desktop,
        selectedTarget: null,
        cameraPreset: "hero",
        statusToast: `Applied setup: ${opt.title}`,
      };
    }),

  loadDemoPreset: () =>
    set({
      deskLength: 210,
      deskDepthCm: 76,
      deskTopVariantId: "birch",
      deskFrameVariantId: "matte_black",
      mountMode: "wall_track",
      pillarHeightCm: 120,
      wallBays: [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
      wallModules: makeDefaultWallModules(),
      placedItems: makeDefaultDesktopItems(),
      selectedTarget: null,
      explodedView: false,
      dragPreview: null,
      cameraPreset: "hero",
      statusToast: "Reset to flagship Rendly studio setup",
    }),

  clearPlacedItems: () =>
    set({
      wallModules: [],
      placedItems: [],
      selectedTarget: null,
      lastDroppedInstanceId: null,
      statusToast: "Cleared setup — pick modules from the bottom library",
    }),

  exportConfigJson: () => {
    const s = get();
    return JSON.stringify(
      {
        version: 1,
        deskLength: s.deskLength,
        deskDepthCm: s.deskDepthCm,
        deskTopVariantId: s.deskTopVariantId,
        deskFrameVariantId: s.deskFrameVariantId,
        mountMode: s.mountMode,
        pillarHeightCm: s.pillarHeightCm,
        wallBays: s.wallBays,
        wallModules: s.wallModules,
        placedItems: s.placedItems,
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
        deskLength: parsed.deskLength,
        deskDepthCm:
          typeof parsed.deskDepthCm === "number" ? parsed.deskDepthCm : 76,
        deskTopVariantId: parsed.deskTopVariantId ?? "birch",
        deskFrameVariantId: parsed.deskFrameVariantId ?? "matte_black",
        mountMode: parsed.mountMode ?? "wall_track",
        pillarHeightCm: parsed.pillarHeightCm ?? 120,
        wallBays: Array.isArray(parsed.wallBays)
          ? parsed.wallBays
          : [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
        wallModules: Array.isArray(parsed.wallModules) ? parsed.wallModules : [],
        placedItems: Array.isArray(parsed.placedItems) ? parsed.placedItems : [],
        roomPresetId: parsed.roomPresetId ?? "limewash",
        selectedTarget: null,
        statusToast: "Imported saved configuration",
      });
      return true;
    } catch {
      return false;
    }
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
      name: "rendly-studio-config-v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state && (state.studioMode as string) === "supply_trace") {
          state.setStudioMode("build");
        }
      },
      partialize: (state) => ({
        studioMode: state.studioMode,
        viewDimension: state.viewDimension,
        roomPresetId: state.roomPresetId,
        deskLength: state.deskLength,
        deskDepthCm: state.deskDepthCm,
        deskTopVariantId: state.deskTopVariantId,
        deskFrameVariantId: state.deskFrameVariantId,
        mountMode: state.mountMode,
        pillarHeightCm: state.pillarHeightCm,
        wallBays: state.wallBays,
        wallModules: state.wallModules,
        placedItems: state.placedItems,
        showRulers: state.showRulers,
        lampOn: state.lampOn,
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
  colorHex: string;
  dimensionsCm: { w: number; d: number; h: number };
  unitPriceUsd: number;
  quantity: number;
  subtotalUsd: number;
  isOwnedPlaceholder: boolean;
  isBaseStructure: boolean;
  instanceIds: string[];
  supplierNote?: string;
  observedPriceCny?: string | null;
  priceBasis?: "detail_sku" | "listing_promo" | "pending_detail" | "owned";
}

export function computeBomSummary(state: {
  deskLength: DeskSpanCm;
  deskDepthCm?: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  wallBays?: WallBaySpec[];
  wallModules?: WallModule[];
  placedItems: PlacedItem[];
}) {
  const lines: BomLineItem[] = [];
  const topSku =
    state.deskLength === 160
      ? "RND-TOP-160"
      : state.deskLength === 180
        ? "RND-TOP-180"
        : state.deskLength === 210
          ? "RND-TOP-210"
          : "RND-TOP-220";
  const topItem = catalogItemsBySku[topSku];
  const frameItem = catalogItemsBySku["RND-FRM-DUAL"];
  const activeDepth = state.deskDepthCm ?? 76;

  if (topItem) {
    const v =
      topItem.variants.find((x) => x.id === state.deskTopVariantId) ??
      topItem.variants[0];
    lines.push({
      key: `${topSku}:${v.id}:${activeDepth}`,
      skuId: topSku,
      name:
        activeDepth === 76
          ? topItem.name
          : `${topItem.name} (${activeDepth}cm custom depth)`,
      variantId: v.id,
      variantLabel: v.enLabel ?? v.label,
      colorHex: v.colorHex,
      dimensionsCm: { ...topItem.dimensionsCm, d: activeDepth },
      unitPriceUsd: topItem.priceUsd,
      quantity: 1,
      subtotalUsd: topItem.priceUsd,
      isOwnedPlaceholder: false,
      isBaseStructure: true,
      instanceIds: [],
      supplierNote: topItem.supplier?.supplierName,
      observedPriceCny: topItem.supplier?.observedPriceCny,
      priceBasis: topItem.supplier?.priceBasis,
    });
  }

  if (frameItem) {
    const v =
      frameItem.variants.find((x) => x.id === state.deskFrameVariantId) ??
      frameItem.variants[0];
    lines.push({
      key: `${frameItem.sku_id}:${v.id}`,
      skuId: frameItem.sku_id,
      name: frameItem.name,
      variantId: v.id,
      variantLabel: v.label,
      colorHex: v.colorHex,
      dimensionsCm: frameItem.dimensionsCm,
      unitPriceUsd: frameItem.priceUsd,
      quantity: 1,
      subtotalUsd: frameItem.priceUsd,
      isOwnedPlaceholder: false,
      isBaseStructure: true,
      instanceIds: [],
      supplierNote: frameItem.supplier?.supplierName,
      observedPriceCny: frameItem.supplier?.observedPriceCny,
      priceBasis: frameItem.supplier?.priceBasis,
    });
  }

  // Wall track pillars
  const bays = state.wallBays ?? [];
  const mods = state.wallModules ?? [];
  if (bays.length > 0) {
    const pilItem = catalogItemsBySku["RND-PIL-SLIM"];
    if (pilItem) {
      const v =
        pilItem.variants.find((x) => x.id === state.deskFrameVariantId) ??
        pilItem.variants[0];
      const qty = bays.length + 1;
      lines.push({
        key: `${pilItem.sku_id}:${v.id}`,
        skuId: pilItem.sku_id,
        name: pilItem.name,
        variantId: v.id,
        variantLabel: v.label,
        colorHex: v.colorHex,
        dimensionsCm: pilItem.dimensionsCm,
        unitPriceUsd: pilItem.priceUsd,
        quantity: qty,
        subtotalUsd: pilItem.priceUsd * qty,
        isOwnedPlaceholder: false,
        isBaseStructure: true,
        instanceIds: [],
        supplierNote: pilItem.supplier?.supplierName,
        observedPriceCny: pilItem.supplier?.observedPriceCny,
        priceBasis: pilItem.supplier?.priceBasis,
      });
    }
  }

  // Wall modules grouped by SKU + variant
  const wallGrouped = new Map<string, BomLineItem>();
  for (const mod of mods) {
    const bay = bays[mod.bayIndex];
    const widthCm = bay?.widthCm ?? 80;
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
    const key = `wall:${skuId}:${v.id}`;
    const existing = wallGrouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.subtotalUsd = existing.unitPriceUsd * existing.quantity;
    } else {
      wallGrouped.set(key, {
        key,
        skuId,
        name: item.name,
        variantId: v.id,
        variantLabel: v.label,
        colorHex: v.colorHex,
        dimensionsCm: { ...item.dimensionsCm, w: widthCm },
        unitPriceUsd: item.priceUsd,
        quantity: 1,
        subtotalUsd: item.priceUsd,
        isOwnedPlaceholder: false,
        isBaseStructure: true,
        instanceIds: [],
        supplierNote: item.supplier?.supplierName,
        observedPriceCny: item.supplier?.observedPriceCny,
        priceBasis: item.supplier?.priceBasis,
      });
    }
  }

  const grouped = new Map<string, BomLineItem>();
  for (const placed of state.placedItems) {
    const item = catalogItemsBySku[placed.skuId];
    if (!item) continue;
    const v =
      item.variants.find((x) => x.id === placed.variantId) ?? item.variants[0];
    const key = `${placed.skuId}:${v.id}`;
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
        variantLabel: v.label,
        colorHex: v.colorHex,
        dimensionsCm: item.dimensionsCm,
        unitPriceUsd: item.priceUsd,
        quantity: 1,
        subtotalUsd: item.isOwnedPlaceholder ? 0 : item.priceUsd,
        isOwnedPlaceholder: Boolean(item.isOwnedPlaceholder),
        isBaseStructure: false,
        instanceIds: [placed.instanceId],
        supplierNote: item.supplier?.supplierName,
        observedPriceCny: item.supplier?.observedPriceCny,
        priceBasis: item.supplier?.priceBasis,
      });
    }
  }

  const allLines = [...lines, ...wallGrouped.values(), ...grouped.values()];
  const totalPriceUsd = allLines.reduce((acc, l) => acc + l.subtotalUsd, 0);
  const totalPieces = allLines.reduce((acc, l) => acc + l.quantity, 0);

  return {
    lines: allLines,
    totalPriceUsd,
    totalPieces,
    placedCount: state.placedItems.length + mods.length,
  };
}
