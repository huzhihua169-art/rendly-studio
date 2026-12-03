"use client";

import { create } from "zustand";
import { catalogData, catalogItemsBySku } from "@/lib/catalog";
import type {
  MetalFinishId,
  Position2D,
  WoodFinishId,
} from "@/types/catalog";

export interface ModuleSelection {
  sku_id: string;
  enabled: boolean;
  quantity: number;
  variantId: string;
  position: Position2D;
  mountTarget?: "pegboard" | "desk_top";
}

export interface ValidationNotice {
  id: string;
  level: "gentle" | "info";
  title: string;
  detail: string;
}

export interface MoodSwatchesState {
  wallHex: string;
  wallLabel: string;
  floorHex: string;
  floorLabel: string;
}

interface DeskStoreState {
  deskLength: 210 | 220;
  globalWood: WoodFinishId;
  globalMetal: MetalFinishId;
  moodSwatches: MoodSwatchesState;
  modules: Record<string, ModuleSelection>;
  activeTab: "2d" | "3d";
  selectedSkuId: string | null;
  bomCollapsed: boolean;
  guardrailNotice: string | null;
  autoArrangeTick: number;
  lastTransitionReason: "color" | "item" | "layout" | null;

  setDeskLength: (length: 210 | 220) => void;
  setGlobalWood: (wood: WoodFinishId) => void;
  setGlobalMetal: (metal: MetalFinishId) => void;
  setMoodSwatch: (
    key: "wall" | "floor",
    hex: string,
    label?: string
  ) => void;
  setItemVariant: (sku_id: string, variantId: string) => void;
  toggleItem: (sku_id: string) => void;
  setItemQuantity: (sku_id: string, delta: number) => void;
  setMountTarget: (sku_id: string, target: "pegboard" | "desk_top") => void;
  updateItemPosition: (sku_id: string, pos: Position2D) => void;
  autoArrangeLayout: () => void;
  setActiveTab: (tab: "2d" | "3d") => void;
  setSelectedSkuId: (sku_id: string | null) => void;
  setBomCollapsed: (collapsed: boolean) => void;
  clearGuardrailNotice: () => void;
}

function buildInitialModules(): Record<string, ModuleSelection> {
  const result: Record<string, ModuleSelection> = {};
  for (const item of catalogData.items) {
    result[item.sku_id] = {
      sku_id: item.sku_id,
      enabled: Boolean(item.defaultEnabled),
      quantity: 1,
      variantId: item.defaultVariantId,
      position: { ...item.defaultPosition },
      mountTarget: item.category === "headphone_hook" ? "pegboard" : undefined,
    };
  }
  return result;
}

function clampPosition(pos: Position2D): Position2D {
  return {
    x: Math.round(Math.min(91, Math.max(9, pos.x)) * 10) / 10,
    y: Math.round(Math.min(89, Math.max(11, pos.y)) * 10) / 10,
  };
}

const wallSwatch = catalogData.roomSpec.referenceSwatches.find(
  (s) => s.id === "wall"
);
const floorSwatch = catalogData.roomSpec.referenceSwatches.find(
  (s) => s.id === "floor"
);

export const useDeskStore = create<DeskStoreState>((set, get) => ({
  deskLength: 220,
  globalWood: "walnut",
  globalMetal: "matte_black",
  moodSwatches: {
    wallHex: wallSwatch?.defaultHex ?? "#DFD8CC",
    wallLabel: wallSwatch?.presets[0]?.label ?? "暖灰石灰壁",
    floorHex: floorSwatch?.defaultHex ?? "#A68868",
    floorLabel: floorSwatch?.presets[0]?.label ?? "烟熏橡木地板",
  },
  modules: buildInitialModules(),
  activeTab: "2d",
  selectedSkuId: null,
  bomCollapsed: false,
  guardrailNotice: null,
  autoArrangeTick: 0,
  lastTransitionReason: null,

  setDeskLength: (length) =>
    set((state) => {
      const targetSku = length === 210 ? "RND-TOP-210" : "RND-TOP-220";
      const otherSku = length === 210 ? "RND-TOP-220" : "RND-TOP-210";
      const otherModule = state.modules[otherSku];
      const targetModule = state.modules[targetSku];

      return {
        deskLength: length,
        guardrailNotice: null,
        lastTransitionReason: "color",
        modules: {
          ...state.modules,
          [otherSku]: {
            ...otherModule,
            enabled: false,
          },
          [targetSku]: {
            ...targetModule,
            enabled: true,
            variantId: state.globalWood,
            position: otherModule?.enabled
              ? { ...otherModule.position }
              : { ...targetModule.position },
          },
        },
      };
    }),

  setGlobalWood: (wood) =>
    set((state) => {
      const updated = { ...state.modules };
      for (const item of catalogData.items) {
        const mod = updated[item.sku_id];
        if (!mod) continue;
        const hasRequestedWood = item.variants.some((v) => v.id === wood);
        if (hasRequestedWood) {
          updated[item.sku_id] = { ...mod, variantId: wood };
        } else if (
          item.category === "overhead_shelf" ||
          item.category === "desk_tray"
        ) {
          // 悬浮层板与托盘仅提供胡桃木与哑光黑；切至浅橡木时自动切换为哑光黑金属以保持搭配协调
          const fallbackBlack = item.variants.find(
            (v) => v.id === "matte_black"
          );
          if (fallbackBlack && wood === "oak") {
            updated[item.sku_id] = { ...mod, variantId: fallbackBlack.id };
          }
        }
      }
      return {
        globalWood: wood,
        modules: updated,
        lastTransitionReason: "color",
      };
    }),

  setGlobalMetal: (metal) =>
    set((state) => {
      const updated = { ...state.modules };
      for (const item of catalogData.items) {
        const mod = updated[item.sku_id];
        if (!mod) continue;
        const isWoodFirst =
          item.category === "desk_top" ||
          item.category === "monitor_riser" ||
          item.category === "overhead_shelf" ||
          item.category === "desk_tray";
        if (isWoodFirst) continue;
        const hasRequestedMetal = item.variants.some((v) => v.id === metal);
        if (hasRequestedMetal) {
          updated[item.sku_id] = { ...mod, variantId: metal };
        }
      }
      return {
        globalMetal: metal,
        modules: updated,
        lastTransitionReason: "color",
      };
    }),

  setMoodSwatch: (key, hex, label) =>
    set((state) => ({
      moodSwatches:
        key === "wall"
          ? {
              ...state.moodSwatches,
              wallHex: hex,
              wallLabel: label ?? "自定义墙面色",
            }
          : {
              ...state.moodSwatches,
              floorHex: hex,
              floorLabel: label ?? "自定义地板色",
            },
      lastTransitionReason: "color",
    })),

  setItemVariant: (sku_id, variantId) =>
    set((state) => ({
      modules: {
        ...state.modules,
        [sku_id]: {
          ...state.modules[sku_id],
          variantId,
        },
      },
      lastTransitionReason: "color",
    })),

  toggleItem: (sku_id) => {
    const state = get();
    const item = catalogItemsBySku[sku_id];
    const current = state.modules[sku_id];
    if (!item || !current) return;

    const nextEnabled = !current.enabled;
    const pegboardEnabled = state.modules["RND-PEG-8040"]?.enabled ?? false;
    const activeDeskTopSku =
      state.deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
    const deskTopEnabled = state.modules[activeDeskTopSku]?.enabled ?? false;

    // 防呆 1：开启耳机挂架时必须依赖洞洞板或桌板
    if (nextEnabled && item.category === "headphone_hook") {
      if (!pegboardEnabled && !deskTopEnabled) {
        set({
          guardrailNotice:
            "防呆校验：耳机挂架需挂载于「模块化洞洞板」或夹持在「桌板」边缘，请先开启其中至少一项。",
        });
        return;
      }
      set({
        guardrailNotice: pegboardEnabled
          ? null
          : "提示：当前未启用洞洞板，耳机挂架将默认以桌板边缘夹持方式安装。",
        lastTransitionReason: "item",
        modules: {
          ...state.modules,
          [sku_id]: {
            ...current,
            enabled: true,
            quantity: Math.max(1, current.quantity),
            mountTarget: pegboardEnabled ? "pegboard" : "desk_top",
          },
        },
      });
      return;
    }

    // 防呆 2：关闭洞洞板时，若耳机挂架正在使用洞洞板挂载，自动回退至桌板或收起
    if (!nextEnabled && item.category === "pegboard") {
      const hookMod = state.modules["RND-HOK-01"];
      if (hookMod?.enabled) {
        if (deskTopEnabled) {
          set({
            guardrailNotice:
              "防呆校验：洞洞板已关闭，「便携耳机挂架」已自动切换为桌板边缘夹持安装。",
            lastTransitionReason: "item",
            modules: {
              ...state.modules,
              [sku_id]: { ...current, enabled: false },
              "RND-HOK-01": { ...hookMod, mountTarget: "desk_top" },
            },
          });
          return;
        } else {
          set({
            guardrailNotice:
              "防呆校验：洞洞板与桌板均已关闭，依赖挂载的「便携耳机挂架」已同步收起。",
            lastTransitionReason: "item",
            modules: {
              ...state.modules,
              [sku_id]: { ...current, enabled: false },
              "RND-HOK-01": { ...hookMod, enabled: false },
            },
          });
          return;
        }
      }
    }

    // 防呆 3：关闭桌板时，若耳机挂架仅依赖桌板则切换至洞洞板或收起
    if (!nextEnabled && item.category === "desk_top") {
      const hookMod = state.modules["RND-HOK-01"];
      if (hookMod?.enabled && !pegboardEnabled) {
        set({
          guardrailNotice:
            "防呆校验：桌板与洞洞板均已关闭，依赖挂载的「便携耳机挂架」已自动收起。",
          lastTransitionReason: "item",
          modules: {
            ...state.modules,
            [sku_id]: { ...current, enabled: false },
            "RND-HOK-01": { ...hookMod, enabled: false },
          },
        });
        return;
      }
      if (hookMod?.enabled && pegboardEnabled && hookMod.mountTarget === "desk_top") {
        set({
          guardrailNotice:
            "防呆校验：桌板已关闭，「便携耳机挂架」已自动改挂至模块化洞洞板。",
          lastTransitionReason: "item",
          modules: {
            ...state.modules,
            [sku_id]: { ...current, enabled: false },
            "RND-HOK-01": { ...hookMod, mountTarget: "pegboard" },
          },
        });
        return;
      }
    }

    set({
      guardrailNotice: null,
      lastTransitionReason: "item",
      modules: {
        ...state.modules,
        [sku_id]: {
          ...current,
          enabled: nextEnabled,
          quantity: nextEnabled ? Math.max(1, current.quantity) : current.quantity,
        },
      },
    });
  },

  setItemQuantity: (sku_id, delta) =>
    set((state) => {
      const item = catalogItemsBySku[sku_id];
      const current = state.modules[sku_id];
      if (!item || !current) return state;

      const nextQty = Math.max(0, Math.min(4, (current.enabled ? current.quantity : 0) + delta));
      if (nextQty === 0) {
        return {
          lastTransitionReason: "item",
          modules: {
            ...state.modules,
            [sku_id]: { ...current, enabled: false, quantity: 1 },
          },
        };
      }
      return {
        guardrailNotice: null,
        lastTransitionReason: "item",
        modules: {
          ...state.modules,
          [sku_id]: { ...current, enabled: true, quantity: nextQty },
        },
      };
    }),

  setMountTarget: (sku_id, target) =>
    set((state) => {
      const pegboardEnabled = state.modules["RND-PEG-8040"]?.enabled ?? false;
      const activeDeskTopSku =
        state.deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
      const deskTopEnabled = state.modules[activeDeskTopSku]?.enabled ?? false;

      if (target === "pegboard" && !pegboardEnabled) {
        return {
          guardrailNotice: "防呆校验：请先开启「模块化洞洞板」，才可切换为洞洞板挂载。",
        };
      }
      if (target === "desk_top" && !deskTopEnabled) {
        return {
          guardrailNotice: "防呆校验：请先开启「桌板」，才可切换为桌板边缘夹持。",
        };
      }

      return {
        guardrailNotice: null,
        modules: {
          ...state.modules,
          [sku_id]: {
            ...state.modules[sku_id],
            mountTarget: target,
          },
        },
      };
    }),

  updateItemPosition: (sku_id, pos) =>
    set((state) => ({
      modules: {
        ...state.modules,
        [sku_id]: {
          ...state.modules[sku_id],
          position: clampPosition(pos),
        },
      },
    })),

  autoArrangeLayout: () =>
    set((state) => {
      const updated = { ...state.modules };
      for (const item of catalogData.items) {
        if (updated[item.sku_id]) {
          updated[item.sku_id] = {
            ...updated[item.sku_id],
            position: { ...item.defaultPosition },
          };
        }
      }
      return {
        modules: updated,
        autoArrangeTick: state.autoArrangeTick + 1,
        lastTransitionReason: "layout",
        guardrailNotice: null,
      };
    }),

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedSkuId: (sku_id) => set({ selectedSkuId: sku_id }),
  setBomCollapsed: (collapsed) => set({ bomCollapsed: collapsed }),
  clearGuardrailNotice: () => set({ guardrailNotice: null }),
}));

export function computeDeskSummary(
  modules: Record<string, ModuleSelection>,
  deskLength: 210 | 220
) {
  const activeDeskTopSku = deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
  const deskTopEnabled = modules[activeDeskTopSku]?.enabled ?? false;
  const pegboardEnabled = modules["RND-PEG-8040"]?.enabled ?? false;

  let overheadWidthCm = 0;
  let surfaceWidthCm = 0;
  let totalPriceUsd = 0;
  let activeCount = 0;
  const activeItems: Array<{
    item: (typeof catalogData.items)[number];
    selection: ModuleSelection;
  }> = [];

  for (const item of catalogData.items) {
    const sel = modules[item.sku_id];
    if (!sel || !sel.enabled) continue;
    activeItems.push({ item, selection: sel });
    activeCount += sel.quantity;

    if (!item.isOwnedPlaceholder) {
      totalPriceUsd += item.priceUsd * sel.quantity;
    }
    if (item.zone === "overhead") {
      overheadWidthCm += item.dimensionsCm.w * sel.quantity;
    } else if (item.zone === "surface") {
      surfaceWidthCm += item.dimensionsCm.w * sel.quantity;
    }
  }

  const warnings: ValidationNotice[] = [];

  if (!deskTopEnabled && activeItems.some((entry) => entry.item.zone === "surface" || entry.item.zone === "overhead")) {
    warnings.push({
      id: "missing-desk-top",
      level: "gentle",
      title: "桌板暂未开启",
      detail: "当前包含台面或上方挂载模块，建议开启 210cm / 220cm 桌板作为基础承托面。",
    });
  }

  if (overheadWidthCm > deskLength) {
    warnings.push({
      id: "overhead-width-overflow",
      level: "gentle",
      title: "上方立面组件总宽超出桌板长度",
      detail: `当前上方组件（洞洞板/层板）总宽 ${overheadWidthCm}cm，已超过所选 ${deskLength}cm 桌板（超出 ${overheadWidthCm - deskLength}cm），建议切换 220cm 桌板或减少叠加件。`,
    });
  }

  if (surfaceWidthCm > deskLength) {
    warnings.push({
      id: "surface-width-overflow",
      level: "gentle",
      title: "桌面陈列组件总宽超出桌板长度",
      detail: `当前台面组件总宽 ${surfaceWidthCm}cm，已超过所选 ${deskLength}cm 桌板（超出 ${surfaceWidthCm - deskLength}cm），部分摆件建议收归洞洞板或调整数量。`,
    });
  }

  const hookSel = modules["RND-HOK-01"];
  if (hookSel?.enabled && !pegboardEnabled && deskTopEnabled) {
    warnings.push({
      id: "hook-desk-edge",
      level: "info",
      title: "耳机挂架以桌板边缘夹持",
      detail: "未启用洞洞板，耳机挂架将安装于桌板侧边；开启洞洞板后可改为立面磁吸挂载。",
    });
  }

  const roomWidthCm = Math.round(catalogData.roomSpec.dimensionsM.w * 100);
  const walkwayRemainingCm = roomWidthCm - deskLength;

  return {
    activeItems,
    activeCount,
    totalPriceUsd,
    overheadWidthCm,
    surfaceWidthCm,
    deskLength,
    deskTopEnabled,
    pegboardEnabled,
    roomWidthCm,
    walkwayRemainingCm,
    warnings,
  };
}
