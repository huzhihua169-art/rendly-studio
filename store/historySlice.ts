import type { RoomObstacle } from "@/lib/sandbox";
import type {
  DeskSpanCm,
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
} from "@/lib/supply-chain";
import type { PlacedItem, SelectedTarget } from "@/store/useDeskStore";
import type {
  BuyPhase,
  MetalFinishId,
  RoomSetupId,
  WoodFinishId,
} from "@/types/catalog";

export const MAX_HISTORY_STEPS = 30;

export interface StructuralSnapshot {
  roomSetupId: RoomSetupId;
  activeCreatorPresetId: string;
  wallWidthCm: number;
  ceilingHeightCm: number;
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskDepthCm: number;
  deskOffsetXCm: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  deskPhase: BuyPhase;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  obstacles: RoomObstacle[];
  placedItems: PlacedItem[];
}

export function captureStructuralSnapshot(
  s: StructuralSnapshot
): StructuralSnapshot {
  return {
    roomSetupId: s.roomSetupId,
    activeCreatorPresetId: s.activeCreatorPresetId,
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
    wallBays: s.wallBays.map((b) => ({ ...b })),
    wallModules: s.wallModules.map((m) => ({ ...m })),
    obstacles: s.obstacles.map((o) => ({ ...o })),
    placedItems: s.placedItems.map((p) => ({ ...p })),
  };
}

export function pushSnapshotToHistory(
  past: StructuralSnapshot[],
  current: StructuralSnapshot
): StructuralSnapshot[] {
  const cloned = captureStructuralSnapshot(current);
  const next = [...past, cloned];
  if (next.length > MAX_HISTORY_STEPS) {
    return next.slice(next.length - MAX_HISTORY_STEPS);
  }
  return next;
}

export function sanitizeSelectedTarget(
  target: SelectedTarget,
  snap: StructuralSnapshot
): SelectedTarget {
  if (!target) return null;
  if (target.type === "wall_module") {
    return snap.wallModules.some((m) => m.id === target.moduleId)
      ? target
      : null;
  }
  if (target.type === "instance") {
    return snap.placedItems.some((p) => p.instanceId === target.instanceId)
      ? target
      : null;
  }
  if (target.type === "obstacle") {
    return snap.obstacles.some((o) => o.id === target.obstacleId)
      ? target
      : null;
  }
  if (
    (target.type === "desk_top" || target.type === "desk_frame") &&
    !snap.hasDesk
  ) {
    return null;
  }
  return target;
}
