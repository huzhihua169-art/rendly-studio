import type { BuyPhase, MetalFinishId, WoodFinishId } from "@/types/catalog";

export type WallModuleType =
  | "shelf"
  | "drawer_cabinet"
  | "glass_cabinet"
  | "pegboard";

export interface WallModule {
  id: string;
  bayIndex: number; // 0, 1, 2...
  type: WallModuleType;
  yCm: number; // Height from floor in cm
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
  anomalyFlag?: string;
  isAutoAccessory?: boolean;
}

export interface SupplyChainTraceReport {
  luchuangLines: FactoryOrderLine[];
  jijianhuiLines: FactoryOrderLine[];
  customLines: FactoryOrderLine[];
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
    id: "ai-vitsoe-birch",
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

  // 1. 梯柱与立柱体系 -> 铝创家居
  if (pillarCount > 0) {
    const heightLabel =
      params.mountMode === "floor_tension"
        ? `顶天立地压紧立柱 (${params.pillarHeightCm}cm+顶撑)`
        : `加厚梯柱 ${params.pillarHeightCm}cm（${params.metalFinish === "brushed_silver" ? "铝色" : "哑黑定制"}）`;
    luchuangLines.push({
      skuName: heightLabel,
      factoryRef: "铝创家居 · LC-261203 / 顶天立地组件",
      quantity: pillarCount,
      unitNote: "根",
      priceDisplay:
        params.mountMode === "floor_tension"
          ? "列表 ¥66 红包价（整组立柱待核价）"
          : "详情页 ¥17.51 起（分长度SKU待登录核价）",
      offerUrl: "https://detail.1688.com/offer/1103087395106.html",
      anomalyFlag: "原厂件重尺全SKU占位 600g，实际铝柱需按长度称重",
    });
    anomalyWarnings.push(
      `铝创梯柱（1103087395106）原厂填报所有规格均为 600g 占位值，跨境头程计费前需按 ${params.pillarHeightCm}cm 实重纠偏。`
    );
  }

  // 2. 统计墙面各模块按宽度的真实 SKU
  const shelfCounts = new Map<60 | 80, number>();
  const drawerCounts = new Map<60 | 80, number>();
  const glassCounts = new Map<60 | 80, number>();
  let pegboardCount = 0;

  for (const mod of params.wallModules) {
    const bay = params.wallBays[mod.bayIndex];
    if (!bay) continue;
    if (mod.type === "shelf") {
      shelfCounts.set(bay.widthCm, (shelfCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "drawer_cabinet") {
      drawerCounts.set(bay.widthCm, (drawerCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "glass_cabinet") {
      glassCounts.set(bay.widthCm, (glassCounts.get(bay.widthCm) ?? 0) + 1);
    } else if (mod.type === "pegboard") {
      pegboardCount += 1;
    }
  }

  const woodLabel =
    params.woodFinish === "birch"
      ? "桦木色(海洋板)"
      : params.woodFinish === "walnut"
        ? "北美胡桃木贴面"
        : "北欧浅橡木";

  for (const [w, qty] of shelfCounts.entries()) {
    luchuangLines.push({
      skuName: `层板 ${w}*30cm（${woodLabel}）`,
      factoryRef: "铝创家居 · LC-261203 / 通用【层板组件】",
      quantity: qty,
      unitNote: "块",
      priceDisplay: "通用层板组件列表 ¥37.84 红包价（待核定尺寸价）",
      offerUrl: "https://detail.1688.com/offer/1103087395106.html",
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

  // 自动防呆辅料计算：每个层板/柜体左右各需 1 片 3mm 支撑托片
  const totalBracketPairs =
    Array.from(shelfCounts.values()).reduce((a, b) => a + b, 0) +
    Array.from(drawerCounts.values()).reduce((a, b) => a + b, 0) +
    Array.from(glassCounts.values()).reduce((a, b) => a + b, 0);

  let autoAccessoriesCount = 0;
  if (totalBracketPairs > 0) {
    const bracketPieces = totalBracketPairs * 2;
    autoAccessoriesCount += bracketPieces;
    luchuangLines.push({
      skuName: "梯柱通用 3MM厚层板支撑托片（碳钢承重托板）",
      factoryRef: "铝创家居 · LC 配件（自动防呆补齐）",
      quantity: bracketPieces,
      unitNote: "片",
      priceDisplay: "列表 ¥12.9 红包价 / ¥19.9",
      offerUrl: "https://shop01i188810v095.1688.com/",
      isAutoAccessory: true,
    });
  }

  // 3. 洞洞板与金属挂件五金 -> 极简汇家居
  if (pegboardCount > 0) {
    jijianhuiLines.push({
      skuName: "拉丝不锈铁洞洞板（防指纹可磁吸）",
      factoryRef: "极简汇家居 · 未分类爆款（已售200~300+件）",
      quantity: pegboardCount,
      unitNote: "块",
      priceDisplay: "列表 ¥11~¥16 红包价（原价 ¥18~¥23）",
      offerUrl: "https://jijianhui.1688.com/",
    });
    const screwSets = Math.max(1, Math.ceil((pegboardCount + pillarCount) / 2));
    autoAccessoriesCount += screwSets;
    jijianhuiLines.push({
      skuName: "特殊专用螺丝 10个/套 + 管钩/卡扣包",
      factoryRef: "极简汇家居 · JJ2432（自动防呆补齐）",
      quantity: screwSets,
      unitNote: "套",
      priceDisplay: "管钩实采 ¥5.66（专用螺丝套待登录核价）",
      offerUrl: "https://detail.1688.com/offer/773174477613.html",
      anomalyFlag: "773174477613 包装表多项填充 20×30×50cm / 1000g 占位符",
      isAutoAccessory: true,
    });
    anomalyWarnings.push(
      "极简汇 773174477613 包装件重尺表多项零件均填报 20×30×50cm / 1000g，合箱物流预算须按实际铁板体积重核算。"
    );
  }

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
    autoAccessoriesCount,
    anomalyWarnings,
    installSteps,
  };
}
