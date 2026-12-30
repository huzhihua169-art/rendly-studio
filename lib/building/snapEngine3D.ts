import * as THREE from "three";
import { catalogItemsBySku } from "@/lib/catalog";
import {
  assessWallModuleCompatibility,
  clampWallModuleYCmForType,
  getMonitorClearanceMinYCm,
  needs80cmSection,
} from "@/lib/compatibility";
import {
  computeBayBoundsCm,
  detectRoomCollisions,
  getHostSurfaceYCm,
  getPillarVerticalSpanCm,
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

/**
 * Shared non-React flags for coordinating drag sessions with OrbitControls,
 * click suppression and global keyboard handlers without prop drilling.
 */
export const buildingDragState = {
  draggingExisting: false,
  draggingFromLibrary: false,
  lastDragEndAt: 0,
};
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
  candidateWallBays?: WallBaySpec[];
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
  deskOffsetXCm: number;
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
  grabOffsetXCm?: number;
  state: SnapEngineInputState;
}

export function getWallModuleTypeFromSku(skuId: string): WallModuleType | null {
  const cat = catalogItemsBySku[skuId];
  if (!cat) return null;
  if (cat.category === "overhead_shelf" || cat.category === "u_shelf") return "shelf";
  if (cat.category === "slanted_shelf") return "slanted_shelf";
  if (cat.category === "rail_bar") return "rail_bar";
  if (cat.category === "pegboard") return "pegboard";
  if (cat.category === "cabinet_drawer") return "drawer_cabinet";
  if (cat.category === "cabinet_glass") return "glass_cabinet";
  return null;
}

export function isPegboardAccessorySku(skuId: string): boolean {
  return (
    skuId === "RND-HOK-01" ||
    skuId === "RND-HK-SMALL" ||
    skuId === "RND-BOX-ORG"
  );
}

function getWallModuleDimensionsCm(
  type: WallModuleType,
  widthCm: number,
  depthCm?: 20 | 30
): { w: number; d: number; h: number } {
  if (type === "shelf") return { w: widthCm, d: depthCm === 20 ? 20 : 29, h: 3 };
  if (type === "slanted_shelf") return { w: widthCm, d: 10, h: 28 };
  if (type === "rail_bar") return { w: widthCm, d: 12, h: 8 };
  if (type === "drawer_cabinet") return { w: widthCm, d: 31, h: 24 };
  if (type === "glass_cabinet") return { w: widthCm, d: 29, h: 32 };
  return { w: widthCm, d: 3, h: 60 };
}

function findHorizontalAlignmentYCm(
  rawYCm: number,
  targetBayIndex: number | null,
  wallModules: WallModule[],
  modType: WallModuleType,
  state: SnapEngineInputState,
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
    const clampedAligned = clampWallModuleYCmForType(alignedY, modType, {
      hasDesk: state.hasDesk,
      ceilingHeightCm: state.ceilingHeightCm,
      mountMode: state.mountMode,
      pillarHeightCm: state.pillarHeightCm,
    });
    if (Math.abs(clampedAligned - alignedY) < 0.01) {
      return { yCm: alignedY, alignmentGuideYCm: alignedY };
    }
  }
  return {
    yCm: clampWallModuleYCmForType(rawYCm, modType, {
      hasDesk: state.hasDesk,
      ceilingHeightCm: state.ceilingHeightCm,
      mountMode: state.mountMode,
      pillarHeightCm: state.pillarHeightCm,
    }),
    alignmentGuideYCm: null,
  };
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
    const zOverlap =
      mountZone === "shelf" ? true : cBack < oFront && cFront > oBack;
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

  const needs80Only = needs80cmSection(modType);
  const preferredExtWidth: 60 | 80 =
    needs80Only
      ? 80
      : sourceSkuId === "RND-SHF-60" ||
          sourceSkuId === "RND-USHF-6020" ||
          sourceSkuId === "RND-SLNT-60" ||
          sourceSkuId === "RND-PEG-6060" ||
          sourceSkuId === "RND-RAILBAR-60"
        ? 60
        : state.wallWidthCm - currentBounds.totalWidthCm >= 80
          ? 80
          : 60;

  // Determine target bay (index within candidateBays) or outer auto-extend zone
  let snappedBayIndex: number | null = null;
  let willAutoExtendBay: "left" | "right" | null = null;
  let willWidenBayIndex: number | null = null;
  let targetWidthCm: 60 | 80 = preferredExtWidth;
  let candidateBays: WallBaySpec[] = state.wallBays.map((b) => ({ ...b }));

  if (state.wallBays.length === 0) {
    // Empty wall: auto-create Section 1 with two pillars
    willAutoExtendBay = "right";
    snappedBayIndex = 0;
    targetWidthCm =
      state.wallWidthCm >= preferredExtWidth
        ? preferredExtWidth
        : state.wallWidthCm >= 60 && !needs80Only
          ? 60
          : 80;
    candidateBays = [{ widthCm: targetWidthCm }];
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
    } else {
      willAutoExtendBay = "left";
      targetWidthCm =
        needs80Only
          ? 80
          : existingMod && currentBounds.bays[existingMod.bayIndex]
            ? currentBounds.bays[existingMod.bayIndex].widthCm
            : preferredExtWidth;
      snappedBayIndex = 0;
      candidateBays = [{ widthCm: targetWidthCm }, ...candidateBays];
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
    } else {
      willAutoExtendBay = "right";
      targetWidthCm =
        needs80Only
          ? 80
          : existingMod && currentBounds.bays[existingMod.bayIndex]
            ? currentBounds.bays[existingMod.bayIndex].widthCm
            : preferredExtWidth;
      candidateBays = [...candidateBays, { widthCm: targetWidthCm }];
      snappedBayIndex = candidateBays.length - 1;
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
    targetWidthCm = targetBay.widthCm;

    if (needs80Only && targetBay.widthCm < 80) {
      targetWidthCm = 80;
      willWidenBayIndex = bestIdx;
      candidateBays = candidateBays.map((b, idx) =>
        idx === bestIdx ? { widthCm: 80 } : b
      );
    }
  }

  const candBounds = computeBayBoundsCm(candidateBays);
  const targetBayIdx = snappedBayIndex ?? 0;
  const targetCenterXCm =
    candBounds.bays[targetBayIdx]?.centerCm ?? 0;

  // Horizontal alignment inference against other sections (SketchUp <= 4cm rule)
  const { yCm: alignedYCm, alignmentGuideYCm } = findHorizontalAlignmentYCm(
    pointerYCm,
    willAutoExtendBay ? null : snappedBayIndex,
    state.wallModules,
    modType,
    state,
    draggingTargetId
  );

  // Exact upright X positions in candidate layout vs current layout -> preview only new/relocated uprights
  const currentPillarXsCm =
    currentBounds.bays.length > 0
      ? [currentBounds.startXCm, ...currentBounds.bays.map((b) => b.rightCm)]
      : [];
  const candidatePillarXsCm =
    candBounds.bays.length > 0
      ? [candBounds.startXCm, ...candBounds.bays.map((b) => b.rightCm)]
      : [];
  const previewPillarXsCm = candidatePillarXsCm
    .filter((px) => !currentPillarXsCm.some((cx) => Math.abs(cx - px) < 1))
    .map((px) => Math.round(px * 10) / 10);

  const dims = getWallModuleDimensionsCm(
    modType,
    targetWidthCm,
    existingMod?.depthCm ?? (sourceSkuId.endsWith("20") ? 20 : undefined)
  );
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

  const shiftedExistingModules = state.wallModules
    .filter((m) => m.id !== draggingTargetId)
    .map((m) => ({
      ...m,
      bayIndex: willAutoExtendBay === "left" ? m.bayIndex + 1 : m.bayIndex,
    }));

  const candidateModId = draggingTargetId ?? "__preview_mod__";
  const candidateModule: WallModule = {
    id: candidateModId,
    bayIndex: targetBayIdx,
    type: modType,
    yCm: alignedYCm,
    finishId: existingMod?.finishId,
    buyPhase: existingMod?.buyPhase ?? "phase_1",
  };

  if (isValid) {
    const assess = assessWallModuleCompatibility({
      mod: candidateModule,
      wallBays: candidateBays,
      wallModules: [...shiftedExistingModules, candidateModule],
      mountMode: state.mountMode,
      placedItems: state.placedItems,
      deskLength: state.deskLength,
      hasDesk: state.hasDesk,
    });
    if (assess.status === "incompatible") {
      isValid = false;
      if (assess.reason.includes('clips 27"')) {
        const match = assess.reason.match(/>= (\d+)cm/);
        invalidReason = match
          ? `Needs ${match[1]}cm+ height above 27" display`
          : "Too low above 27\" display";
      } else if (assess.reason.startsWith("Overlaps another module")) {
        invalidReason = `Overlaps another module in Section ${targetBayIdx + 1}`;
      } else if (assess.reason.startsWith("Needs an 80cm")) {
        invalidReason = "Needs an 80cm section";
      } else {
        invalidReason = assess.reason;
      }
    }
  }

  if (isValid) {
    const colReport = detectRoomCollisions({
      obstacles: state.obstacles,
      wallBays: candidateBays,
      wallModules: [...shiftedExistingModules, candidateModule],
      pillarHeightCm: state.pillarHeightCm,
      mountMode: state.mountMode,
      ceilingHeightCm: state.ceilingHeightCm,
      hasDesk: state.hasDesk,
      deskLength: state.deskLength,
      deskOffsetXCm: state.deskOffsetXCm,
    });

    // Check ONLY newly added or relocated uprights against architectural openings
    let newUprightBlocked = false;
    if (previewPillarXsCm.length > 0 && (willAutoExtendBay || willWidenBayIndex !== null)) {
      const span = getPillarVerticalSpanCm(state);
      for (const obs of state.obstacles) {
        if (obs.type === "outlet") continue;
        const obsLeft = obs.xCm - obs.widthCm / 2;
        const obsRight = obs.xCm + obs.widthCm / 2;
        const obsBottom = obs.yCm;
        const obsTop = obs.yCm + obs.heightCm;
        for (const px of previewPillarXsCm) {
          const xOverlap = px + 2 > obsLeft && px - 2 < obsRight;
          const yOverlap = span.topCm > obsBottom && span.bottomCm < obsTop;
          if (xOverlap && yOverlap) {
            newUprightBlocked = true;
            break;
          }
        }
      }
    }

    if (colReport.collidingModuleIds.includes(candidateModId)) {
      isValid = false;
      invalidReason = colReport.messages[0] ?? "Overlaps room opening";
    } else if (newUprightBlocked) {
      isValid = false;
      invalidReason =
        willWidenBayIndex !== null
          ? "Needs an 80cm section"
          : "New pillar overlaps door or window";
    } else if (
      (willAutoExtendBay || willWidenBayIndex !== null) &&
      colReport.collidingModuleIds.length > 0
    ) {
      isValid = false;
      invalidReason = colReport.messages[0] ?? "New layout overlaps door or window";
    }
  }

  const labelAction = willAutoExtendBay
    ? state.wallBays.length === 0
      ? `Start ${targetWidthCm}cm section · ${alignedYCm}cm`
      : `Extend +${targetWidthCm}cm section · ${alignedYCm}cm`
    : willWidenBayIndex !== null
      ? `Widen Section ${willWidenBayIndex + 1} to 80cm · ${alignedYCm}cm`
      : `Section ${targetBayIdx + 1} · ${alignedYCm}cm`;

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
    candidateWallBays: candidateBays,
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

  const overlap = state.placedItems.find((other) => {
    if (other.instanceId === draggingTargetId) return false;
    if ((other.mountZone ?? "desktop") !== "pegboard") return false;
    if (other.wallModuleId) {
      if (other.wallModuleId !== bestPeg.id) return false;
    } else if (
      pegBay &&
      (other.xCm < pegBay.leftCm || other.xCm > pegBay.rightCm)
    ) {
      return false;
    }
    const oc = catalogItemsBySku[other.skuId];
    const ow = oc?.dimensionsCm.w ?? 10;
    const oh = oc?.dimensionsCm.h ?? 10;
    return (
      Math.abs(other.xCm - snappedXCm) < (ow + dims.w) / 2 - 2 &&
      Math.abs((other.yCm ?? bestPeg.yCm) - snappedYCm) < (oh + dims.h) / 2 - 2
    );
  });

  const isValid = !overlap;
  const reason = overlap ? "Overlaps another item on pegboard" : undefined;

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
    isValid,
    invalidReason: reason,
    targetLabel: isValid
      ? `Snap to Pegboard (Section ${bestPeg.bayIndex + 1})`
      : reason,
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

  const candidateObs: RoomObstacle = {
    id: draggingTargetId ?? "__preview_obs__",
    type: obstacleType,
    label: tpl.shortLabel,
    xCm: snappedXCm,
    yCm: snappedYCm,
    widthCm: obsW,
    heightCm: obsH,
  };
  const otherObs = state.obstacles.filter((o) => o.id !== candidateObs.id);
  const obsOverlap = otherObs.some(
    (o) =>
      Math.abs(o.xCm - snappedXCm) < (o.widthCm + obsW) / 2 - 2 &&
      Math.abs(o.yCm + o.heightCm / 2 - (snappedYCm + obsH / 2)) <
        (o.heightCm + obsH) / 2 - 2
  );

  const colReport = detectRoomCollisions({
    obstacles: [...otherObs, candidateObs],
    wallBays: state.wallBays,
    wallModules: state.wallModules,
    pillarHeightCm: state.pillarHeightCm,
    mountMode: state.mountMode,
    ceilingHeightCm: state.ceilingHeightCm,
    hasDesk: state.hasDesk,
    deskLength: state.deskLength,
    deskOffsetXCm: state.deskOffsetXCm,
  });

  const hitsThisObs = colReport.collidingObstacleIds.includes(candidateObs.id);
  const relevantMsgs = colReport.messages.filter((m) =>
    m.startsWith(tpl.shortLabel)
  );
  let invalidReason: string | undefined;
  if (obsOverlap) {
    invalidReason = "Overlaps another door or window";
  } else if (hitsThisObs) {
    const deskMsg = relevantMsgs.find((m) => m.includes("desk footprint"));
    const uprightMsg = relevantMsgs.find((m) => m.includes("upright"));
    if (deskMsg) {
      invalidReason = `${tpl.shortLabel} overlaps desk footprint`;
    } else if (uprightMsg) {
      invalidReason = `${tpl.shortLabel} blocks a wall upright track`;
    } else {
      invalidReason = `${tpl.shortLabel} overlaps furniture on wall`;
    }
  }

  const isValid = !invalidReason;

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
    snappedDepthCm: 4,
    snappedHeightCm: obsH,
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid,
    invalidReason,
    targetLabel: isValid
      ? `${tpl.shortLabel} · X ${snappedXCm >= 0 ? `+${snappedXCm}` : snappedXCm}cm`
      : invalidReason,
  };
}

function getHostModuleDepthM(mod: WallModule): number {
  if (mod.type === "drawer_cabinet") return 0.31;
  if (mod.type === "shelf" && mod.depthCm === 20) return 0.2;
  return 0.29;
}

function evaluateSurfacePropDrag(ctx: DragEvaluationContext): DragSession3D {
  const { ray, mode, sourceSkuId, draggingTargetId, state } = ctx;
  const cat = catalogItemsBySku[sourceSkuId];
  const dims = cat?.dimensionsCm ?? { w: 22, d: 18, h: 16 };
  const isRiser = sourceSkuId === "RND-RSR-120";
  const canSitOnShelf =
    !isRiser &&
    (cat?.compatibleWith.includes("overhead_shelf") ||
      cat?.category === "mini_plant" ||
      cat?.category === "life_prop" ||
      cat?.category === "ambient_gear" ||
      cat?.category === "desk_tray" ||
      cat?.category === "monitor_display");
  const canSitOnFloor = !isRiser && sourceSkuId !== "RND-OWN-MONITOR";
  const deskOffXCm = state.deskOffsetXCm ?? 0;

  interface SurfaceHitCandidate {
    distance: number;
    kind: "shelf" | "riser" | "desktop" | "floor";
    worldXCm: number;
    worldZCm: number;
    surfaceYCm: number;
    hostMod?: WallModule;
    hostBayIndex: number | null;
    targetLabel: string;
    invalidReason?: string;
    isValid: boolean;
  }

  const hits: SurfaceHitCandidate[] = [];
  const tmpHit = new THREE.Vector3();
  const { bays } = computeBayBoundsCm(state.wallBays);

  // 1. Exact ray-plane intersection with EVERY wall shelf, drawer cabinet & glass cabinet top
  if (canSitOnShelf && state.wallModules.length > 0) {
    const hostMods = state.wallModules.filter(
      (m) =>
        m.type === "shelf" ||
        m.type === "drawer_cabinet" ||
        m.type === "glass_cabinet"
    );
    for (const host of hostMods) {
      const bay = bays[host.bayIndex];
      if (!bay) continue;
      const surfaceYCm = getHostSurfaceYCm(host);
      const plane = new THREE.Plane(
        new THREE.Vector3(0, 1, 0),
        -(surfaceYCm / 100)
      );
      if (!ray.intersectPlane(plane, tmpHit)) continue;
      const dist = ray.origin.distanceTo(tmpHit);
      if (dist <= 0) continue;

      const hxCm = tmpHit.x * 100;
      const depthM = getHostModuleDepthM(host);
      const minZM = BACK_WALL_Z_M + 0.018;
      const maxZM = BACK_WALL_Z_M + 0.022 + depthM + 0.025; // slight front-lip forgiveness
      if (
        hxCm < bay.leftCm - 1.5 ||
        hxCm > bay.rightCm + 1.5 ||
        tmpHit.z < minZM ||
        tmpHit.z > maxZM
      ) {
        continue;
      }

      const halfItem = Math.min(dims.w / 2, bay.widthCm / 2 - 4);
      const minX = bay.leftCm + Math.max(7, halfItem);
      const maxX = bay.rightCm - Math.max(7, halfItem);
      const snappedXCm = snap5Cm(Math.max(minX, Math.min(maxX, hxCm)));
      const overlap = checkSurfacePropOverlapCm({
        candidateXCm: snappedXCm,
        candidateZCm: host.type === "drawer_cabinet" ? -28 : -30,
        candidateWidthCm: dims.w,
        candidateDepthCm: dims.d,
        candidateSkuId: sourceSkuId,
        mountZone: "shelf",
        hostWallModuleId: host.id,
        placedItems: state.placedItems,
        draggingTargetId,
      });
      const tooWide = dims.w > bay.widthCm - 2;
      const invalidReason = tooWide
        ? `Too wide for ${bay.widthCm}cm surface`
        : overlap.overlaps
          ? `Overlaps ${overlap.blockerName}`
          : undefined;
      const hostName =
        host.type === "drawer_cabinet"
          ? "Drawer Cabinet"
          : host.type === "glass_cabinet"
            ? "Glass Cabinet"
            : `Section ${host.bayIndex + 1} Shelf`;
      hits.push({
        distance: dist,
        kind: "shelf",
        worldXCm: snappedXCm,
        worldZCm: host.type === "drawer_cabinet" ? -28 : -30,
        surfaceYCm,
        hostMod: host,
        hostBayIndex: host.bayIndex,
        isValid: !invalidReason,
        invalidReason,
        targetLabel: invalidReason ?? `Place on ${hostName}`,
      });
    }
  }

  // 2. Exact ray-plane intersection with Monitor Riser top(s) (Y = 0.85m)
  if (state.hasDesk && !isRiser) {
    const risers = state.placedItems.filter(
      (p) =>
        p.skuId === "RND-RSR-120" &&
        p.instanceId !== draggingTargetId &&
        (p.mountZone ?? "desktop") === "desktop"
    );
    if (risers.length > 0) {
      const riserPlane = new THREE.Plane(
        new THREE.Vector3(0, 1, 0),
        -DESK_RISER_TOP_M
      );
      if (ray.intersectPlane(riserPlane, tmpHit)) {
        const dist = ray.origin.distanceTo(tmpHit);
        if (dist > 0) {
          for (const r of risers) {
            const rxCenterM = (deskOffXCm + r.xCm) / 100;
            const rzCenterM = DESK_Z_M + r.zCm / 100;
            if (
              Math.abs(tmpHit.x - rxCenterM) <= 0.59 &&
              Math.abs(tmpHit.z - rzCenterM) <= 0.13
            ) {
              const localX = snap5Cm(
                Math.max(
                  r.xCm - 52,
                  Math.min(r.xCm + 52, tmpHit.x * 100 - deskOffXCm)
                )
              );
              const localZ = snap5Cm(
                Math.max(
                  r.zCm - 8,
                  Math.min(r.zCm + 8, (tmpHit.z - DESK_Z_M) * 100)
                )
              );
              const overlap = checkSurfacePropOverlapCm({
                candidateXCm: localX,
                candidateZCm: localZ,
                candidateWidthCm: dims.w,
                candidateDepthCm: dims.d,
                candidateSkuId: sourceSkuId,
                mountZone: "desktop",
                placedItems: state.placedItems,
                draggingTargetId,
              });
              hits.push({
                distance: dist,
                kind: "riser",
                worldXCm: localX,
                worldZCm: localZ,
                surfaceYCm: Math.round(DESK_RISER_TOP_M * 100),
                hostBayIndex: null,
                isValid: !overlap.overlaps,
                invalidReason: overlap.overlaps
                  ? `Overlaps ${overlap.blockerName} on riser`
                  : undefined,
                targetLabel: overlap.overlaps
                  ? `Overlaps ${overlap.blockerName} on riser`
                  : "Place on Monitor Riser",
              });
              break;
            }
          }
        }
      }
    }
  }

  // 3. Exact ray-plane intersection with Desktop surface (Y = 0.75m, shifted by deskOffsetXCm)
  if (state.hasDesk) {
    const deskPlane = new THREE.Plane(
      new THREE.Vector3(0, 1, 0),
      -DESK_HEIGHT_M
    );
    if (ray.intersectPlane(deskPlane, tmpHit)) {
      const dist = ray.origin.distanceTo(tmpHit);
      const localXCm = tmpHit.x * 100 - deskOffXCm;
      const localZCm = (tmpHit.z - DESK_Z_M) * 100;
      const halfSpan = state.deskLength / 2;
      const halfDepth = state.deskDepthCm / 2;
      if (
        dist > 0 &&
        Math.abs(localXCm) <= halfSpan + 6 &&
        Math.abs(localZCm) <= halfDepth + 6
      ) {
        const halfItemW = Math.min(dims.w / 2, halfSpan - 6);
        const halfItemD = Math.min(dims.d / 2, halfDepth - 4);
        const snappedXCm = snap5Cm(
          Math.max(-halfSpan + halfItemW, Math.min(halfSpan - halfItemW, localXCm))
        );
        const snappedZCm = isRiser
          ? -15
          : snap5Cm(
              Math.max(
                -halfDepth + halfItemD,
                Math.min(halfDepth - halfItemD, localZCm)
              )
            );
        const onRiser =
          !isRiser &&
          state.placedItems.some(
            (p) =>
              p.skuId === "RND-RSR-120" &&
              p.instanceId !== draggingTargetId &&
              (p.mountZone ?? "desktop") === "desktop" &&
              Math.abs(snappedXCm - p.xCm) < 58 &&
              Math.abs(snappedZCm - p.zCm) < 16
          );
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
        hits.push({
          distance: dist,
          kind: "desktop",
          worldXCm: snappedXCm,
          worldZCm: snappedZCm,
          surfaceYCm: onRiser
            ? Math.round(DESK_RISER_TOP_M * 100)
            : Math.round(DESK_HEIGHT_M * 100),
          hostBayIndex: null,
          isValid: !overlap.overlaps,
          invalidReason: overlap.overlaps
            ? `Overlaps ${overlap.blockerName} on desk`
            : undefined,
          targetLabel: overlap.overlaps
            ? `Overlaps ${overlap.blockerName} on desk`
            : `Place on Desktop (${snappedXCm >= 0 ? `+${snappedXCm}` : snappedXCm}cm)`,
        });
      }
    }
  }

  // 4. Forgiving vertical-plane wall shelf fallback ONLY if no solid horizontal top hit was found closer
  if (canSitOnShelf && state.wallModules.length > 0 && !hits.some((h) => h.kind === "shelf")) {
    const shelfHosts = state.wallModules.filter(
      (m) =>
        m.type === "shelf" ||
        m.type === "drawer_cabinet" ||
        m.type === "glass_cabinet"
    );
    const frontPlane = new THREE.Plane(
      new THREE.Vector3(0, 0, 1),
      -(BACK_WALL_Z_M + 0.16)
    );
    if (ray.intersectPlane(frontPlane, tmpHit)) {
      const dist = ray.origin.distanceTo(tmpHit);
      const wxCm = tmpHit.x * 100;
      const wyCm = tmpHit.y * 100;
      let bestHost: WallModule | null = null;
      let bestDy = Infinity;
      for (const host of shelfHosts) {
        const bay = bays[host.bayIndex];
        if (!bay) continue;
        const surfY = getHostSurfaceYCm(host);
        if (
          wxCm >= bay.leftCm - 4 &&
          wxCm <= bay.rightCm + 4 &&
          wyCm >= surfY - 6 &&
          wyCm <= surfY + 14
        ) {
          const dy = Math.abs(wyCm - surfY);
          if (dy < bestDy) {
            bestDy = dy;
            bestHost = host;
          }
        }
      }
      if (bestHost && bays[bestHost.bayIndex]) {
        const hostBay = bays[bestHost.bayIndex];
        const halfItem = Math.min(dims.w / 2, hostBay.widthCm / 2 - 4);
        const snappedXCm = snap5Cm(
          Math.max(
            hostBay.leftCm + Math.max(7, halfItem),
            Math.min(hostBay.rightCm - Math.max(7, halfItem), wxCm)
          )
        );
        const surfY = getHostSurfaceYCm(bestHost);
        const overlap = checkSurfacePropOverlapCm({
          candidateXCm: snappedXCm,
          candidateZCm: bestHost.type === "drawer_cabinet" ? -28 : -30,
          candidateWidthCm: dims.w,
          candidateDepthCm: dims.d,
          candidateSkuId: sourceSkuId,
          mountZone: "shelf",
          hostWallModuleId: bestHost.id,
          placedItems: state.placedItems,
          draggingTargetId,
        });
        const tooWide = dims.w > hostBay.widthCm - 2;
        const invalidReason = tooWide
          ? `Too wide for ${hostBay.widthCm}cm surface`
          : overlap.overlaps
            ? `Overlaps ${overlap.blockerName}`
            : undefined;
        hits.push({
          distance: dist,
          kind: "shelf",
          worldXCm: snappedXCm,
          worldZCm: bestHost.type === "drawer_cabinet" ? -28 : -30,
          surfaceYCm: surfY,
          hostMod: bestHost,
          hostBayIndex: bestHost.bayIndex,
          isValid: !invalidReason,
          invalidReason,
          targetLabel: invalidReason ?? `Place on Section ${bestHost.bayIndex + 1} Shelf`,
        });
      }
    }
  }

  // 5. Studio Floor horizontal plane (Y = 0.007m) — always available for free props!
  if (canSitOnFloor) {
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.007);
    const minX = -state.wallWidthCm / 2 + dims.w / 2;
    const maxX = state.wallWidthCm / 2 - dims.w / 2;
    const minZM = BACK_WALL_Z_M + dims.d / 200 + 0.04;
    const maxZM = 1.45;

    let floorXCm: number | null = null;
    let floorZM: number | null = null;
    let floorDist = Infinity;

    if (ray.intersectPlane(floorPlane, tmpHit)) {
      const dist = ray.origin.distanceTo(tmpHit);
      if (dist > 0 && tmpHit.z >= BACK_WALL_Z_M && tmpHit.z <= 2.2) {
        floorXCm = snap5Cm(Math.max(minX, Math.min(maxX, tmpHit.x * 100)));
        floorZM = Math.max(minZM, Math.min(maxZM, tmpHit.z));
        floorDist = dist + 0.02;
      }
    }

    // Sims-style wall-floor push clamp: if user drags onto lower wall beside furniture,
    // slide prop cleanly onto the floor flush against the baseboard instead of failing.
    if (floorXCm === null && hits.length === 0) {
      const backWallPlane = new THREE.Plane(
        new THREE.Vector3(0, 0, 1),
        -BACK_WALL_Z_M
      );
      if (ray.intersectPlane(backWallPlane, tmpHit)) {
        const dist = ray.origin.distanceTo(tmpHit);
        if (dist > 0 && tmpHit.y <= 1.15) {
          floorXCm = snap5Cm(Math.max(minX, Math.min(maxX, tmpHit.x * 100)));
          floorZM = minZM;
          floorDist = dist + 0.08;
        }
      }
    }

    if (floorXCm !== null && floorZM !== null) {
      const localZCm = snap5Cm((floorZM - DESK_Z_M) * 100);
      const underDesk =
        state.hasDesk &&
        Math.abs(floorXCm - deskOffXCm) < state.deskLength / 2 + 2 &&
        Math.abs(localZCm) < state.deskDepthCm / 2 + 2;
      const overlap = checkSurfacePropOverlapCm({
        candidateXCm: floorXCm,
        candidateZCm: localZCm,
        candidateWidthCm: dims.w,
        candidateDepthCm: dims.d,
        candidateSkuId: sourceSkuId,
        mountZone: "floor",
        placedItems: state.placedItems,
        draggingTargetId,
      });
      const invalidReason = underDesk
        ? "Blocked by desk footprint"
        : overlap.overlaps
          ? `Overlaps ${overlap.blockerName} on floor`
          : undefined;
      hits.push({
        distance: floorDist,
        kind: "floor",
        worldXCm: floorXCm,
        worldZCm: localZCm,
        surfaceYCm: 0,
        hostBayIndex: null,
        isValid: !invalidReason,
        invalidReason,
        targetLabel: invalidReason ?? "Place on Floor",
      });
    }
  }

  // Pick closest hit along the ray (exact Sims-style surface priority)
  if (hits.length > 0) {
    hits.sort((a, b) => a.distance - b.distance);
    const best = hits[0];
    if (best.kind === "shelf" && best.hostMod) {
      const depthM = getHostModuleDepthM(best.hostMod);
      return {
        mode,
        targetKind: "placed_item",
        sourceSkuId,
        draggingTargetId,
        worldPos: [
          best.worldXCm / 100,
          best.surfaceYCm / 100 + dims.h / 200,
          BACK_WALL_Z_M + 0.022 + depthM / 2,
        ],
        snappedBayIndex: best.hostBayIndex,
        snappedXCm: best.worldXCm,
        snappedYCm: best.surfaceYCm,
        snappedZCm: best.worldZCm,
        snappedWidthCm: dims.w,
        snappedDepthCm: dims.d,
        snappedHeightCm: dims.h,
        mountZone: "shelf",
        hostWallModuleId: best.hostMod.id,
        willAutoExtendBay: null,
        willWidenBayIndex: null,
        newPillarXsCm: [],
        isValid: best.isValid,
        invalidReason: best.invalidReason,
        targetLabel: best.targetLabel,
      };
    }

    if (best.kind === "floor") {
      return {
        mode,
        targetKind: "placed_item",
        sourceSkuId,
        draggingTargetId,
        worldPos: [
          best.worldXCm / 100,
          0.007 + dims.h / 200,
          DESK_Z_M + best.worldZCm / 100,
        ],
        snappedBayIndex: null,
        snappedXCm: best.worldXCm,
        snappedYCm: 0,
        snappedZCm: best.worldZCm,
        snappedWidthCm: dims.w,
        snappedDepthCm: dims.d,
        snappedHeightCm: dims.h,
        mountZone: "floor",
        willAutoExtendBay: null,
        willWidenBayIndex: null,
        newPillarXsCm: [],
        isValid: best.isValid,
        invalidReason: best.invalidReason,
        targetLabel: best.targetLabel,
      };
    }

    // Desktop or Monitor Riser
    return {
      mode,
      targetKind: "placed_item",
      sourceSkuId,
      draggingTargetId,
      worldPos: [
        (deskOffXCm + best.worldXCm) / 100,
        best.surfaceYCm / 100 + dims.h / 200,
        DESK_Z_M + best.worldZCm / 100,
      ],
      snappedBayIndex: null,
      snappedXCm: best.worldXCm,
      snappedYCm: best.surfaceYCm,
      snappedZCm: best.worldZCm,
      snappedWidthCm: dims.w,
      snappedDepthCm: dims.d,
      snappedHeightCm: dims.h,
      mountZone: "desktop",
      willAutoExtendBay: null,
      willWidenBayIndex: null,
      newPillarXsCm: [],
      isValid: best.isValid,
      invalidReason: best.invalidReason,
      targetLabel: best.targetLabel,
    };
  }

  // Fallback when aiming off into empty sky
  const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DESK_Z_M);
  const skyHit = new THREE.Vector3();
  const hasSky = ray.intersectPlane(skyPlane, skyHit);
  const fx = hasSky ? snap5Cm(skyHit.x * 100) : 0;
  return {
    mode,
    targetKind: "placed_item",
    sourceSkuId,
    draggingTargetId,
    worldPos: [fx / 100, 0.9, DESK_Z_M],
    snappedBayIndex: null,
    snappedXCm: fx,
    snappedYCm: 90,
    snappedZCm: 0,
    snappedWidthCm: dims.w,
    snappedDepthCm: dims.d,
    snappedHeightCm: dims.h,
    mountZone: state.hasDesk ? "desktop" : "floor",
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid: false,
    invalidReason: "Aim at a desk, shelf, cabinet, or floor",
    targetLabel: "Aim at a surface",
  };
}

function evaluateDeskBaseDrag(ctx: DragEvaluationContext): DragSession3D {
  const { ray, mode, sourceSkuId, state, grabOffsetXCm = 0 } = ctx;
  const cat = catalogItemsBySku[sourceSkuId];
  const widthCm =
    mode === "dragging_existing"
      ? state.deskLength
      : cat?.category === "desk_top"
        ? cat.dimensionsCm.w
        : state.deskLength;
  const depthCm = state.deskDepthCm;
  const fitsWall = widthCm <= state.wallWidthCm;

  let snappedXCm = mode === "dragging_existing" ? state.deskOffsetXCm : 0;
  if (mode === "dragging_existing" || state.wallWidthCm > widthCm) {
    const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DESK_HEIGHT_M);
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const ok =
      ray.intersectPlane(deskPlane, hit) || ray.intersectPlane(floorPlane, hit);
    if (ok) {
      const maxOffset = Math.max(0, (state.wallWidthCm - widthCm) / 2);
      const rawXCm = hit.x * 100 - grabOffsetXCm;
      snappedXCm = Math.max(
        -maxOffset,
        Math.min(maxOffset, snap5Cm(rawXCm))
      );
    }
  }

  let invalidReason: string | undefined;
  if (!fitsWall) {
    invalidReason = `Desk (${widthCm}cm) exceeds ${state.wallWidthCm}cm wall`;
  } else {
    const colReport = detectRoomCollisions({
      obstacles: state.obstacles,
      wallBays: state.wallBays,
      wallModules: state.wallModules,
      pillarHeightCm: state.pillarHeightCm,
      mountMode: state.mountMode,
      ceilingHeightCm: state.ceilingHeightCm,
      hasDesk: true,
      deskLength: widthCm as DeskSpanCm,
      deskOffsetXCm: snappedXCm,
    });
    if (colReport.deskColliding) {
      const deskMsg = colReport.messages.find((m) => m.includes("desk"));
      invalidReason = deskMsg ?? "Desk overlaps door or window";
    }
  }

  const isValid = !invalidReason;
  return {
    mode,
    targetKind: "desk",
    sourceSkuId,
    draggingTargetId: mode === "dragging_existing" ? "desk_top" : undefined,
    worldPos: [snappedXCm / 100, DESK_HEIGHT_M / 2, DESK_Z_M],
    snappedBayIndex: null,
    snappedXCm,
    snappedYCm: 0,
    snappedZCm: 0,
    snappedWidthCm: widthCm,
    snappedDepthCm: depthCm,
    snappedHeightCm: 75,
    willAutoExtendBay: null,
    willWidenBayIndex: null,
    newPillarXsCm: [],
    isValid,
    invalidReason,
    targetLabel: isValid
      ? mode === "dragging_existing"
        ? `Slide Desk · X ${snappedXCm >= 0 ? `+${snappedXCm}` : snappedXCm}cm`
        : `Place ${widthCm}×${depthCm}cm Desk`
      : invalidReason,
  };
}

export function evaluateRayDrag3D(ctx: DragEvaluationContext): DragSession3D {
  if (ctx.sourceSkuId.startsWith("obstacle:")) {
    const obsType = ctx.sourceSkuId.replace("obstacle:", "") as RoomObstacleType;
    return evaluateObstacleDrag(ctx, obsType);
  }

  const cat = catalogItemsBySku[ctx.sourceSkuId];
  if (
    ctx.sourceSkuId.startsWith("RND-TOP-") ||
    cat?.category === "desk_top" ||
    cat?.category === "desk_frame"
  ) {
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
 * Keep shelf-mounted items and pegboard accessories attached to their host module
 * whenever modules move, bays resize/reorder, or tracks recenter.
 * Pass oldModules so relative offsets are tracked against each item's own host module.
 */
export function realignShelfItemsToBays(
  placedItems: PlacedItem[],
  wallModules: WallModule[],
  oldBays: WallBaySpec[],
  newBays: WallBaySpec[],
  oldModules?: WallModule[]
): PlacedItem[] {
  const prevBounds = computeBayBoundsCm(oldBays);
  const nextBounds = computeBayBoundsCm(newBays);
  const modMap = new Map(wallModules.map((m) => [m.id, m]));
  const prevModMap = oldModules
    ? new Map(oldModules.map((m) => [m.id, m]))
    : null;

  return placedItems.map((it) => {
    if (!it.wallModuleId) return it;
    const isShelfItem = it.mountZone === "shelf";
    const isPegItem = it.mountZone === "pegboard";
    if (!isShelfItem && !isPegItem) return it;

    const mod = modMap.get(it.wallModuleId);
    if (!mod) return it;
    const nextBay = nextBounds.bays[mod.bayIndex];
    if (!nextBay) return it;

    const oldMod = prevModMap?.get(it.wallModuleId);
    const prevBay = oldMod
      ? prevBounds.bays[oldMod.bayIndex]
      : prevBounds.bays.find(
          (b) => Math.abs(b.centerCm - it.xCm) <= b.widthCm / 2
        ) ?? prevBounds.bays[mod.bayIndex];

    const itemCat = catalogItemsBySku[it.skuId];
    const itemHalfW = Math.min(
      nextBay.widthCm / 2 - 4,
      Math.max(7, (itemCat?.dimensionsCm.w ?? 16) / 2)
    );

    if (isShelfItem) {
      const relOffset = prevBay ? it.xCm - prevBay.centerCm : 0;
      const clampedX = snap5Cm(
        Math.max(
          nextBay.leftCm + itemHalfW,
          Math.min(nextBay.rightCm - itemHalfW, nextBay.centerCm + relOffset)
        )
      );
      return {
        ...it,
        xCm: clampedX,
        yCm: getHostSurfaceYCm(mod),
      };
    }

    // Pegboard accessories follow host pegboard's vertical delta and relative X
    const deltaYCm = oldMod ? mod.yCm - oldMod.yCm : 0;
    const nextPegY = snap5Cm(
      Math.max(mod.yCm - 15, Math.min(mod.yCm + 15, (it.yCm ?? mod.yCm) + deltaYCm))
    );
    const relX = prevBay ? it.xCm - prevBay.centerCm : 0;
    const nextX = snap5Cm(
      Math.max(
        nextBay.leftCm + 8,
        Math.min(nextBay.rightCm - 8, nextBay.centerCm + relX)
      )
    );
    return {
      ...it,
      xCm: nextX,
      yCm: nextPegY,
    };
  });
}

/**
 * Remove wall sections that no longer contain any wall modules (compacting bay indices)
 * and realign all attached props. Never removes non-empty sections.
 */
export function compactEmptyWallBays(params: {
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  placedItems: PlacedItem[];
  oldWallBays: WallBaySpec[];
  oldWallModules: WallModule[];
  onlyEmptyIndices?: number[];
}): {
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  placedItems: PlacedItem[];
  removedCount: number;
  removedIndices: number[];
} {
  const {
    wallBays,
    wallModules,
    placedItems,
    oldWallBays,
    oldWallModules,
    onlyEmptyIndices,
  } = params;

  const occupied = new Set(wallModules.map((m) => m.bayIndex));
  const keepIndices: number[] = [];
  const removedIndices: number[] = [];
  wallBays.forEach((_, idx) => {
    const canReclaim =
      !onlyEmptyIndices || onlyEmptyIndices.includes(idx);
    if (!occupied.has(idx) && canReclaim) {
      removedIndices.push(idx);
    } else {
      keepIndices.push(idx);
    }
  });

  if (removedIndices.length === 0) {
    return {
      wallBays,
      wallModules,
      placedItems: realignShelfItemsToBays(
        placedItems,
        wallModules,
        oldWallBays,
        wallBays,
        oldWallModules
      ),
      removedCount: 0,
      removedIndices: [],
    };
  }

  const indexMap = new Map<number, number>();
  keepIndices.forEach((oldIdx, newIdx) => indexMap.set(oldIdx, newIdx));

  const nextBays = keepIndices.map((i) => ({ ...wallBays[i] }));
  const nextModules = wallModules
    .filter((m) => indexMap.has(m.bayIndex))
    .map((m) => ({ ...m, bayIndex: indexMap.get(m.bayIndex)! }));

  const realigned = realignShelfItemsToBays(
    placedItems,
    nextModules,
    oldWallBays,
    nextBays,
    oldWallModules
  );

  return {
    wallBays: nextBays,
    wallModules: nextModules,
    placedItems: realigned,
    removedCount: removedIndices.length,
    removedIndices,
  };
}

/**
 * Find a collision-free 5cm height for placing a module in a specific bay (without widening
 * unless allowed by caller's bay list). Returns null if no valid slot exists in that bay.
 */
export function findAvailableModuleYInBay(params: {
  type: WallModuleType;
  bayIndex: number;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  obstacles: RoomObstacle[];
  placedItems: PlacedItem[];
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  ceilingHeightCm: number;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  preferredY?: number;
  ignoreModuleId?: string;
}): number | null {
  const { type, bayIndex, wallBays, wallModules, ignoreModuleId } = params;
  const bay = wallBays[bayIndex];
  if (!bay) return null;
  if (needs80cmSection(type) && bay.widthCm < 80) return null;

  const preferred =
    params.preferredY ??
    (params.hasDesk ? 145 : 120);
  const snappedPreferred = clampWallModuleYCmForType(preferred, type, {
    hasDesk: params.hasDesk,
    ceilingHeightCm: params.ceilingHeightCm,
    mountMode: params.mountMode,
    pillarHeightCm: params.pillarHeightCm,
  });

  // Build ordered 5cm candidates radiating outward from preferred height
  const candidates: number[] = [];
  for (let radius = 0; radius <= 150; radius += 5) {
    const up = snappedPreferred + radius;
    const down = snappedPreferred - radius;
    if (!candidates.includes(up)) candidates.push(up);
    if (radius > 0 && !candidates.includes(down)) candidates.push(down);
  }

  const others = wallModules.filter((m) => m.id !== ignoreModuleId);
  for (const cy of candidates) {
    const clampedY = clampWallModuleYCmForType(cy, type, {
      hasDesk: params.hasDesk,
      ceilingHeightCm: params.ceilingHeightCm,
      mountMode: params.mountMode,
      pillarHeightCm: params.pillarHeightCm,
    });
    if (clampedY !== cy) continue;

    const candidateMod: WallModule = {
      id: ignoreModuleId ?? "__slot_probe__",
      bayIndex,
      type,
      yCm: clampedY,
      buyPhase: "phase_1",
    };
    const compat = assessWallModuleCompatibility({
      mod: candidateMod,
      wallBays,
      wallModules: [...others, candidateMod],
      mountMode: params.mountMode,
      placedItems: params.placedItems,
      deskLength: params.deskLength,
      hasDesk: params.hasDesk,
    });
    if (compat.status === "incompatible") continue;

    const colReport = detectRoomCollisions({
      obstacles: params.obstacles,
      wallBays,
      wallModules: [...others, candidateMod],
      pillarHeightCm: params.pillarHeightCm,
      mountMode: params.mountMode,
      ceilingHeightCm: params.ceilingHeightCm,
      hasDesk: params.hasDesk,
      deskLength: params.deskLength,
    });
    if (colReport.collidingModuleIds.includes(candidateMod.id)) continue;

    // Check newly added module's horizontal span against uprights? Module sits between uprights by design.
    // Also ensure 27" monitor clearance uses current bay centers.
    const minMonY = getMonitorClearanceMinYCm({
      bayIndex,
      modType: type,
      wallBays,
      placedItems: params.placedItems,
      hasDesk: params.hasDesk,
    });
    if (minMonY > 0 && clampedY < minMonY) continue;

    return clampedY;
  }

  return null;
}
