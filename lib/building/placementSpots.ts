import * as THREE from "three";
import { catalogItemsBySku } from "@/lib/catalog";
import { computeBayBoundsCm, getHostSurfaceYCm, snap5Cm } from "@/lib/sandbox";
import {
  BACK_WALL_Z_M,
  DESK_HEIGHT_M,
  DESK_Z_M,
  WALL_MODULE_PLANE_Z_M,
  evaluateRayDrag3D,
  getWallModuleTypeFromSku,
  isPegboardAccessorySku,
  type DragSession3D,
  type SnapEngineInputState,
} from "@/lib/building/snapEngine3D";
import type { WallModuleType } from "@/lib/supply-chain";

export interface PlacementSpot {
  id: string;
  kind: "wall_slot" | "add_column" | "surface" | "pegboard";
  label: string;
  subLabel?: string;
  /** World-space position (meters) where the glowing "+" badge floats. */
  position: [number, number, number];
  /** Ready-to-commit placing_new session (validated by the real snap engine). */
  session: DragSession3D;
}

const PREFERRED_MOD_HEIGHTS = [
  145, 185, 125, 165, 195, 115, 175, 135, 155, 105, 205, 95, 85, 75, 65, 55, 45, 35,
];

function rayOnVerticalPlane(xCm: number, yCm: number, planeZM: number): THREE.Ray {
  return new THREE.Ray(
    new THREE.Vector3(xCm / 100, yCm / 100, planeZM + 1.5),
    new THREE.Vector3(0, 0, -1)
  );
}

/**
 * Ray starting 8cm above the target surface and 8cm in front of it, aimed straight
 * at the target point. Because Y descends monotonically from surfaceY+8cm to surfaceY
 * and every higher shelf above a surface is at least 20cm above it, the ray reaches
 * the intended horizontal surface before any other horizontal plane.
 */
function rayOntoSurface(
  worldXCm: number,
  surfaceYM: number,
  worldZM: number
): THREE.Ray {
  const origin = new THREE.Vector3(
    worldXCm / 100,
    surfaceYM + 0.08,
    worldZM + 0.08
  );
  const target = new THREE.Vector3(worldXCm / 100, surfaceYM, worldZM);
  return new THREE.Ray(origin, target.sub(origin).normalize());
}

export function computePlacementSpots(
  skuId: string,
  state: SnapEngineInputState
): PlacementSpot[] {
  const cat = catalogItemsBySku[skuId];
  if (!cat) return [];

  // ---------- 1. Wall modules: valid slots per section + left/right + Add Column ----------
  const modType = getWallModuleTypeFromSku(skuId);
  if (modType) {
    return computeWallModuleSpots(skuId, modType, state);
  }

  // ---------- 2. Desk Top card when no desk exists yet ----------
  if (cat.category === "desk_top" || cat.category === "desk_frame") {
    const s = evaluateRayDrag3D({
      ray: new THREE.Ray(
        new THREE.Vector3(0, 1.6, 2.6),
        new THREE.Vector3(0, -0.75, DESK_Z_M - 2.6).normalize()
      ),
      mode: "placing_new",
      sourceSkuId: skuId,
      state,
    });
    if (!s.isValid) return [];
    return [
      {
        id: "desk-place",
        kind: "surface",
        label: "Place Desk",
        position: [s.snappedXCm / 100, 0.12, DESK_Z_M + 0.05],
        session: s,
      },
    ];
  }

  // ---------- 3. Pegboard accessories ----------
  if (isPegboardAccessorySku(skuId)) {
    return computePegboardAccessorySpots(skuId, state);
  }

  // ---------- 4. Free surface props (desktop / riser / shelf / cabinet top / floor) ----------
  return computeSurfacePropSpots(skuId, state);
}

function computeWallModuleSpots(
  skuId: string,
  modType: WallModuleType,
  state: SnapEngineInputState
): PlacementSpot[] {
  const spots: PlacementSpot[] = [];
  const bounds = computeBayBoundsCm(state.wallBays);

  const probeAt = (xCm: number, yCm: number): DragSession3D =>
    evaluateRayDrag3D({
      ray: rayOnVerticalPlane(xCm, yCm, WALL_MODULE_PLANE_Z_M),
      mode: "placing_new",
      sourceSkuId: skuId,
      state,
    });

  // Empty wall: offer a single start-column "+" at center
  if (state.wallBays.length === 0) {
    for (const y of PREFERRED_MOD_HEIGHTS) {
      const s = probeAt(0, y);
      if (s.isValid && s.snappedYCm !== null) {
        spots.push({
          id: "start-col",
          kind: "add_column",
          label: "Start Column",
          subLabel: `${s.snappedWidthCm}cm`,
          position: [0, s.snappedYCm / 100, WALL_MODULE_PLANE_Z_M + 0.05],
          session: s,
        });
        return spots;
      }
    }
    return spots;
  }

  // Inner legal slots in each existing section (no widening forced on user)
  const perBayMax = 3;
  for (const bay of bounds.bays) {
    const chosenYs: number[] = [];
    for (const y of PREFERRED_MOD_HEIGHTS) {
      if (chosenYs.length >= perBayMax) break;
      if (chosenYs.some((cy) => Math.abs(cy - y) < 28)) continue;
      const s = probeAt(bay.centerCm, y);
      if (
        !s.isValid ||
        s.willAutoExtendBay !== null ||
        s.willWidenBayIndex !== null ||
        s.snappedBayIndex !== bay.index ||
        s.snappedYCm === null
      ) {
        continue;
      }
      if (chosenYs.some((cy) => Math.abs(cy - s.snappedYCm!) < 28)) continue;
      chosenYs.push(s.snappedYCm);
      const zFront =
        modType === "pegboard"
          ? BACK_WALL_Z_M + 0.055
          : WALL_MODULE_PLANE_Z_M + 0.04;
      spots.push({
        id: `bay-${bay.index}-${s.snappedYCm}`,
        kind: "wall_slot",
        label: `Section ${bay.index + 1} · ${s.snappedYCm}cm`,
        position: [
          bay.centerCm / 100,
          s.snappedYCm / 100,
          zFront,
        ],
        session: s,
      });
    }
  }

  // Left & right "+ Add Column" spots (auto-extend column width + new upright)
  const addSides: Array<{ side: "left" | "right"; probeX: number }> = [
    { side: "left", probeX: bounds.startXCm - 35 },
    { side: "right", probeX: bounds.endXCm + 35 },
  ];

  for (const { side, probeX } of addSides) {
    const addHeights = [
      state.hasDesk ? 145 : 120,
      165,
      125,
      185,
      115,
      175,
      135,
      95,
      155,
      105,
    ];
    for (const y of addHeights) {
      const s = probeAt(probeX, y);
      if (!s.isValid || s.willAutoExtendBay !== side || s.snappedYCm === null) {
        continue;
      }
      const candBays = s.candidateWallBays ?? state.wallBays;
      const candBounds = computeBayBoundsCm(candBays);
      const newBay =
        side === "left"
          ? candBounds.bays[0]
          : candBounds.bays[candBounds.bays.length - 1];
      const colW = newBay?.widthCm ?? (s.snappedWidthCm === 60 ? 60 : 80);
      const centerX = newBay?.centerCm ?? probeX;
      spots.push({
        id: `add-col-${side}`,
        kind: "add_column",
        label: "Add Column",
        subLabel: `${colW}cm`,
        position: [
          centerX / 100,
          s.snappedYCm / 100,
          WALL_MODULE_PLANE_Z_M + 0.05,
        ],
        session: s,
      });
      break;
    }
  }

  return spots;
}

function computePegboardAccessorySpots(
  skuId: string,
  state: SnapEngineInputState
): PlacementSpot[] {
  const spots: PlacementSpot[] = [];
  const { bays } = computeBayBoundsCm(state.wallBays);
  const pegMods = state.wallModules.filter((m) => m.type === "pegboard");
  const planeZM = BACK_WALL_Z_M + 0.04;

  const offsetsX = [-25, 0, 25, -15, 15, -5, 5, -30, 30];
  const offsetsY = [-10, 5, -15, 10];

  for (const pm of pegMods) {
    const bay = bays[pm.bayIndex];
    if (!bay) continue;
    const accepted: Array<{ x: number; y: number }> = [];

    for (const dy of offsetsY) {
      for (const dx of offsetsX) {
        if (accepted.length >= 6) break;
        const s = evaluateRayDrag3D({
          ray: rayOnVerticalPlane(bay.centerCm + dx, pm.yCm + dy, planeZM),
          mode: "placing_new",
          sourceSkuId: skuId,
          state,
        });
        if (!s.isValid || s.targetKind !== "pegboard_accessory" || s.snappedYCm === null) {
          continue;
        }
        if (
          accepted.some(
            (a) =>
              Math.hypot(a.x - s.snappedXCm, a.y - (s.snappedYCm ?? 0)) < 16
          )
        ) {
          continue;
        }
        accepted.push({ x: s.snappedXCm, y: s.snappedYCm });
        spots.push({
          id: `peg-${pm.id}-${s.snappedXCm}-${s.snappedYCm}`,
          kind: "pegboard",
          label: `Pegboard · S${pm.bayIndex + 1}`,
          position: [
            s.snappedXCm / 100,
            s.snappedYCm / 100 + 0.025,
            BACK_WALL_Z_M + 0.085,
          ],
          session: s,
        });
      }
    }
  }

  return spots.slice(0, 14);
}

function computeSurfacePropSpots(
  skuId: string,
  state: SnapEngineInputState
): PlacementSpot[] {
  const cat = catalogItemsBySku[skuId]!;
  const dims = cat.dimensionsCm;
  const halfItemW = (dims.w ?? 20) / 2;
  const spots: PlacementSpot[] = [];
  const bounds = computeBayBoundsCm(state.wallBays);

  const pushSurfaceSpot = (s: DragSession3D, label: string) => {
    if (!s.isValid || s.snappedYCm === null) return;
    const zone = s.mountZone;
    if (zone !== "shelf" && zone !== "desktop" && zone !== "floor") return;

    // Dedupe against already-accepted spots at same mount plane
    const dup = spots.some((sp) => {
      if (sp.session.mountZone !== zone) return false;
      if (zone === "shelf" && sp.session.hostWallModuleId !== s.hostWallModuleId) {
        return false;
      }
      const dx = sp.session.snappedXCm - s.snappedXCm;
      const dz = sp.session.snappedZCm - s.snappedZCm;
      const dy = (sp.session.snappedYCm ?? 0) - s.snappedYCm!;
      return Math.hypot(dx, dz * 0.8, dy) < 19;
    });
    if (dup) return;

    let pos: [number, number, number];
    if (zone === "shelf") {
      const host = s.hostWallModuleId
        ? state.wallModules.find((m) => m.id === s.hostWallModuleId)
        : undefined;
      const depthM =
        host?.type === "drawer_cabinet"
          ? 0.31
          : host?.type === "shelf" && host.depthCm === 20
            ? 0.2
            : 0.29;
      pos = [
        s.snappedXCm / 100,
        s.snappedYCm / 100 + 0.055,
        BACK_WALL_Z_M + 0.022 + depthM / 2,
      ];
    } else if (zone === "floor") {
      pos = [s.snappedXCm / 100, 0.06, DESK_Z_M + s.snappedZCm / 100];
    } else {
      pos = [
        (state.deskOffsetXCm + s.snappedXCm) / 100,
        s.snappedYCm / 100 + 0.06,
        DESK_Z_M + s.snappedZCm / 100,
      ];
    }

    spots.push({
      id: `surf-${zone}-${s.hostWallModuleId ?? "base"}-${s.snappedXCm}-${s.snappedYCm}-${s.snappedZCm}`,
      kind: "surface",
      label,
      position: pos,
      session: s,
    });
  };

  // A. Desktop spots (up to 3 well-spaced slots)
  if (state.hasDesk) {
    const halfSpan = state.deskLength / 2;
    const minLocalX = -halfSpan + halfItemW + 3;
    const maxLocalX = halfSpan - halfItemW - 3;
    const targetLocalZ = skuId === "RND-RSR-120" ? -15 : 4;
    const worldZM = DESK_Z_M + targetLocalZ / 100;
    const fracOffsets = [-0.66, 0, 0.66, -0.34, 0.34, -0.88, 0.88];

    let desktopCount = 0;
    for (const f of fracOffsets) {
      if (desktopCount >= 3) break;
      if (maxLocalX <= minLocalX) continue;
      const rawLocalX = Math.max(
        minLocalX,
        Math.min(maxLocalX, snap5Cm(f * halfSpan))
      );
      const s = evaluateRayDrag3D({
        ray: rayOntoSurface(state.deskOffsetXCm + rawLocalX, DESK_HEIGHT_M, worldZM),
        mode: "placing_new",
        sourceSkuId: skuId,
        state,
      });
      if (!s.isValid || s.mountZone !== "desktop") continue;
      const before = spots.length;
      pushSurfaceSpot(s, s.targetLabel ?? "Place on Desktop");
      if (spots.length > before) desktopCount += 1;
    }
  }

  // B. Shelf & low cabinet top spots (up to 2 per host, max 8 total)
  const shelfHosts = state.wallModules
    .filter(
      (m) =>
        m.type === "shelf" ||
        m.type === "drawer_cabinet" ||
        m.type === "glass_cabinet"
    )
    .sort(
      (a, b) =>
        Math.abs(getHostSurfaceYCm(a) - (state.hasDesk ? 145 : 120)) -
        Math.abs(getHostSurfaceYCm(b) - (state.hasDesk ? 145 : 120))
    );

  let shelfSpotTotal = 0;
  for (const host of shelfHosts) {
    if (shelfSpotTotal >= 8) break;
    const bay = bounds.bays[host.bayIndex];
    if (!bay) continue;
    const surfYCm = getHostSurfaceYCm(host);
    const depthM =
      host.type === "drawer_cabinet"
        ? 0.31
        : host.type === "glass_cabinet"
          ? 0.29
          : 0.29;
    const endZM = BACK_WALL_Z_M + 0.022 + depthM / 2;
    const localMargin = Math.max(halfItemW + 3, 8);
    const minX = bay.leftCm + localMargin;
    const maxX = bay.rightCm - localMargin;
    if (maxX < minX) continue;

    const relOffsets = [0, -18, 18, -30, 30, -8, 8];
    let hostCount = 0;
    for (const off of relOffsets) {
      if (hostCount >= 2 || shelfSpotTotal >= 8) break;
      const cx = snap5Cm(Math.max(minX, Math.min(maxX, bay.centerCm + off)));
      const s = evaluateRayDrag3D({
        ray: rayOntoSurface(cx, surfYCm / 100, endZM),
        mode: "placing_new",
        sourceSkuId: skuId,
        state,
      });
      if (
        !s.isValid ||
        s.mountZone !== "shelf" ||
        s.hostWallModuleId !== host.id ||
        s.snappedYCm === null ||
        Math.abs(s.snappedYCm - surfYCm) > 1
      ) {
        continue;
      }
      const before = spots.length;
      const name =
        host.type === "drawer_cabinet"
          ? "Drawer Cabinet Top"
          : host.type === "glass_cabinet"
            ? "Glass Cabinet Top"
            : `Section ${host.bayIndex + 1} Shelf`;
      pushSurfaceSpot(s, `Place on ${name}`);
      if (spots.length > before) {
        hostCount += 1;
        shelfSpotTotal += 1;
      }
    }
  }

  // C. Floor spots (up to 4 spread along front floor + sides beside desk)
  const minFloorX = -state.wallWidthCm / 2 + halfItemW + 4;
  const maxFloorX = state.wallWidthCm / 2 - halfItemW - 4;
  const floorXsRaw = [-25, 10, 45, -60, 80, -95, 110, -120, 0];
  const floorZsM = [0.46, -0.38]; // front of desk, then flush along baseboard beside desk
  let floorCount = 0;
  for (const zM of floorZsM) {
    for (const fx of floorXsRaw) {
      if (floorCount >= 4) break;
      if (fx < minFloorX || fx > maxFloorX) continue;
      const cx = snap5Cm(fx);
      const s = evaluateRayDrag3D({
        ray: rayOntoSurface(cx, 0.007, zM),
        mode: "placing_new",
        sourceSkuId: skuId,
        state,
      });
      if (
        !s.isValid ||
        s.mountZone !== "floor" ||
        s.snappedYCm !== 0
      ) {
        continue;
      }
      const before = spots.length;
      pushSurfaceSpot(s, "Place on Floor");
      if (spots.length > before) floorCount += 1;
    }
  }

  return spots;
}
