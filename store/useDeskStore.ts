"use client";

import { create } from "zustand";
import { catalogItemsBySku, getRoomPreset } from "@/lib/catalog";
import { computeSnapPosition, getDeskBounds, getSmartClickPlacement } from "@/lib/snapping";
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
  zIndex: number;
  scale: number;
  snappedTarget?: string;
}

export type SelectedTarget =
  | { type: "instance"; instanceId: string }
  | { type: "desk_top" }
  | { type: "desk_frame" }
  | null;

interface DeskGameStoreState {
  sceneMode: "room" | "desk";
  isZooming: boolean;
  roomPresetId: RoomPreset["id"];
  customRoomImageUrl: string | null;
  customWallHex: string | null;
  customWallIsDark: boolean;

  deskLength: 210 | 220;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;

  placedItems: PlacedItem[];
  nextZIndex: number;
  selectedTarget: SelectedTarget;
  activeDockTab: DockTabId;

  lastDroppedInstanceId: string | null;
  statusToast: string | null;

  bomDrawerOpen: boolean;
  posterModalOpen: boolean;

  // 场景与房间氛围动作
  setSceneMode: (mode: "room" | "desk") => void;
  setIsZooming: (zooming: boolean) => void;
  setRoomPreset: (id: RoomPreset["id"]) => void;
  setCustomRoomPhoto: (dataUrl: string, wallHex: string, isDark: boolean) => void;
  clearCustomRoomPhoto: () => void;

  // 桌板底座动作
  setDeskLength: (length: 210 | 220) => void;
  setDeskTopVariant: (variantId: WoodFinishId) => void;
  setDeskFrameVariant: (variantId: MetalFinishId) => void;

  // 放置实例数组动作
  addPlacedItemAt: (skuId: string, rawX: number, rawY: number) => string | null;
  quickAddPlacedItem: (skuId: string) => string | null;
  updatePlacedItemPosition: (
    instanceId: string,
    x: number,
    y: number,
    snappedTarget?: string
  ) => void;
  updatePlacedItemVariant: (instanceId: string, variantId: string) => void;
  duplicatePlacedItem: (instanceId: string) => void;
  removePlacedItem: (instanceId: string) => void;
  bringToFront: (instanceId: string) => void;

  // 示范配置与重置
  loadDemoPreset: () => void;
  clearPlacedItems: () => void;

  // 交互 UI 控制
  setSelectedTarget: (target: SelectedTarget) => void;
  setActiveDockTab: (tab: DockTabId) => void;
  setBomDrawerOpen: (open: boolean) => void;
  setPosterModalOpen: (open: boolean) => void;
  clearStatusToast: () => void;
}

let instanceSeq = 1;
function makeInstanceId(skuId: string) {
  instanceSeq += 1;
  return `${skuId}-${Date.now().toString(36)}-${instanceSeq}`;
}

function getLayerBaseZ(skuId: string) {
  const item = catalogItemsBySku[skuId];
  if (!item) return 20;
  if (item.category === "pegboard" || item.category === "overhead_shelf") return 14;
  if (item.category === "pillar") return 18;
  if (item.category === "monitor_riser") return 22;
  if (
    item.category === "headphone_hook" ||
    item.category === "small_hook" ||
    item.category === "storage_box"
  ) {
    return 32;
  }
  return 26;
}

export const useDeskStore = create<DeskGameStoreState>((set, get) => ({
  sceneMode: "room",
  isZooming: false,
  roomPresetId: "limewash",
  customRoomImageUrl: null,
  customWallHex: null,
  customWallIsDark: false,

  deskLength: 220,
  deskTopVariantId: "walnut",
  deskFrameVariantId: "matte_black",

  placedItems: [],
  nextZIndex: 40,
  selectedTarget: null,
  activeDockTab: "pillars_frames",

  lastDroppedInstanceId: null,
  statusToast: null,

  bomDrawerOpen: false,
  posterModalOpen: false,

  setSceneMode: (mode) =>
    set({ sceneMode: mode, selectedTarget: null }),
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
      statusToast: `已提取房间墙面色 ${wallHex}`,
    }),

  clearCustomRoomPhoto: () =>
    set({
      customRoomImageUrl: null,
      customWallHex: null,
    }),

  setDeskLength: (length) =>
    set((state) => {
      const bounds = getDeskBounds(length);
      const clampedItems = state.placedItems.map((p) => {
        const item = catalogItemsBySku[p.skuId];
        if (
          item?.snapBehavior === "desk_edge_pillar" ||
          item?.snapBehavior === "desk_surface"
        ) {
          return {
            ...p,
            x: Math.min(bounds.right - 3, Math.max(bounds.left + 3, p.x)),
          };
        }
        return p;
      });
      return {
        deskLength: length,
        placedItems: clampedItems,
      };
    }),

  setDeskTopVariant: (variantId) => set({ deskTopVariantId: variantId }),
  setDeskFrameVariant: (variantId) => set({ deskFrameVariantId: variantId }),

  addPlacedItemAt: (skuId, rawX, rawY) => {
    const item = catalogItemsBySku[skuId];
    if (!item) return null;

    // 底座类（桌板/桌架）点击时直接应用材质或高亮提示，不重复堆叠底座
    if (item.category === "desk_top") {
      const length = skuId === "RND-TOP-210" ? 210 : 220;
      set({
        deskLength: length,
        selectedTarget: { type: "desk_top" },
        statusToast: `已切换为 ${length}cm 实木桌板`,
      });
      return null;
    }
    if (item.category === "desk_frame") {
      set({
        selectedTarget: { type: "desk_frame" },
        statusToast: "已选中底座承重桌架，可点击胶囊切换黑/银金属",
      });
      return null;
    }

    const state = get();
    const snapped = computeSnapPosition(
      skuId,
      rawX,
      rawY,
      state.deskLength,
      state.placedItems
    );

    const instanceId = makeInstanceId(skuId);
    const zIndex = Math.max(getLayerBaseZ(skuId), state.nextZIndex);
    const newItem: PlacedItem = {
      instanceId,
      skuId,
      variantId: item.defaultVariantId,
      x: snapped.x,
      y: snapped.y,
      zIndex,
      scale: 1,
      snappedTarget: snapped.snappedTarget,
    };

    set({
      placedItems: [...state.placedItems, newItem],
      nextZIndex: zIndex + 1,
      selectedTarget: { type: "instance", instanceId },
      lastDroppedInstanceId: instanceId,
      statusToast: snapped.snappedTarget ?? `已放置 ${item.shortName}`,
    });

    return instanceId;
  },

  quickAddPlacedItem: (skuId) => {
    const item = catalogItemsBySku[skuId];
    if (!item) return null;

    if (item.category === "desk_top") {
      const length = skuId === "RND-TOP-210" ? 210 : 220;
      set({
        deskLength: length,
        selectedTarget: { type: "desk_top" },
        statusToast: `已切换为 ${length}cm 实木桌板`,
      });
      return null;
    }
    if (item.category === "desk_frame") {
      set({
        selectedTarget: { type: "desk_frame" },
        statusToast: "已选中底座承重桌架",
      });
      return null;
    }

    const state = get();
    const snapped = getSmartClickPlacement(
      skuId,
      state.deskLength,
      state.placedItems
    );

    const instanceId = makeInstanceId(skuId);
    const zIndex = Math.max(getLayerBaseZ(skuId), state.nextZIndex);
    const newItem: PlacedItem = {
      instanceId,
      skuId,
      variantId: item.defaultVariantId,
      x: snapped.x,
      y: snapped.y,
      zIndex,
      scale: 1,
      snappedTarget: snapped.snappedTarget,
    };

    set({
      placedItems: [...state.placedItems, newItem],
      nextZIndex: zIndex + 1,
      selectedTarget: { type: "instance", instanceId },
      lastDroppedInstanceId: instanceId,
      statusToast: snapped.snappedTarget ?? `已放置 ${item.shortName}`,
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
              snappedTarget: snappedTarget ?? p.snappedTarget,
            }
          : p
      ),
      statusToast: snappedTarget ?? state.statusToast,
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
    const snapped = computeSnapPosition(
      src.skuId,
      src.x + 5,
      src.y,
      state.deskLength,
      state.placedItems
    );
    const copyId = makeInstanceId(src.skuId);
    const nextZ = state.nextZIndex + 1;
    const copyItem: PlacedItem = {
      ...src,
      instanceId: copyId,
      x: snapped.x,
      y: snapped.y,
      zIndex: nextZ,
      snappedTarget: snapped.snappedTarget,
    };
    set({
      placedItems: [...state.placedItems, copyItem],
      nextZIndex: nextZ,
      selectedTarget: { type: "instance", instanceId: copyId },
      lastDroppedInstanceId: copyId,
      statusToast: "已复制同款模块",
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

  loadDemoPreset: () =>
    set(() => {
      const demo: PlacedItem[] = [
        {
          instanceId: makeInstanceId("RND-PIL-SLIM"),
          skuId: "RND-PIL-SLIM",
          variantId: "matte_black",
          x: 18.5,
          y: 65.5,
          zIndex: 18,
          scale: 1,
          snappedTarget: "已贴合桌面上沿立起",
        },
        {
          instanceId: makeInstanceId("RND-PIL-SLIM"),
          skuId: "RND-PIL-SLIM",
          variantId: "matte_black",
          x: 35.5,
          y: 65.5,
          zIndex: 18,
          scale: 1,
          snappedTarget: "已贴合桌面上沿立起",
        },
        {
          instanceId: makeInstanceId("RND-SHF-100"),
          skuId: "RND-SHF-100",
          variantId: "walnut",
          x: 27,
          y: 38.5,
          zIndex: 20,
          scale: 1,
          snappedTarget: "已对齐立柱区间",
        },
        {
          instanceId: makeInstanceId("RND-PEG-8040"),
          skuId: "RND-PEG-8040",
          variantId: "matte_black",
          x: 74,
          y: 41,
          zIndex: 15,
          scale: 1,
          snappedTarget: "已贴合墙面",
        },
        {
          instanceId: makeInstanceId("RND-HOK-01"),
          skuId: "RND-HOK-01",
          variantId: "brushed_silver",
          x: 69,
          y: 43,
          zIndex: 32,
          scale: 1,
          snappedTarget: "已挂载至洞洞板",
        },
        {
          instanceId: makeInstanceId("RND-BOX-ORG"),
          skuId: "RND-BOX-ORG",
          variantId: "warm_white",
          x: 78.5,
          y: 38,
          zIndex: 32,
          scale: 1,
          snappedTarget: "已挂载至洞洞板",
        },
        {
          instanceId: makeInstanceId("RND-PLT-MINI"),
          skuId: "RND-PLT-MINI",
          variantId: "terracotta",
          x: 24,
          y: 37,
          zIndex: 28,
          scale: 1,
          snappedTarget: "已贴合悬浮层板",
        },
        {
          instanceId: makeInstanceId("RND-RSR-120"),
          skuId: "RND-RSR-120",
          variantId: "walnut",
          x: 52,
          y: 65.5,
          zIndex: 22,
          scale: 1,
          snappedTarget: "已贴合桌面",
        },
        {
          instanceId: makeInstanceId("RND-OWN-MONITOR"),
          skuId: "RND-OWN-MONITOR",
          variantId: "matte_black",
          x: 52,
          y: 61.6,
          zIndex: 29,
          scale: 1,
          snappedTarget: "已贴合增高架台面",
        },
        {
          instanceId: makeInstanceId("RND-LMP-WARM"),
          skuId: "RND-LMP-WARM",
          variantId: "matte_black",
          x: 24,
          y: 65.5,
          zIndex: 30,
          scale: 1,
          snappedTarget: "已贴合桌面",
        },
        {
          instanceId: makeInstanceId("RND-TRY-01"),
          skuId: "RND-TRY-01",
          variantId: "walnut",
          x: 71,
          y: 65.5,
          zIndex: 27,
          scale: 1,
          snappedTarget: "已贴合桌面",
        },
        {
          instanceId: makeInstanceId("RND-OWN-MARSHALL"),
          skuId: "RND-OWN-MARSHALL",
          variantId: "cream_brass",
          x: 80.5,
          y: 65.5,
          zIndex: 30,
          scale: 1,
          snappedTarget: "已贴合桌面",
        },
      ];
      return {
        sceneMode: "desk",
        deskLength: 220,
        deskTopVariantId: "walnut",
        deskFrameVariantId: "matte_black",
        placedItems: demo,
        nextZIndex: 55,
        selectedTarget: null,
        lastDroppedInstanceId: null,
        statusToast: "已加载示范：暖工业双人电竞桌",
      };
    }),

  clearPlacedItems: () =>
    set({
      placedItems: [],
      selectedTarget: null,
      lastDroppedInstanceId: null,
      statusToast: "画布已清空，可重新自由放置模块",
    }),

  setSelectedTarget: (target) => set({ selectedTarget: target }),
  setActiveDockTab: (tab) => set({ activeDockTab: tab }),
  setBomDrawerOpen: (open) => set({ bomDrawerOpen: open }),
  setPosterModalOpen: (open) => set({ posterModalOpen: open }),
  clearStatusToast: () => set({ statusToast: null }),
}));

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
}

export function computeBomSummary(state: {
  deskLength: 210 | 220;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  placedItems: PlacedItem[];
}) {
  const lines: BomLineItem[] = [];
  const topSku = state.deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
  const topItem = catalogItemsBySku[topSku];
  const frameItem = catalogItemsBySku["RND-FRM-DUAL"];

  if (topItem) {
    const v =
      topItem.variants.find((x) => x.id === state.deskTopVariantId) ??
      topItem.variants[0];
    lines.push({
      key: `${topSku}:${v.id}`,
      skuId: topSku,
      name: topItem.name,
      variantId: v.id,
      variantLabel: v.label,
      colorHex: v.colorHex,
      dimensionsCm: topItem.dimensionsCm,
      unitPriceUsd: topItem.priceUsd,
      quantity: 1,
      subtotalUsd: topItem.priceUsd,
      isOwnedPlaceholder: false,
      isBaseStructure: true,
      instanceIds: [],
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
    });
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
      });
    }
  }

  const allLines = [...lines, ...grouped.values()];
  const totalPriceUsd = allLines.reduce((acc, l) => acc + l.subtotalUsd, 0);
  const totalPieces = allLines.reduce((acc, l) => acc + l.quantity, 0);

  return {
    lines: allLines,
    totalPriceUsd,
    totalPieces,
    placedCount: state.placedItems.length,
  };
}
