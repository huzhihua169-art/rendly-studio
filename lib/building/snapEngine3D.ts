import * as THREE from "three";
import { catalogItemsBySku } from "@/lib/catalog";
import {
  clampModuleYCm,
  computeBayBoundsCm,
  detectRoomCollisions,
  OBSTACLE_TEMPLATES,
  snap5Cm,
  type RoomObstacle,
} from "@/lib/sandbox";
import type {
  DeskSpanCm,
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
  WallModuleType,
} from "@/lib/supply-chain";
import type { PlacedItem } from "@/store/useDeskStore";
import type { RoomObstacleType } from "@/types/catalog";

export const DESK_HEIGHT_M = 0.75;
export const DESK_RISER_TOP_M = 0.85;
export const BACK_WALL_Z_M = -0.45;
export const DESK_Z_M = -0.02;
export const WALL_MODULE_PLANE_Z_M = -0.3;
export const WALL_OBSTACLE_PLANE_Z_M = -0.43;

export type InteractionMode = "idle" | "placing_new" | "dragging_existing";
export type DragTargetKind =
  | "wall_module"
  | "obstacle"
  | "placed_item"
  | "pegboard_accessory"
  | "desk";

export interface DragSession3D {
  mode: InteractionMode;
  targetKind: DragTargetKind;
  sourceSkuId: string;
  wallModuleType?: WallModuleType;
  obstacleType?: RoomObstacleType;
  draggingTargetId?: string;
  worldPos: [number, number, number];
  snappedBayIndex: number | null;
  snappedXCm: number;
  snappedYCm: number | null;
  snappedZCm: number;
  snappedWidthCm: number;
  snappedDepthCm: number;
  snappedHeightCm: number;
  mountZone?: PlacedItem["mountZone"];
  hostWallModuleId?: string;
  willAutoExtendBay: "left" | "right" | null;
  willWidenBayIndex: number | null;
  newPillarXsCm: number[];
  isValid: boolean;
  invalidReason?: string;
  alignmentGuideYCm?: number | null;
  targetLabel?: string;
}

export interface SnapEngineInputState {
  wallWidthCm: number;
  ceilingHeightCm: number;
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskDepthCm: number;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  obstacles: RoomObstacle[];
  placedItems: PlacedItem[];
}

export interface DragEvaluationContext {
  ray: THREE.Ray;
  mode: InteractionMode;
  sourceSkuId: string;
  draggingTargetId?: string;
  state: SnapEngineInputState;
}

function getWallModuleTypeFromSku(skuId: string): WallModuleType | null {
  const cat = catalogItemsBySku[skuId];
  if (!cat) return null;
  if (cat.category === "overhead_shelf") return "shelf";
  if (cat.category === "pegboard") return "pegboard";
  if (cat.category === "cabinet_drawer") return "drawer_cabinet";
  if (cat.category === "cabinet_glass") return "glass_cabinet";
  return null;
}

function isPegboardAccessorySku(skuId: string): boolean {
  return (
    skuId === "RND-HOK-01" ||
    skuId === "RND-HK-SMALL" ||
    skuId === "RND-BOX-ORG"
  );
}

function getWallModuleDimensionsCm(
  type: WallModuleType,
  widthCm: number
): { w: number; d: number; h: number } {
  if (type === "shelf") return { w: widthCm, d: 29, h: 3 };
  if (type === "drawer_cabinet") return { w: widthCm, d: 31, h: 24 };
  if (type === "glass_cabinet") return { w: widthCm, d: 29, h: 32 };
  return { w: widthCm, d: 3, h: 40 };
}

function findHorizontalAlignmentYCm(
  rawYCm: number,
  targetBayIndex: number | null,
  wallModules: WallModule[],
  draggingTargetId?: string
): { yCm: number; alignmentGuideYCm: number | null } {
  let bestDiff = Infinity;
  let alignedY: number | null = null;
  for (const other of wallModules) {
    if (other.id === draggingTargetId) continue;
    if (targetBayIndex !== null && other.bayIndex === targetBayIndex) continue;
    const diff = Math.abs(other.yCm - rawYCm);
    if (diff <= 4 && diff < bestDiff) {
      bestDiff = diff;
      alignedY = other.yCm;
    }
  }
  if (alignedY !== null) {
    return { yCm: alignedY, alignmentGuideYCm: alignedY };
  }
  return { yCm: snap5Cm(rawYCm), alignmentGuideYCm: null };
}

export function checkSurfacePropOverlapCm(params: {
  candidateXCm: number;
  candidateZCm: number;
  candidateWidthCm: number;
  candidateDepthCm: number;
  candidateSkuId: string;
  mountZone: PlacedItem["mountZone"];
  hostWallModuleId?: string;
  placedItems: PlacedItem[];
  draggingTargetId?: string;
}): { overlaps: boolean; blockerName?: string } {
  const {
    candidateXCm,
    candidateZCm,
    candidateWidthCm,
    candidateDepthCm,
    candidateSkuId,
    mountZone,
    hostWallModuleId,
    placedItems,
    draggingTargetId,
  } = params;

  const marginCm = 1.5;
  const cLeft = candidateXCm - candidateWidthCm / 2 + marginCm;
  const cRight = candidateXCm + candidateWidthCm / 2 - marginCm;
  const cBack = candidateZCm - candidateDepthCm / 2 + marginCm;
  const cFront = candidateZCm + candidateDepthCm / 2 - marginCm;

  for (const other of placedItems) {
    if (other.instanceId === draggingTargetId) continue;
    const otherZone = other.mountZone ?? "desktop";
    if (otherZone !== mountZone) continue;
    if (mountZone === "shelf" && other.wallModuleId !== hostWallModuleId) {
      continue;
    }

    // Monitor riser supports monitor, mini plant, tray, lamp cleanly on top
    if (
      (other.skuId === "RND-RSR-120" && candidateSkuId !== "RND-RSR-120") ||
      (candidateSkuId === "RND-RSR-120" && other.skuId !== "RND-RSR-120")
    ) {
      continue;
    }

    const otherCat = catalogItemsBySku[other.skuId];
    const ow = otherCat?.dimensionsCm.w ?? 20;
    const od = otherCat?.dimensionsCm.d ?? 18;
    const oLeft = other.xCm - ow / 2 + marginCm;
    const oRight = other.xCm + ow / 2 - marginCm;
    const oBack = other.zCm - od / 2 + marginCm;
    const oFront = other.zCm + od / 2 - marginCm;

    const xOverlap = cLeft < oRight && cRight > oLeft;
    const zOverlap = cBack < oFront && cFront > oBack;
    if (xOverlap && zOverlap) {
      return {
        overlaps: true,
        blockerName: otherCat?.shortName ?? "existing item",
      };
    }
  }

  return { overlaps: false };
}

function evaluateWallModuleDrag(
  ctx: DragEvaluationContext,
  modType: WallModuleType
): DragSession3D {
  const { ray, mode, sourceSkuId, draggingTargetId, state } = ctx;
  const wallPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    -WALL_MODULE_PLANE_Z_M
  );
  const hit = new THREE.Vector3();
  const intersected = ray.intersectPlane(wallPlane, hit);

  const existingMod = draggingTargetId
    ? state.wallModules.find((m) => m.id === draggingTargetId)
    : undefined;

  const currentBounds = computeBayBoundsCm(state.wallBays);
  const pointerXCm = intersected
    ? hit.x * 100
    : existingMod
      ? currentBounds.bays[existingMod.bayIndex]?.centerCm ?? 0
      : 0;
  const pointerYCm = intersected
    ? hit.y * 100
    : existingMod?.yCm ?? 150;

  const clampedPointerYCm = clampModuleYCm(pointerYCm, {
    hasDesk: state.hasDesk,
    ceilingHeightCm: state.ceilingHeightCm,
  });

  const needs80Only =
    modType === "pegboard" ||
    modType === "drawer_cabinet" ||
    modType === "glass_cabinet";
  const preferredExtWidth: 60 | 80 =
    needs80Only
      ? 80
      : sourceSkuId === "RND-SHF-60"
        ? 60
        : state.wallWidthCm - currentBounds.totalWidthCm >= 80
          ? 80
          : 60;

  // Determine target bay or outer auto-extend zone
  let snappedBayIndex: number | null = null;
  let willAutoExtendBay: "left" | "right" | null = null;
  let willWidenBayIndex: number | null = null;
  let targetCenterXCm = 0;
  let targetWidthCm: 60 | 80 = preferredExtWidth;
  let candidateBays: WallBaySpec[] = state.wallBays.map((b) => ({ ...b }));
  let previewPillarXsCm: number[] = [];

  if (state.wallBays.length === 0) {
    // Empty wall: auto-create Section 1 with two pillars
    willAutoExtendBay = "right";
    snappedBayIndex = 0;
    targetWidthCm =
      state.wallWidthCm - 0 >= preferredExtWidth
        ? preferredExtWidth
        : state.wallWidthCm >= 60 && !needs80Only
          ? 60
          : 80;
    targetCenterXCm = snap5Cm(
      Math.max(
        -state.wallWidthCm / 2 + targetWidthCm / 2,
        Math.min(state.wallWidthCm / 2 - targetWidthCm / 2, pointerXCm)
      )
    );
    // Actual stored section is centered on the wall
    targetCenterXCm = 0;
    candidateBays = [{ widthCm: targetWidthCm }];
    previewPillarXsCm = [-targetWidthCm / 2, targetWidthCm / 2];
  } else if (pointerXCm < currentBounds.startXCm - 10) {
    // Left outer extension zone
    const canAvoidSelfOnly =
      existingMod &&
      state.wallBays.length === 1 &&
      state.wallModules.filter((m) => m.bayIndex === existingMod.bayIndex)
        .length <= 1;

    if (canAvoidSelfOnly) {
      snappedBayIndex = 0;
      targetWidthCm = state.wallBays[0].widthCm;
      targetCenterXCm = currentBounds.bays[0].centerCm;
    } else {
      willAutoExtendBay = "left";
      targetWidthCm =
        needs80Only
          ? 80
          : existingMod && currentBounds.bays[existingMod.bayIndex]
            ? currentBounds.bays[existingMod.bayIndex].widthCm
            : preferredExtWidth;
      snappedBayIndex = 0;
      targetCenterXCm = currentBounds.startXCm - targetWidthCm / 2;
      candidateBays = [{ widthCm: targetWidthCm }, ...candidateBays];
      previewPillarXsCm = [currentBounds.startXCm - targetWidthCm];
    }
  } else if (pointerXCm > currentBounds.endXCm + 10) {
    // Right outer extension zone
    const canAvoidSelfOnly =
      existingMod &&
      state.wallBays.length === 1 &&
      state.wallModules.filter((m) => m.bayIndex === existingMod.bayIndex)
        .length <= 1;

    if (canAvoidSelfOnly) {
      snappedBayIndex = 0;
      targetWidthCm = state.wallBays[0].widthCm;
      targetCenterXCm = currentBounds.bays[0].centerCm;
    } else {
      willAutoExtendBay = "right";
      targetWidthCm =
        needs80Only
          ? 80
          : existingMod && currentBounds.bays[existingMod.bayIndex]
            ? currentBounds.bays[existingMod.bayIndex].widthCm
            : preferredExtWidth;
      snappedBayIndex = candidateBays.length;
      targetCenterXCm = currentBounds.endXCm + targetWidthCm / 2;
      candidateBays = [...candidateBays, { widthCm: targetWidthCm }];
      previewPillarXsCm = [currentBounds.endXCm + targetWidthCm];
    }
  } else {
    // Inside existing sections: pick nearest section center
    let bestIdx = 0;
    let bestDist = Infinity;
    for (const b of currentBounds.bays) {
      const dist = Math.abs(b.centerCm - pointerXCm);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = b.index;
      }
    }
    snappedBayIndex = bestIdx;
    const targetBay = currentBounds.bays[bestIdx];
    targetCenterXCm = targetBay.centerCm;
    targetWidthCm = targetBay.widthCm;

    if (needs80Only && targetBay.widthCm < 80) {
      targetWidthCm = 80;
      willWidenBayIndex = bestIdx;
      candidateBays = candidateBays.map((b, idx) =>
        idx === bestIdx ? { widthCm: 80 } : b
      );
      previewPillarXsCm = [targetCenterXCm - 40, targetCenterXCm + 40];
    }
  }

  // Horizontal alignment inference against other sections
  const { yCm: alignedYCm, alignmentGuideYCm } = findHorizontalAlignmentYCm(
    clampedPointerYCm,
    willAutoExtendBay ? null : snappedBayIndex,
    state.wallModules,
    draggingTargetId
  );

  const dims = getWallModuleDimensionsCm(modType, targetWidthCm);
  let isValid = true;
  let invalidReason: string | undefined;

  // Validate section count & wall width bounds
  const nextTotalWidthCm = candidateBays.reduce((a, b) => a + b.widthCm, 0);
  if (candidateBays.length > 6) {
    isValid = false;
    invalidReason = "Maximum 6 wall sections supported";
  } else if (nextTotalWidthCm > state.wallWidthCm) {
    isValid = false;
    invalidReason =
      willWidenBayIndex !== null
        ? "Needs an 80cm section"
        : `Exceeds ${state.wallWidthCm}cm wall width`;
  }

  // Validate pegboard widening compatibility or obstacle collision
  const shiftedExistingModules = state.wallModules
    .filter((m) => m.id !== draggingTargetId)
    .map((m) => ({
      ...m,
      bayIndex: willAutoExtendBay === "left" ? m.bayIndex + 1 : m.bayIndex,
    }));

  const candidateModId = draggingTargetId ?? "__preview_mod__";
  const candidateModule: WallModule = {
    id: candidateModId,
    bayIndex: snappedBayIndex ?? 0,
    type: modType,
    yCm: alignedYCm,
    finishId: existingMod?.finishId,
    buyPhase: existingMod?.buyPhase ?? "phase_1",
  };

  if (isValid) {
    // Sibling vertical overlap check inside target section
    const targetBayIdx = candidateModule.bayIndex;
    const minGap = modType === "shelf" ? 20 : 28;
    const siblingOverlap = shiftedExistingModules.find(
      (other) =>
        other.bayIndex === targetBayIdx &&
        Math.abs(other.yCm - alignedYCm) <
          (other.type === "shelf" && modType === "shelf" ? 20 : minGap)
    );
    if (siblingOverlap) {
      isValid = false;
      invalidReason = `Overlaps module in Section ${targetBayIdx + 1}`;
    }
  }

  if (isValid && state.hasDesk) {
    // 27" monitor vertical clearance check
    const candBounds = computeBayBoundsCm(candidateBays);
    const candCenter = candBounds.bays[candidateModule.bayIndex]?.centerCm ?? 0;
    const monitorOverlap = state.placedItems.some(
      (p) =>
        p.skuId === "RND-OWN-MONITOR" &&
        Math.abs(p.xCm - candCenter) < targetWidthCm / 2 + 20
    );
    const minClearanceY =
      modType === "drawer_cabinet" || modType === "glass_cabinet" ? 138 : 126;
    if (monitorOverlap && alignedYCm < minClearanceY) {
      isValid = false;
      invalidReason = `Needs ${minClearanceY}cm+ height above 27" display`;
    }
  }

  if (isValid) {
    // Room opening / obstacle collision check
    const colReport = detectRoomCollisions({
      obstacles: state.obstacles,
      wallBays: candidateBays,
      wallModules: [...shiftedExistingModules, candidateModule],
      pillarHeightCm: state.pillarHeightCm,
      mountMode: state.mountMode,
      ceilingHeightCm: state.ceilingHeightCm,
      hasDesk: state.hasDesk,
      deskLength: state.deskLength,
    });
    if (colReport.collidingModuleIds.includes(candidateModId)) {
      isValid = false;
      invalidReason = colReport.messages[0] ?? "Overlaps room opening";
    } else if (
      (willAutoExtendBay || willWidenBayIndex !== null) &&
      colReport.collidingObstacleIds.length > 0 &&
      colReport.messages.some((m) => m.includes("upright"))
    ) {
      isValid = false;
      invalidReason =
        willWidenBayIndex !== null
          ? "Needs an 80cm section"
          : "New pillar overlaps door or window";
    }
  }

  const labelAction = willAutoExtendBay
    ? state.wallBays.length === 0
      ? `Start ${targetWidthCm}cm section · ${alignedYCm}cm`
      : `Extend +${targetWidthCm}cm section · ${alignedYCm}cm`
    : willWidenBayIndex !== null
      ? `Widen Section ${willWidenBayIndex + 1} to 80cm · ${alignedYCm}cm`
      : `Section ${(snappedBayIndex ?? 0) + 1} · ${alignedYCm}cm`;

  return {
    mode,
    targetKind: "wall_module",
    sourceSkuId,
    wallModuleType: modType,
    draggingTargetId,
    worldPos: [
      targetCenterXCm / 100,
      alignedYCm / 100,
      modType === "pegboard" ? BACK_WALL_Z_M + 0.03 : WALL_MODULE_PLANE_Z_M,
    ],
    snappedBayIndex,
    snappedXCm: Math.round(targetCenterXCm),
    snappedYCm: alignedYCm,
    snappedZCm: modType === "pegboard" ? -42 : -30,
    snappedWidthCm: dims.w,
    snappedDepthCm: dims.d,
    snappedHeightCm: dims.h,
    willAutoExtendBay,
    willWidenBayIndex,
    newPillarXsCm: previewPillarXsCm,
    isValid,
    invalidReason,
    alignmentGuideYCm,
    targetLabel: isValid ? labelAction : invalidReason,
  };
}

function evaluatePegboardAccessoryDrag(
  ctx: DragEvaluationContext
): DragSession3D {
  const { ray, mode, sourceSkuId, draggingTargetId, state } = ctx;
  const cat = catalogItemsBySku[sourceSkuId];
  const dims = cat?.dimensionsCm ?? { w: 12, d: 8, h: 10 };

  const wallPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    -(BACK_WALL_Z_M + 0.04)
  );
  const hit = new THREE.Vector3();
  const intersected = ray.intersectPlane(wallPlane, hit);
  const pointerXCm = intersected ? hit.x * 100 : 0;
  const pointerYCm = intersected ? hit.y * 100 : 145;

  const { bays } = computeBayBoundsCm(state.wallBays);
  const pegMods = state.wallModules.filter((m) => m.type === "pegboard");

  if (pegMods.length === 0) {
    return {
      mode,
      targetKind: "pegboard_accessory",
      sourceSkuId,
      draggingTargetId,
      worldPos: [pointerXCm / 100, Math.max(0.4, pointerYCm / 100), BACK_WALL_Z_M + 0.055],
      snappedBayIndex: null,
      snappedXCm: snap5Cm(pointerXCm),
      snappedYCm: snap5Cm(pointerYCm),
      snappedZCm: -34,
      snappedWidthCm: dims.w,
      snappedDepthCm: dims.d,
      snappedHeightCm: dims.h,
      mountZone: "pegboard",
      willAutoExtendBay: null,
      willWidenBayIndex: null,
      newPillarXsCm: [],
      isValid: false,
      invalidReason: "Add a Steel Pegboard first",
      targetLabel: "Needs a Steel Pegboard",
    };
  }

  let bestPeg = pegMods[0];
  let bestDist = Infinity;
  for (const pm of pegMods) {
    const b = bays[pm.bayIndex];
    if (!b) continue;
    const dist = Math.hypot(pointerXCm - b.centerCm, pointerYCm - pm.yCm);
    if (dist < bestDist) {
      bestDist = dist;
      bestPeg = pm;
    }
  }
  const pegBay = bays[bestPeg.bayIndex];
  const minX = (pegBay?.leftCm ?? -36) + 8;
  const maxX = (pegBay?.rightCm ?? 36) - 8;
  const snappedXCm = snap5Cm(Math.max(minX, Math.min(maxX, pointerXCm)));
  const snappedYCm = snap5Cm(
    Math.max(bestPeg.yCm - 15, Math.min(bestPeg.yCm + 15, pointerYCm))
  );

  return {
    mode,
    targetKind: "pegboard_accessory",
    sourceSkuId,
    draggingTargetId,
    worldPos: [snappedXCm / 100, snappedYCm / 100, BACK_WALL_Z_M + 0.055],
    snappedBayIndex: bestPeg.bayIndex,
    snappedXCm,
    snappedYCm,
    snappedZCm: -34,
    snappedWidthCm: dims.w,
    snappedDepthCm: dims.d,
    snappedHeightCm: dims.h,
    mountZone: "pegboard",
    hostWallModuleId: bestPeg.id,
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid: true,
    targetLabel: `Snap to Pegboard (Section ${bestPeg.bayIndex + 1})`,
  };
}

function evaluateObstacleDrag(
  ctx: DragEvaluationContext,
  obstacleType: RoomObstacleType
): DragSession3D {
  const { ray, mode, sourceSkuId, draggingTargetId, state } = ctx;
  const existing = draggingTargetId
    ? state.obstacles.find((o) => o.id === draggingTargetId)
    : undefined;
  const tpl =
    OBSTACLE_TEMPLATES.find((t) => t.type === obstacleType) ??
    OBSTACLE_TEMPLATES[0];
  const obsW = existing?.widthCm ?? tpl.defaultWidthCm;
  const obsH = existing?.heightCm ?? tpl.defaultHeightCm;

  const wallPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    -WALL_OBSTACLE_PLANE_Z_M
  );
  const hit = new THREE.Vector3();
  const intersected = ray.intersectPlane(wallPlane, hit);

  const rawXCm = intersected ? hit.x * 100 : existing?.xCm ?? 0;
  const rawBottomYCm = intersected
    ? hit.y * 100 - obsH / 2
    : existing?.yCm ?? tpl.defaultYCm;

  const maxX = Math.max(0, state.wallWidthCm / 2 - obsW / 2);
  const snappedXCm = Math.max(-maxX, Math.min(maxX, snap5Cm(rawXCm)));
  const snappedYCm =
    obstacleType === "door"
      ? 0
      : Math.max(
          0,
          Math.min(state.ceilingHeightCm - obsH, snap5Cm(rawBottomYCm))
        );

  return {
    mode,
    targetKind: "obstacle",
    sourceSkuId,
    obstacleType,
    draggingTargetId,
    worldPos: [
      snappedXCm / 100,
      (snappedYCm + obsH / 2) / 100,
      BACK_WALL_Z_M + 0.03,
    ],
    snappedBayIndex: null,
    snappedXCm,
    snappedYCm,
    snappedZCm: -44,
    snappedWidthCm: obsW,
    snappedDepthCm: 10,
    snappedHeightCm: obsH,
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid: true,
    targetLabel: `${tpl.shortLabel} · X ${snappedXCm >= 0 ? `+${snappedXCm}` : snappedXCm}cm`,
  };
}

function evaluateSurfacePropDrag(ctx: DragEvaluationContext): DragSession3D {
  const { ray, mode, sourceSkuId, draggingTargetId, state } = ctx;
  const cat = catalogItemsBySku[sourceSkuId];
  const dims = cat?.dimensionsCm ?? { w: 22, d: 18, h: 16 };
  const canSitOnShelf =
    sourceSkuId !== "RND-RSR-120" &&
    (cat?.compatibleWith.includes("overhead_shelf") ||
      cat?.category === "mini_plant" ||
      cat?.category === "life_prop" ||
      cat?.category === "ambient_gear");

  // 1. Check wall shelf / drawer top surface if cursor points near wall modules
  const shelfHosts = state.wallModules.filter(
    (m) => m.type === "shelf" || m.type === "drawer_cabinet"
  );
  const wallPlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    -WALL_MODULE_PLANE_Z_M
  );
  const wallHit = new THREE.Vector3();
  const hasWallHit = ray.intersectPlane(wallPlane, wallHit);

  const { bays } = computeBayBoundsCm(state.wallBays);
  let matchedShelf: WallModule | null = null;
  if (canSitOnShelf && hasWallHit && shelfHosts.length > 0) {
    const wxCm = wallHit.x * 100;
    const wyCm = wallHit.y * 100;
    let bestDist = Infinity;
    for (const host of shelfHosts) {
      const bay = bays[host.bayIndex];
      if (!bay) continue;
      const surfaceYCm = host.type === "drawer_cabinet" ? host.yCm + 12 : host.yCm + 1.2;
      if (
        wxCm >= bay.leftCm - 6 &&
        wxCm <= bay.rightCm + 6 &&
        Math.abs(wyCm - surfaceYCm) <= 18
      ) {
        const d = Math.abs(wyCm - surfaceYCm);
        if (d < bestDist) {
          bestDist = d;
          matchedShelf = host;
        }
      }
    }
  }

  if (matchedShelf && bays[matchedShelf.bayIndex]) {
    const hostBay = bays[matchedShelf.bayIndex];
    const halfItem = Math.min(dims.w / 2, hostBay.widthCm / 2 - 4);
    const minX = hostBay.leftCm + Math.max(8, halfItem);
    const maxX = hostBay.rightCm - Math.max(8, halfItem);
    const snappedXCm = snap5Cm(
      Math.max(minX, Math.min(maxX, wallHit.x * 100))
    );
    const surfaceYCm =
      matchedShelf.type === "drawer_cabinet"
        ? matchedShelf.yCm + 12
        : matchedShelf.yCm + 1.2;

    const overlap = checkSurfacePropOverlapCm({
      candidateXCm: snappedXCm,
      candidateZCm: -30,
      candidateWidthCm: dims.w,
      candidateDepthCm: dims.d,
      candidateSkuId: sourceSkuId,
      mountZone: "shelf",
      hostWallModuleId: matchedShelf.id,
      placedItems: state.placedItems,
      draggingTargetId,
    });

    const isValid = !overlap.overlaps && dims.w <= hostBay.widthCm - 2;
    const invalidReason =
      dims.w > hostBay.widthCm - 2
        ? `Too wide for ${hostBay.widthCm}cm shelf`
        : overlap.overlaps
          ? `Overlaps ${overlap.blockerName} on shelf`
          : undefined;

    return {
      mode,
      targetKind: "placed_item",
      sourceSkuId,
      draggingTargetId,
      worldPos: [
        snappedXCm / 100,
        surfaceYCm / 100 + dims.h / 200,
        BACK_WALL_Z_M + 0.175,
      ],
      snappedBayIndex: matchedShelf.bayIndex,
      snappedXCm,
      snappedYCm: surfaceYCm,
      snappedZCm: -30,
      snappedWidthCm: dims.w,
      snappedDepthCm: dims.d,
      snappedHeightCm: dims.h,
      mountZone: "shelf",
      hostWallModuleId: matchedShelf.id,
      willAutoExtendBay: null,
      willWidenBayIndex: null,
      newPillarXsCm: [],
      isValid,
      invalidReason,
      targetLabel: isValid
        ? `Place on Section ${matchedShelf.bayIndex + 1} Shelf`
        : invalidReason,
    };
  }

  // 2. Otherwise evaluate Desktop horizontal plane (Y = 0.75m)
  if (!state.hasDesk) {
    const fallbackX = hasWallHit ? snap5Cm(wallHit.x * 100) : 0;
    const fallbackY = hasWallHit ? Math.max(40, snap5Cm(wallHit.y * 100)) : 120;
    return {
      mode,
      targetKind: "placed_item",
      sourceSkuId,
      draggingTargetId,
      worldPos: [fallbackX / 100, fallbackY / 100, BACK_WALL_Z_M + 0.18],
      snappedBayIndex: null,
      snappedXCm: fallbackX,
      snappedYCm: fallbackY,
      snappedZCm: -30,
      snappedWidthCm: dims.w,
      snappedDepthCm: dims.d,
      snappedHeightCm: dims.h,
      mountZone: "shelf",
      willAutoExtendBay: null,
      willWidenBayIndex: null,
      newPillarXsCm: [],
      isValid: false,
      invalidReason: "Drag onto a wall shelf or enable a desk",
      targetLabel: "Needs a Shelf or Desk",
    };
  }

  const deskPlane = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    -DESK_HEIGHT_M
  );
  const deskHit = new THREE.Vector3();
  const hitDesk = ray.intersectPlane(deskPlane, deskHit);

  const rawXCm = hitDesk ? deskHit.x * 100 : 0;
  const rawZCm = hitDesk ? (deskHit.z - DESK_Z_M) * 100 : 0;

  const halfSpan = state.deskLength / 2;
  const halfItemW = Math.min(dims.w / 2, halfSpan - 6);
  const minX = -halfSpan + halfItemW;
  const maxX = halfSpan - halfItemW;

  const halfDepth = state.deskDepthCm / 2;
  const halfItemD = Math.min(dims.d / 2, halfDepth - 4);
  const minZ = -halfDepth + halfItemD;
  const maxZ = halfDepth - halfItemD;

  const snappedXCm = snap5Cm(Math.max(minX, Math.min(maxX, rawXCm)));
  const snappedZCm =
    sourceSkuId === "RND-RSR-120"
      ? -15
      : snap5Cm(Math.max(minZ, Math.min(maxZ, rawZCm)));

  const hasRiser = state.placedItems.some(
    (p) =>
      p.skuId === "RND-RSR-120" &&
      p.instanceId !== draggingTargetId &&
      Math.abs(snappedXCm - p.xCm) < 58 &&
      Math.abs(snappedZCm - p.zCm) < 16
  );
  const surfaceYM =
    sourceSkuId === "RND-OWN-MONITOR" && hasRiser
      ? DESK_RISER_TOP_M
      : DESK_HEIGHT_M;

  const outOfBounds =
    Math.abs(rawXCm) > halfSpan + 18 || Math.abs(rawZCm) > halfDepth + 20;

  const overlap = checkSurfacePropOverlapCm({
    candidateXCm: snappedXCm,
    candidateZCm: snappedZCm,
    candidateWidthCm: dims.w,
    candidateDepthCm: dims.d,
    candidateSkuId: sourceSkuId,
    mountZone: "desktop",
    placedItems: state.placedItems,
    draggingTargetId,
  });

  const isValid = !outOfBounds && !overlap.overlaps;
  const invalidReason = outOfBounds
    ? `Overhangs ${state.deskLength}cm desktop`
    : overlap.overlaps
      ? `Overlaps ${overlap.blockerName} on desk`
      : undefined;

  return {
    mode,
    targetKind: "placed_item",
    sourceSkuId,
    draggingTargetId,
    worldPos: [
      snappedXCm / 100,
      surfaceYM + dims.h / 200,
      DESK_Z_M + snappedZCm / 100,
    ],
    snappedBayIndex: null,
    snappedXCm,
    snappedYCm: Math.round(surfaceYM * 100),
    snappedZCm,
    snappedWidthCm: dims.w,
    snappedDepthCm: dims.d,
    snappedHeightCm: dims.h,
    mountZone: "desktop",
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid,
    invalidReason,
    targetLabel: isValid
      ? `Snap to Desktop (${snappedXCm >= 0 ? `+${snappedXCm}` : snappedXCm}cm)`
      : invalidReason,
  };
}

function evaluateDeskBaseDrag(ctx: DragEvaluationContext): DragSession3D {
  const { mode, sourceSkuId, state } = ctx;
  const cat = catalogItemsBySku[sourceSkuId];
  const widthCm = cat?.category === "desk_top" ? cat.dimensionsCm.w : state.deskLength;
  const depthCm = state.deskDepthCm;
  const fitsWall = widthCm <= state.wallWidthCm;

  return {
    mode,
    targetKind: "desk",
    sourceSkuId,
    worldPos: [0, DESK_HEIGHT_M / 2, DESK_Z_M],
    snappedBayIndex: null,
    snappedXCm: 0,
    snappedYCm: 75,
    snappedZCm: 0,
    snappedWidthCm: widthCm,
    snappedDepthCm: depthCm,
    snappedHeightCm: 75,
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid: fitsWall,
    invalidReason: fitsWall ? undefined : `Desk (${widthCm}cm) exceeds ${state.wallWidthCm}cm wall`,
    targetLabel: fitsWall
      ? `Enable ${widthCm}×${depthCm}cm Desk`
      : `Exceeds ${state.wallWidthCm}cm wall`,
  };
}

export function evaluateRayDrag3D(ctx: DragEvaluationContext): DragSession3D {
  if (ctx.sourceSkuId.startsWith("obstacle:")) {
    const obsType = ctx.sourceSkuId.replace("obstacle:", "") as RoomObstacleType;
    return evaluateObstacleDrag(ctx, obsType);
  }

  const cat = catalogItemsBySku[ctx.sourceSkuId];
  if (cat?.category === "desk_top" || cat?.category === "desk_frame") {
    return evaluateDeskBaseDrag(ctx);
  }

  const wallModType = getWallModuleTypeFromSku(ctx.sourceSkuId);
  if (wallModType) {
    return evaluateWallModuleDrag(ctx, wallModType);
  }

  if (isPegboardAccessorySku(ctx.sourceSkuId)) {
    return evaluatePegboardAccessoryDrag(ctx);
  }

  return evaluateSurfacePropDrag(ctx);
}

/**
 * Keep shelf-mounted placed items aligned with their host section when wallBays shift width.
 */
export function realignShelfItemsToBays(
  placedItems: PlacedItem[],
  wallModules: WallModule[],
  oldBays: WallBaySpec[],
  newBays: WallBaySpec[]
): PlacedItem[] {
  const prevBounds = computeBayBoundsCm(oldBays);
  const nextBounds = computeBayBoundsCm(newBays);
  const modMap = new Map(wallModules.map((m) => [m.id, m]));

  return placedItems.map((it) => {
    if (it.mountZone !== "shelf" || !it.wallModuleId) return it;
    const mod = modMap.get(it.wallModuleId);
    if (!mod) return it;
    const nextBay = nextBounds.bays[mod.bayIndex];
    if (!nextBay) return it;

    const prevBay = prevBounds.bays.find((b) => Math.abs(b.centerCm - it.xCm) <= b.widthCm / 2) ?? prevBounds.bays[mod.bayIndex];
    const relOffset = prevBay ? it.xCm - prevBay.centerCm : 0;
    const clampedX = snap5Cm(
      Math.max(
        nextBay.leftCm + 12,
        Math.min(nextBay.rightCm - 12, nextBay.centerCm + relOffset)
      )
    );
    return {
      ...it,
      xCm: clampedX,
      yCm: mod.type === "drawer_cabinet" ? mod.yCm + 12 : mod.yCm,
    };
  });
}
