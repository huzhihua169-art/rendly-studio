import type { BuyPhase, MetalFinishId, WoodFinishId } from "@/types/catalog";

export type WallModuleType =
  | "shelf"
  | "slanted_shelf"
  | "rail_bar"
  | "drawer_cabinet"
  | "glass_cabinet"
  | "pegboard";

export interface WallModule {
  id: string;
  bayIndex: number; // 0, 1, 2...
  type: WallModuleType;
  yCm: number; // Height from floor in cm
  depthCm?: 20 | 30; // For U-Shelf: 20cm (8") or 30cm (12")
  finishId?: WoodFinishId | MetalFinishId | "warm_white";
  isOpen?: boolean; // Interactive drawer slide / glass cabinet door state in 3D
  buyPhase?: BuyPhase;
}

export interface WallBaySpec {
  widthCm: 60 | 80;
}

export type MountMode = "wall_track" | "floor_tension";
export type PillarHeightCm = 90 | 120 | 150 | 180 | 200;
export type DeskSpanCm = 120 | 140 | 160 | 180 | 210 | 220;

export interface AiRecommendationOption {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  reasoningSteps: string[];
  deskLength: DeskSpanCm;
  woodFinish: WoodFinishId;
  metalFinish: MetalFinishId;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  desktopSkus: Array<{
    skuId: string;
    variantId: string;
    xCm: number; // relative to desk center (-w/2 .. +w/2)
    zCm: number; // relative to desk back (-d/2 .. +d/2)
  }>;
}

export interface FactoryOrderLine {
  skuName: string;
  factoryRef: string;
  quantity: number;
  unitNote: string;
  priceDisplay: string;
  offerUrl: string | null;
  offerId?: string;
  supplierSkuCode?: string;
  unitCostCny?: number;
  unitRetailUsd?: number;
  anomalyFlag?: string;
  isAutoAccessory?: boolean;
}

export interface PurchaseSkuLine {
  offerId: string;
  supplierSkuCode: string;
  moduleName: string;
  specLabel: string;
  quantity: number;
  unitCostCny: number;
  lineCostCny: number;
  unitRetailUsd: number;
  lineRetailUsd: number;
  isAutoRail?: boolean;
}

export interface SupplyChainTraceReport {
  luchuangLines: FactoryOrderLine[];
  jijianhuiLines: FactoryOrderLine[];
  customLines: FactoryOrderLine[];
  purchaseLines: PurchaseSkuLine[];
  railSplitPlan: string;
  totalCostCny: number;
  autoAccessoriesCount: number;
  anomalyWarnings: string[];
  installSteps: Array<{
    step: number;
    title: string;
    detail: string;
    hardwareNote: string;
  }>;
}

/**
 * 基于真实 1688 SKU 尺寸（桌板 160/180/210/220cm，层板与柜体 60/80cm，梯柱 90/120/150/180/200cm）
 * 执行物理边界与模组兼容性求解，绝不编造不存在的尺码。
 */
export function solveAiRoomRecommendations(
  wallWidthCm: number,
  scenario: "minimal_study" | "dual_creator" | "rental_no_drill"
): AiRecommendationOption[] {
  const safeMaxSpan = Math.max(120, wallWidthCm - 16);

  // 求解适合当前墙宽的桌板尺寸
  const deskLength: DeskSpanCm =
    safeMaxSpan >= 220
      ? 220
      : safeMaxSpan >= 210
        ? 210
        : safeMaxSpan >= 180
          ? 180
          : 160;

  // 求解适合当前墙宽的墙面轨道跨度组合 (每跨只能是真实 1688 SKU 的 60cm 或 80cm)
  let baysTwo: WallBaySpec[] = [{ widthCm: 80 }, { widthCm: 60 }];
  if (safeMaxSpan >= 200) {
    baysTwo = [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }];
  } else if (safeMaxSpan >= 160) {
    baysTwo = [{ widthCm: 80 }, { widthCm: 80 }];
  } else if (safeMaxSpan >= 140) {
    baysTwo = [{ widthCm: 80 }, { widthCm: 60 }];
  } else {
    baysTwo = [{ widthCm: 80 }];
  }

  const totalBayWidth = baysTwo.reduce((acc, b) => acc + b.widthCm, 0);
  const sideMargin = Math.round((wallWidthCm - totalBayWidth) / 2);

  const pillarCount = baysTwo.length + 1;

  const opt1: AiRecommendationOption = {
    id: "ai-birch-wall",
    title: "Birch Marine Ply · Architectural Wall System",
    subtitle: `${deskLength}cm Desktop + ${baysTwo.map((b) => `${b.widthCm}cm`).join(" + ")} Track Bays`,
    badge: scenario === "rental_no_drill" ? "No-Drill First" : "Balanced Pick",
    reasoningSteps: [
      `Measured ${wallWidthCm}cm available wall width with ${safeMaxSpan}cm clear mounting span`,
      `Matched ${deskLength}cm solid timber desktop with under-frame cable clearance`,
      `Configured ${baysTwo.length} modular bays (${totalBayWidth}cm total width, ~${sideMargin}cm side margin)`,
      `Paired ${pillarCount} slotted aluminum uprights with 3mm carbon-steel shelf brackets`,
    ],
    deskLength,
    woodFinish: "birch",
    metalFinish: "brushed_silver",
    mountMode: scenario === "rental_no_drill" ? "floor_tension" : "wall_track",
    pillarHeightCm: scenario === "rental_no_drill" ? 200 : 120,
    wallBays: baysTwo,
    wallModules: [
      { id: "m-1", bayIndex: 0, type: "shelf", yCm: 148 },
      { id: "m-2", bayIndex: 0, type: "glass_cabinet", yCm: 184 },
      ...(baysTwo.length >= 2
        ? [
            { id: "m-3", bayIndex: 1, type: "pegboard" as const, yCm: 150 },
            { id: "m-4", bayIndex: 1, type: "shelf" as const, yCm: 192 },
          ]
        : []),
      ...(baysTwo.length >= 3
        ? [
            { id: "m-5", bayIndex: 2, type: "drawer_cabinet" as const, yCm: 142 },
            { id: "m-6", bayIndex: 2, type: "shelf" as const, yCm: 178 },
          ]
        : []),
    ],
    desktopSkus: [
      { skuId: "RND-RSR-120", variantId: "birch", xCm: 0, zCm: -14 },
      { skuId: "RND-OWN-MONITOR", variantId: "brushed_silver", xCm: 0, zCm: -16 },
      { skuId: "RND-LMP-WARM", variantId: "matte_black", xCm: -Math.round(deskLength * 0.34), zCm: -12 },
      { skuId: "RND-TRY-01", variantId: "walnut", xCm: Math.round(deskLength * 0.24), zCm: 6 },
      { skuId: "RND-PLT-MINI", variantId: "terracotta", xCm: Math.round(deskLength * 0.34), zCm: -14 },
    ],
  };

  const opt2: AiRecommendationOption = {
    id: "ai-walnut-creator",
    title: "American Walnut · Creator Studio Wall",
    subtitle: `${deskLength}cm Walnut Top + Matte Black Steel + Dual Drawers`,
    badge: "Max Storage",
    reasoningSteps: [
      `Reserved lower 135cm clearance zone for a 27" display and architect task lamp`,
      `Placed dual-drawer and sliding glass cabinets within ergonomic 148–192cm reach`,
      `Added a magnetic steel pegboard for headphones, cables, and modular storage bins`,
    ],
    deskLength,
    woodFinish: "walnut",
    metalFinish: "matte_black",
    mountMode: scenario === "rental_no_drill" ? "floor_tension" : "wall_track",
    pillarHeightCm: scenario === "rental_no_drill" ? 200 : 150,
    wallBays: baysTwo,
    wallModules: [
      { id: "m2-1", bayIndex: 0, type: "drawer_cabinet", yCm: 148 },
      { id: "m2-2", bayIndex: 0, type: "shelf", yCm: 186 },
      ...(baysTwo.length >= 2
        ? [
            { id: "m2-3", bayIndex: 1, type: "pegboard" as const, yCm: 152 },
            { id: "m2-4", bayIndex: 1, type: "shelf" as const, yCm: 194 },
          ]
        : []),
      ...(baysTwo.length >= 3
        ? [
            { id: "m2-5", bayIndex: 2, type: "shelf" as const, yCm: 144 },
            { id: "m2-6", bayIndex: 2, type: "glass_cabinet" as const, yCm: 182 },
          ]
        : []),
    ],
    desktopSkus: [
      { skuId: "RND-RSR-120", variantId: "walnut", xCm: -6, zCm: -14 },
      { skuId: "RND-OWN-MONITOR", variantId: "matte_black", xCm: -6, zCm: -16 },
      { skuId: "RND-LMP-WARM", variantId: "matte_black", xCm: -Math.round(deskLength * 0.34), zCm: -10 },
      { skuId: "RND-OWN-MARSHALL", variantId: "cream_brass", xCm: Math.round(deskLength * 0.28), zCm: -12 },
      { skuId: "RND-TRY-01", variantId: "walnut", xCm: Math.round(deskLength * 0.14), zCm: 8 },
    ],
  };

  const singleBay: WallBaySpec[] = [{ widthCm: 80 }];
  const opt3: AiRecommendationOption = {
    id: "ai-rental-flex",
    title: "No-Drill Tension Poles · Compact Studio",
    subtitle: `${Math.min(deskLength, 180)}cm Desktop + 200cm Tension Uprights`,
    badge: "Zero Wall Drilling",
    reasoningSteps: [
      `Switched wall tracks to 200cm floor-to-ceiling tension poles for zero wall damage`,
      `Streamlined overhead storage to a single 80cm bay to keep compact rooms airy`,
      `Elevated shelves and pegboard above 155cm to clear desktop monitors`,
    ],
    deskLength: deskLength >= 180 ? 180 : 160,
    woodFinish: "oak",
    metalFinish: "brushed_silver",
    mountMode: "floor_tension",
    pillarHeightCm: 200,
    wallBays: singleBay,
    wallModules: [
      { id: "m3-1", bayIndex: 0, type: "pegboard", yCm: 158 },
      { id: "m3-2", bayIndex: 0, type: "shelf", yCm: 192 },
      { id: "m3-3", bayIndex: 0, type: "shelf", yCm: 222 },
    ],
    desktopSkus: [
      { skuId: "RND-RSR-120", variantId: "oak", xCm: 0, zCm: -14 },
      { skuId: "RND-OWN-MONITOR", variantId: "brushed_silver", xCm: 0, zCm: -16 },
      { skuId: "RND-LMP-WARM", variantId: "brushed_silver", xCm: -54, zCm: -10 },
      { skuId: "RND-PLT-MINI", variantId: "terracotta", xCm: 56, zCm: -14 },
    ],
  };

  return [opt1, opt2, opt3];
}

/**
 * 依据当前 3D 画布状态，实时执行跨厂拆单、辅料自动补齐、异常件重尺提示与双语安装指引生成
 */
export function computeSupplyChainTrace(params: {
  deskLength: DeskSpanCm;
  hasDesk?: boolean;
  woodFinish: WoodFinishId;
  metalFinish: MetalFinishId;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  placedDesktopCount: number;
  hasRiser: boolean;
  hasLamp: boolean;
}): SupplyChainTraceReport {
  const pillarCount = params.wallBays.length > 0 ? params.wallBays.length + 1 : 0;
  const luchuangLines: FactoryOrderLine[] = [];
  const jijianhuiLines: FactoryOrderLine[] = [];
  const customLines: FactoryOrderLine[] = [];
  const anomalyWarnings: string[] = [];

  // 1. Auto-split short wall rails (FedEx 48" safe) -> 商品ID 1068369123719
  const purchaseLines: PurchaseSkuLine[] = [];
  let rail60PerUpright = 0;
  let rail90PerUpright = 0;
  if (pillarCount > 0) {
    if (params.pillarHeightCm <= 60) {
      rail60PerUpright = 1;
    } else if (params.pillarHeightCm <= 90) {
      rail90PerUpright = 1;
    } else if (params.pillarHeightCm <= 120) {
      rail60PerUpright = 2;
    } else if (params.pillarHeightCm <= 150) {
      rail60PerUpright = 1;
      rail90PerUpright = 1;
    } else {
      rail90PerUpright = 2;
    }
  }
  const totalRail60 = pillarCount * rail60PerUpright;
  const totalRail90 = pillarCount * rail90PerUpright;
  const railSplitPlan =
    pillarCount === 0
      ? "当前无墙面轨道"
      : `${pillarCount} 根立柱 × (${[
          rail60PerUpright ? `${rail60PerUpright}×24"(60cm)` : "",
          rail90PerUpright ? `${rail90PerUpright}×35"(90cm)` : "",
        ]
          .filter(Boolean)
          .join(" + ")}) — 单件最长 ≤ 35"，安全规避 FedEx 48" 超长红线`;

  if (totalRail60 > 0) {
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: "6122951708037",
      moduleName: "短梯柱 24\" Rail (60cm)",
      specLabel: "后台自动配齐 · 避开 FedEx 48\"",
      quantity: totalRail60,
      unitCostCny: 42,
      lineCostCny: 42 * totalRail60,
      unitRetailUsd: 0,
      lineRetailUsd: 0,
      isAutoRail: true,
    });
    luchuangLines.push({
      skuName: `短梯柱 60cm / 24" (自动拆分规避超长)`,
      factoryRef: "商品ID 1068369123719 · SKU 6122951708037",
      offerId: "1068369123719",
      supplierSkuCode: "6122951708037",
      unitCostCny: 42,
      quantity: totalRail60,
      unitNote: "根",
      priceDisplay: "¥42 / 根（前台隐藏，含在整套轨道承诺内）",
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
      isAutoAccessory: true,
    });
  }
  if (totalRail90 > 0) {
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: "6122951708034",
      moduleName: "短梯柱 35\" Rail (90cm)",
      specLabel: "后台自动配齐 · 避开 FedEx 48\"",
      quantity: totalRail90,
      unitCostCny: 44,
      lineCostCny: 44 * totalRail90,
      unitRetailUsd: 0,
      lineRetailUsd: 0,
      isAutoRail: true,
    });
    luchuangLines.push({
      skuName: `短梯柱 90cm / 35" (自动拆分规避超长)`,
      factoryRef: "商品ID 1068369123719 · SKU 6122951708034",
      offerId: "1068369123719",
      supplierSkuCode: "6122951708034",
      unitCostCny: 44,
      quantity: totalRail90,
      unitNote: "根",
      priceDisplay: "¥44 / 根（前台隐藏，含在整套轨道承诺内）",
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
      isAutoAccessory: true,
    });
  }

  // 2. 统计墙面各模块按真实 1068369123719 SKU 汇总
  const uShelfCounts = new Map<string, number>();
  const slantedCounts = new Map<60 | 80, number>();
  const railBarCounts = new Map<60 | 80, number>();
  const pegboardCounts = new Map<60 | 80, number>();
  const drawerCounts = new Map<60 | 80, number>();
  const glassCounts = new Map<60 | 80, number>();
  let pegboardCount = 0;

  for (const mod of params.wallModules) {
    const bay = params.wallBays[mod.bayIndex];
    if (!bay) continue;
    if (mod.type === "shelf") {
      const depth = mod.depthCm === 20 ? 20 : 30;
      const key = `${bay.widthCm}x${depth}`;
      uShelfCounts.set(key, (uShelfCounts.get(key) ?? 0) + 1);
    } else if (mod.type === "slanted_shelf") {
      slantedCounts.set(bay.widthCm, (slantedCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "rail_bar") {
      railBarCounts.set(bay.widthCm, (railBarCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "drawer_cabinet") {
      drawerCounts.set(bay.widthCm, (drawerCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "glass_cabinet") {
      glassCounts.set(bay.widthCm, (glassCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "pegboard") {
      pegboardCounts.set(bay.widthCm, (pegboardCounts.get(bay.widthCm) ?? 0) + 1);
      pegboardCount += 1;
    }
  }

  const woodLabel =
    params.woodFinish === "birch"
      ? "桦木色(海洋板)"
      : params.woodFinish === "walnut"
        ? "北美胡桃木贴面"
        : "北欧浅橡木";

  const uShelfSkuMap: Record<
    string,
    { sku: string; cost: number; retail: number; spec: string }
  > = {
    "60x20": { sku: "6284020971394", cost: 101, retail: 69, spec: '24"×8" (60×20cm)' },
    "60x30": { sku: "6284020971395", cost: 141, retail: 89, spec: '24"×12" (60×30cm)' },
    "80x20": { sku: "6284020971397", cost: 121, retail: 85, spec: '31"×8" (80×20cm)' },
    "80x30": { sku: "6284020971398", cost: 162, retail: 109, spec: '31"×12" (80×30cm)' },
  };

  for (const [k, qty] of uShelfCounts.entries()) {
    const meta = uShelfSkuMap[k];
    if (!meta) continue;
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: meta.sku,
      moduleName: "U-Shelf（U型折边层板）",
      specLabel: meta.spec,
      quantity: qty,
      unitCostCny: meta.cost,
      lineCostCny: meta.cost * qty,
      unitRetailUsd: meta.retail,
      lineRetailUsd: meta.retail * qty,
    });
    luchuangLines.push({
      skuName: `U-Shelf ${meta.spec}`,
      factoryRef: `商品ID 1068369123719 · SKU ${meta.sku}`,
      offerId: "1068369123719",
      supplierSkuCode: meta.sku,
      unitCostCny: meta.cost,
      unitRetailUsd: meta.retail,
      quantity: qty,
      unitNote: "块",
      priceDisplay: `拿货 ¥${meta.cost} · 零售 $${meta.retail}`,
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
    });
  }

  for (const [w, qty] of slantedCounts.entries()) {
    const is80 = w === 80;
    const sku = is80 ? "6284020971403" : "6284020971402";
    const cost = is80 ? 162 : 128;
    const retail = is80 ? 109 : 89;
    const spec = is80 ? '31" (80cm)' : '24" (60cm)';
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: sku,
      moduleName: "Slanted Display Shelf（斜挂展示板）",
      specLabel: spec,
      quantity: qty,
      unitCostCny: cost,
      lineCostCny: cost * qty,
      unitRetailUsd: retail,
      lineRetailUsd: retail * qty,
    });
    luchuangLines.push({
      skuName: `斜挂展示板 ${spec}`,
      factoryRef: `商品ID 1068369123719 · SKU ${sku}`,
      offerId: "1068369123719",
      supplierSkuCode: sku,
      unitCostCny: cost,
      unitRetailUsd: retail,
      quantity: qty,
      unitNote: "块",
      priceDisplay: `拿货 ¥${cost} · 零售 $${retail}`,
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
    });
  }

  for (const [w, qty] of pegboardCounts.entries()) {
    const is80 = w === 80;
    const sku = is80 ? "6284020971405" : "6284020971404";
    const cost = is80 ? 210 : 170;
    const retail = is80 ? 139 : 119;
    const spec = is80 ? '31"×24" (80×60cm)' : '24"×24" (60×60cm)';
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: sku,
      moduleName: "Steel Pegboard（竖孔洞洞板）",
      specLabel: spec,
      quantity: qty,
      unitCostCny: cost,
      lineCostCny: cost * qty,
      unitRetailUsd: retail,
      lineRetailUsd: retail * qty,
    });
    jijianhuiLines.push({
      skuName: `竖孔洞洞板 ${spec}`,
      factoryRef: `商品ID 1068369123719 · SKU ${sku}`,
      offerId: "1068369123719",
      supplierSkuCode: sku,
      unitCostCny: cost,
      unitRetailUsd: retail,
      quantity: qty,
      unitNote: "块",
      priceDisplay: `拿货 ¥${cost} · 零售 $${retail}`,
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
    });
  }

  for (const [w, qty] of railBarCounts.entries()) {
    const is80 = w === 80;
    const sku = is80 ? "6284020971393" : "6284020971392";
    const cost = is80 ? 121 : 97;
    const retail = is80 ? 69 : 59;
    const spec = is80 ? '31" (80cm)' : '24" (60cm)';
    purchaseLines.push({
      offerId: "1068369123719",
      supplierSkuCode: sku,
      moduleName: "Bottom Rail Bar（不锈钢底部横杆）",
      specLabel: spec,
      quantity: qty,
      unitCostCny: cost,
      lineCostCny: cost * qty,
      unitRetailUsd: retail,
      lineRetailUsd: retail * qty,
    });
    luchuangLines.push({
      skuName: `不锈钢底部横杆 ${spec}`,
      factoryRef: `商品ID 1068369123719 · SKU ${sku}`,
      offerId: "1068369123719",
      supplierSkuCode: sku,
      unitCostCny: cost,
      unitRetailUsd: retail,
      quantity: qty,
      unitNote: "根",
      priceDisplay: `拿货 ¥${cost} · 零售 $${retail}`,
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
    });
  }

  for (const [w, qty] of drawerCounts.entries()) {
    luchuangLines.push({
      skuName: `双层抽屉 ${w}cm（${woodLabel}）`,
      factoryRef: "铝创家居 · LC-261203 / 通用【抽屉组件】",
      quantity: qty,
      unitNote: "组",
      priceDisplay: "通用抽屉组件列表 ¥66 红包价（整组待核价）",
      offerUrl: "https://detail.1688.com/offer/1103087395106.html",
    });
  }

  for (const [w, qty] of glassCounts.entries()) {
    luchuangLines.push({
      skuName: `玻璃小吊柜 ${w}cm（${woodLabel}）`,
      factoryRef: "铝创家居 · LC-261203 / 通用【玻璃吊柜组件】",
      quantity: qty,
      unitNote: "组",
      priceDisplay: "通用玻璃吊柜列表 ¥66 红包价（整组待核价）",
      offerUrl: "https://detail.1688.com/offer/1103087395106.html",
    });
  }

  // 自动防呆辅料计算：每个层板/斜挂板/柜体左右各需 1 片 3mm 支撑托片
  const totalBracketPairs =
    Array.from(uShelfCounts.values()).reduce((a, b) => a + b, 0) +
    Array.from(slantedCounts.values()).reduce((a, b) => a + b, 0) +
    Array.from(drawerCounts.values()).reduce((a, b) => a + b, 0) +
    Array.from(glassCounts.values()).reduce((a, b) => a + b, 0);

  let autoAccessoriesCount = totalRail60 + totalRail90;
  if (totalBracketPairs > 0) {
    const bracketPieces = totalBracketPairs * 2;
    autoAccessoriesCount += bracketPieces;
    luchuangLines.push({
      skuName: "梯柱通用 3MM厚层板支撑托片（碳钢承重托板）",
      factoryRef: "铝创家居 · LC 配件（自动防呆补齐）",
      quantity: bracketPieces,
      unitNote: "片",
      priceDisplay: "含于 U-Shelf 整套发货（单备约 ¥12.9~¥19.9）",
      offerUrl: "https://detail.1688.com/offer/1068369123719.html",
      isAutoAccessory: true,
    });
  }

  // 3. 洞洞板配件五金备注
  if (pegboardCount > 0) {
    const screwSets = Math.max(1, Math.ceil((pegboardCount + pillarCount) / 2));
    autoAccessoriesCount += screwSets;
    jijianhuiLines.push({
      skuName: "特殊专用螺丝 10个/套 + 管钩/卡扣包",
      factoryRef: "极简汇家居 · JJ2432（自动防呆补齐）",
      quantity: screwSets,
      unitNote: "套",
      priceDisplay: "管钩实采 ¥5.66（专用螺丝套待登录核价）",
      offerUrl: "https://detail.1688.com/offer/773174477613.html",
      anomalyFlag: "出货前按实测尺寸复核外箱体积重",
      isAutoAccessory: true,
    });
  }

  const totalCostCny = purchaseLines.reduce((sum, l) => sum + l.lineCostCny, 0);

  // 4. 桌面主体与配套 -> 铝创/Rendly 基础桌搭线（仅含桌配置输出）
  if (params.hasDesk !== false) {
    customLines.push({
      skuName: `${params.deskLength}cm 实木/海洋板长桌面（${woodLabel}）`,
      factoryRef: "铝创书桌板系 / Rendly 定制长桌板",
      quantity: 1,
      unitNote: "张",
      priceDisplay:
        params.deskLength <= 180
          ? "铝创书桌板组件列表 ¥66 红包价（定制整板待核价）"
          : "超长定制规格（需向工厂确认发货包装与报价）",
      offerUrl: "https://shop01i188810v095.1688.com/",
    });
    customLines.push({
      skuName: `双人承重金属桌架（${params.metalFinish === "matte_black" ? "哑光黑" : "拉丝银"}）`,
      factoryRef: "铝创铝型材工作台架系",
      quantity: 1,
      unitNote: "套",
      priceDisplay: "待补采详细报价",
      offerUrl: "https://shop01i188810v095.1688.com/",
    });
  }
  if (params.hasRiser) {
    luchuangLines.push({
      skuName: "120cm 桌面增高架（通用【平板】改造）",
      factoryRef: "铝创家居 · LC 配件",
      quantity: 1,
      unitNote: "件",
      priceDisplay: "通用【平板】列表 ¥45.76 红包价",
      offerUrl: "https://shop01i188810v095.1688.com/",
    });
  }
  if (params.hasLamp) {
    customLines.push({
      skuName: "建筑感暖光桌灯 2700K（外采配套）",
      factoryRef: "Rendly 桌面氛围配套件",
      quantity: 1,
      unitNote: "盏",
      priceDisplay: "非两家主供店品类，需照明供应链外采",
      offerUrl: null,
    });
  }

  // 5. 生成千单千面双语安装步骤
  const installSteps: SupplyChainTraceReport["installSteps"] =
    params.hasDesk !== false
      ? [
          {
            step: 1,
            title: "Assemble Desk Frame & Timber Top · 组装承重桌架与桌面",
            detail: `先将 ${params.deskLength}cm 桌面平铺地面保护垫上，用内六角扳手锁紧金属桌架并调平底脚防晃垫。`,
            hardwareNote: `桌架主机 ×1 · ${params.metalFinish === "matte_black" ? "哑黑" : "拉丝银"}`,
          },
        ]
      : [];

  if (pillarCount > 0) {
    installSteps.push({
      step: 2,
      title:
        params.mountMode === "floor_tension"
          ? "Lock Floor-to-Ceiling Tension Pillars · 顶天立地免打孔立柱撑紧"
          : "Mount Aluminum Wall Tracks · 定位并固定铝创壁挂梯柱",
      detail:
        params.mountMode === "floor_tension"
          ? `按跨度 ${params.wallBays.map((b) => `${b.widthCm}cm`).join(" + ")} 排布 ${pillarCount} 根立柱，顺时针旋紧顶部硅胶顶撑直至水平仪气泡居中。`
          : `按中心距 ${params.wallBays.map((b) => `${b.widthCm}cm`).join(" / ")} 在墙面标记 ${pillarCount} 根 ${params.pillarHeightCm}cm 梯柱孔位，打入膨胀管锁紧。`,
      hardwareNote: `铝创梯柱 ×${pillarCount} · 极简汇专用螺丝套`,
    });
  }

  if (totalBracketPairs > 0) {
    installSteps.push({
      step: installSteps.length + 1,
      title: "Snap 3mm Steel Brackets & Lock Shelves · 卡入托片并安装层板/柜体",
      detail: `将 ${totalBracketPairs * 2} 片 3mm 碳钢支撑托片卡入梯柱对应高度槽口，再将桦木层板/抽屉柜/玻璃吊柜自上而下扣紧定位销。`,
      hardwareNote: `3mm 支撑托片 ×${totalBracketPairs * 2} · 勿漏装防脱螺钉`,
    });
  }

  if (pegboardCount > 0) {
    installSteps.push({
      step: installSteps.length + 1,
      title: "Mount Magnetic Pegboard & Accessories · 挂装可磁吸洞洞板与配件",
      detail: `在预留跨位挂装 ${pegboardCount} 块拉丝不锈铁洞洞板，随后按个人习惯卡入管钩、耳机架与磁吸收纳盒。`,
      hardwareNote: `极简汇洞洞板 ×${pegboardCount} · 管钩/磁吸盒`,
    });
  }

  installSteps.push({
    step: installSteps.length + 1,
    title: "Place Desktop Gear & Cable Routing · 桌面设备落位与理线",
    detail: `完成 ${params.placedDesktopCount} 件桌面设备与氛围件摆放，利用桌架隐藏理线槽收束电源线，即可开始使用。`,
    hardwareNote: "完工自检：轻摇层板确认零松动",
  });

  return {
    luchuangLines,
    jijianhuiLines,
    customLines,
    purchaseLines,
    railSplitPlan,
    totalCostCny,
    autoAccessoriesCount,
    anomalyWarnings,
    installSteps,
  };
}
