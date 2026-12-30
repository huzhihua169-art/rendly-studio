import { catalogItemsBySku } from "@/lib/catalog";
import {
  clampModuleYCm,
  computeBayBoundsCm,
  getPillarVerticalSpanCm,
  getWallModuleHalfHeightCm,
  OBSTACLE_TEMPLATES,
  snap5Cm,
} from "@/lib/sandbox";
import type {
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
  WallModuleType,
} from "@/lib/supply-chain";
import type { PlacedItem } from "@/store/useDeskStore";

export type CompatibilityStatus = "confirmed" | "unconfirmed" | "incompatible";

export interface CompatibilityAssessment {
  status: CompatibilityStatus;
  label: string;
  reason: string;
  connectionType: string;
  installationMethod: string;
}

export function assessDeskTopCompatibility(params: {
  deskLength: number;
  deskDepthCm: number;
}): CompatibilityAssessment {
  if (params.deskDepthCm < 65) {
    return {
      status: "unconfirmed",
      label: "Compact Depth",
      reason: `${params.deskDepthCm}cm compact depth gives slimmer walkway clearance.`,
      connectionType: "Under-frame mount",
      installationMethod: "Bolt top onto dual-leg steel frame",
    };
  }
  if (params.deskLength > 180) {
    return {
      status: "confirmed",
      label: "Wide Span",
      reason: `${params.deskLength}cm wide top includes a center beam for rigidity.`,
      connectionType: "Under-frame steel mount",
      installationMethod: "Center support beam + dual legs",
    };
  }
  return {
    status: "confirmed",
    label: "Standard Fit",
    reason:
      "Pre-drilled steel inserts align with Rendly dual-leg frames.",
    connectionType: "Under-frame steel beam mount",
    installationMethod: "Pre-aligned frame bolts",
  };
}

export function assessDeskFrameCompatibility(params: {
  deskDepthCm: number;
}): CompatibilityAssessment {
  if (params.deskDepthCm < 65) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Steel side foot bars (64cm) protrude under a ${params.deskDepthCm}cm shallow desktop.`,
      connectionType: "Welded steel leg frame + cross beam",
      installationMethod: "Floor standing with brass leveling feet",
    };
  }
  return {
    status: "confirmed",
    label: "Confirmed",
    reason:
      "Extruded steel desk frame with integrated rear cable channel and leveling feet.",
    connectionType: "Welded rectangular frame + rear cable beam",
    installationMethod: "Hex bolt assembly + floor leveling pads",
  };
}

/**
 * U-Shelves, Slanted Display Shelves, Steel Pegboards (24"x24" / 31"x24"), and Bottom Rail Bars
 * all ship in both 60cm (24") and 80cm (31") bays. Only legacy 80cm cabinets require 80cm sections.
 */
export function needs80cmSection(type: WallModuleType): boolean {
  return type === "drawer_cabinet" || type === "glass_cabinet";
}

/**
 * Clamp a module's center Y (cm) so its full body sits within the physical upright span,
 * on the 5cm slot grid.
 */
export function clampWallModuleYCmForType(
  yCm: number,
  type: WallModuleType,
  params: {
    hasDesk: boolean;
    ceilingHeightCm: number;
    mountMode: MountMode;
    pillarHeightCm: PillarHeightCm;
  }
): number {
  const halfH = getWallModuleHalfHeightCm(type);
  const span = getPillarVerticalSpanCm(params);
  const rawMin = span.bottomCm + halfH + 2;
  const rawMax = Math.min(
    span.topCm - halfH - 2,
    Math.min(230, params.ceilingHeightCm - 25)
  );
  const minY = Math.max(params.hasDesk ? 105 : 35, Math.ceil(rawMin / 5) * 5);
  const maxY = Math.max(minY, Math.min(Math.floor(rawMax / 5) * 5, rawMax));
  const snapped = snap5Cm(yCm);
  return Math.max(minY, Math.min(maxY, snapped));
}

function getMinSiblingSeparationCm(a: WallModuleType, b: WallModuleType): number {
  const halfA = getWallModuleHalfHeightCm(a);
  const halfB = getWallModuleHalfHeightCm(b);
  return Math.max(20, halfA + halfB + 2);
}

/**
 * Compute the minimum center Y for a candidate module type so its bottom clears any
 * horizontally overlapping 27" display (including monitors raised on a monitor riser).
 */
export function getMonitorClearanceMinYCm(params: {
  bayIndex: number;
  modType: WallModuleType;
  wallBays: WallBaySpec[];
  placedItems: PlacedItem[];
  hasDesk: boolean;
}): number {
  const { bayIndex, modType, wallBays, placedItems, hasDesk } = params;
  if (!hasDesk) return 0;
  const { bays } = computeBayBoundsCm(wallBays);
  const bay = bays[bayIndex];
  if (!bay) return 0;

  const monitors = placedItems.filter(
    (p) =>
      p.skuId === "RND-OWN-MONITOR" &&
      Math.abs(p.xCm - bay.centerCm) < bay.widthCm / 2 + 20
  );
  if (monitors.length === 0) return 0;

  const risers = placedItems.filter(
    (p) => p.skuId === "RND-RSR-120" && (p.mountZone ?? "desktop") !== "shelf"
  );
  let highestTopCm = 0;
  for (const m of monitors) {
    const onRiser =
      (m.mountZone ?? "desktop") !== "shelf" &&
      risers.some(
        (r) => Math.abs(m.xCm - r.xCm) < 58 && Math.abs(m.zCm - r.zCm) < 16
      );
    // Screen top = surfaceY + 27cm (center) + 17.5cm (half screen height)
    const topCm = (onRiser ? 85 : 75) + 44.5;
    highestTopCm = Math.max(highestTopCm, topCm);
  }

  const halfH = getWallModuleHalfHeightCm(modType);
  const physicalMin = Math.ceil(((highestTopCm + 4 + halfH) / 5)) * 5;
  const legacyFloor =
    modType === "drawer_cabinet" || modType === "glass_cabinet" ? 138 : 126;
  return Math.max(legacyFloor, physicalMin);
}

export function assessWallModuleCompatibility(params: {
  mod: WallModule;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  mountMode: MountMode;
  placedItems: PlacedItem[];
  deskLength: number;
  hasDesk?: boolean;
}): CompatibilityAssessment {
  const {
    mod,
    wallBays,
    wallModules,
    mountMode,
    placedItems,
    deskLength,
    hasDesk = true,
  } = params;
  const bay = wallBays[mod.bayIndex];

  const connectionType =
    mod.type === "pegboard"
      ? "Backplate hooks / slotted rail clips"
      : "3mm carbon-steel slotted shelf brackets (1 pair)";
  const installationMethod =
    mountMode === "floor_tension"
      ? "Floor-to-ceiling tension pole (no-drill)"
      : "Wall-anchored slotted aluminum tracks (expansion bolts)";

  if (!bay) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Assigned Section ${mod.bayIndex + 1} does not exist in the current ${wallBays.length}-section wall layout.`,
      connectionType,
      installationMethod,
    };
  }

  if (needs80cmSection(mod.type) && bay.widthCm < 80) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Needs an 80cm section (this module is 80cm wide, Section ${mod.bayIndex + 1} is ${bay.widthCm}cm).`,
      connectionType,
      installationMethod,
    };
  }

  // Check vertical clearance against 27" monitor below (including riser-mounted displays)
  const minClearanceY = getMonitorClearanceMinYCm({
    bayIndex: mod.bayIndex,
    modType: mod.type,
    wallBays,
    placedItems,
    hasDesk,
  });

  if (minClearanceY > 0 && mod.yCm < minClearanceY) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Height ${mod.yCm}cm clips 27" display below (needs >= ${minClearanceY}cm).`,
      connectionType,
      installationMethod,
    };
  }

  // Check vertical overlap against sibling modules in same bay using physical half-heights
  const siblingCollision = wallModules.find(
    (other) =>
      other.id !== mod.id &&
      other.bayIndex === mod.bayIndex &&
      Math.abs(other.yCm - mod.yCm) <
        getMinSiblingSeparationCm(mod.type, other.type)
  );
  if (siblingCollision) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Overlaps another module in Section ${mod.bayIndex + 1} — needs at least ${getMinSiblingSeparationCm(mod.type, siblingCollision.type)}cm spacing.`,
      connectionType,
      installationMethod,
    };
  }

  const totalTrackM = wallBays.reduce((a, b) => a + b.widthCm / 100, 0);

  if (
    totalTrackM * 100 > deskLength + 20 &&
    mountMode === "floor_tension"
  ) {
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason: `Track width (${Math.round(totalTrackM * 100)}cm) extends past ${deskLength}cm desk; check side floor clearance.`,
      connectionType,
      installationMethod,
    };
  }

  if (mountMode === "floor_tension") {
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason:
        "Verify ceiling rigidity and tension clamp torque before loading upper storage bays.",
      connectionType,
      installationMethod,
    };
  }

  if (mod.type === "pegboard") {
    return {
      status: "confirmed",
      label: "Confirmed",
      reason:
        "80×40cm steel pegboard aligns with standard 80cm section uprights.",
      connectionType,
      installationMethod,
    };
  }

  return {
    status: "confirmed",
    label: "Confirmed",
    reason:
      "Standard slotted track module with paired 3mm carbon-steel shelf brackets.",
    connectionType,
    installationMethod,
  };
}

export function assessPlacedItemCompatibility(params: {
  item: PlacedItem;
  deskLength: number;
  deskDepthCm: number;
  wallModules: WallModule[];
}): CompatibilityAssessment {
  const { item, deskLength, deskDepthCm, wallModules } = params;
  const cat = catalogItemsBySku[item.skuId];
  const w = cat?.dimensionsCm.w ?? 20;

  const isPegboardAccessory =
    item.skuId === "RND-HOK-01" ||
    item.skuId === "RND-HK-SMALL" ||
    item.skuId === "RND-BOX-ORG";

  if (isPegboardAccessory) {
    const hasPegboard = wallModules.some((m) => m.type === "pegboard");
    if (!hasPegboard) {
      return {
        status: "incompatible",
        label: "Incompatible",
        reason: "Requires a Pegboard module installed in the wall rack.",
        connectionType: "Pegboard hook / magnetic mount",
        installationMethod: "Snap onto steel pegboard slots",
      };
    }
    return {
      status: "confirmed",
      label: "Confirmed",
      reason:
        "Compatible with Rendly 80×40cm perforated magnetic steel pegboards.",
      connectionType: "Pegboard hook / magnetic mount",
      installationMethod: "Tool-free snap & magnetic hold",
    };
  }

  if (item.mountZone === "shelf") {
    return {
      status: "confirmed",
      label: "Confirmed",
      reason: "Resting flush on wall track shelf / credenza surface.",
      connectionType: "Wall shelf surface placement",
      installationMethod: "Balanced within shelf load rating (25kg/bay)",
    };
  }

  if (Math.abs(item.xCm) + w / 2 > deskLength / 2 + 2) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Horizontal placement overhangs ${deskLength}cm desktop width.`,
      connectionType: "Desktop surface contact",
      installationMethod: "Freestanding placement on timber top",
    };
  }

  if (Math.abs(item.zCm) > deskDepthCm / 2) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Depth offset exceeds ${deskDepthCm}cm desktop depth.`,
      connectionType: "Desktop surface contact",
      installationMethod: "Freestanding placement on timber top",
    };
  }

  if (item.skuId === "RND-RSR-120") {
    return {
      status: "confirmed",
      label: "Confirmed",
      reason:
        "120cm monitor riser fits cleanly across standard desktop spans with steel support feet.",
      connectionType: "Freestanding riser legs on desktop",
      installationMethod: "Bolt steel feet under 120cm timber plank",
    };
  }

  return {
    status: "confirmed",
    label: "Confirmed",
    reason: `Freestanding item verified cleanly within ${deskLength}×${deskDepthCm}cm surface footprint.`,
    connectionType:
      item.skuId === "RND-OWN-MONITOR"
        ? "Freestanding monitor base / riser surface"
        : "Freestanding desktop placement",
    installationMethod: "Place directly on desktop or monitor riser",
  };
}

export interface DragSnapEvaluation {
  valid: boolean;
  kind:
    | "wall_module"
    | "pegboard_accessory"
    | "desktop"
    | "shelf_prop"
    | "obstacle"
    | "base";
  bayIndex: number;
  wallModuleId?: string;
  xCm: number;
  zCm: number;
  yCm: number;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  targetLabel: string;
  reason: string;
}

export function evaluateStageDropTarget(params: {
  skuId: string;
  normX: number;
  normY: number;
  deskLength: number;
  deskDepthCm: number;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  hasDesk?: boolean;
  wallWidthCm?: number;
  ceilingHeightCm?: number;
  placedItems?: PlacedItem[];
}): DragSnapEvaluation {
  const {
    skuId,
    normX,
    normY,
    deskLength,
    deskDepthCm,
    wallBays,
    wallModules,
    hasDesk = true,
    wallWidthCm = 240,
    ceilingHeightCm = 260,
    placedItems = [],
  } = params;

  if (skuId.startsWith("obstacle:")) {
    const obsType = skuId.replace("obstacle:", "");
    const tpl =
      OBSTACLE_TEMPLATES.find((o) => o.type === obsType) ?? OBSTACLE_TEMPLATES[0];
    const xCm = snap5Cm((normX - 0.5) * wallWidthCm);
    const maxOffset = Math.max(20, wallWidthCm / 2 - tpl.defaultWidthCm / 2);
    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, xCm));
    const yCm =
      tpl.type === "door"
        ? 0
        : Math.max(
            0,
            Math.min(
              ceilingHeightCm - tpl.defaultHeightCm,
              snap5Cm((1 - normY) * ceilingHeightCm - tpl.defaultHeightCm / 2)
            )
          );
    return {
      valid: true,
      kind: "obstacle",
      bayIndex: 0,
      xCm: clampedX,
      zCm: -44,
      yCm,
      widthCm: tpl.defaultWidthCm,
      depthCm: 10,
      heightCm: tpl.defaultHeightCm,
      targetLabel: `Place ${tpl.shortLabel} (${clampedX >= 0 ? `+${clampedX}` : clampedX}cm)`,
      reason: `Architectural opening checks live collision against pillars, shelves, and desk.`,
    };
  }

  const cat = catalogItemsBySku[skuId];
  const dims = cat?.dimensionsCm ?? { w: 20, d: 20, h: 16 };

  if (
    cat?.category === "desk_top" ||
    cat?.category === "desk_frame" ||
    cat?.category === "pillar"
  ) {
    return {
      valid: true,
      kind: "base",
      bayIndex: 0,
      xCm: 0,
      zCm: 0,
      yCm: 75,
      widthCm: dims.w,
      depthCm: dims.d,
      heightCm: dims.h,
      targetLabel: `Select ${cat.editorialLabel}`,
      reason: "Applies structural preset or opens base properties",
    };
  }

  const isWallMod =
    cat?.category === "overhead_shelf" ||
    cat?.category === "u_shelf" ||
    cat?.category === "slanted_shelf" ||
    cat?.category === "rail_bar" ||
    cat?.category === "cabinet_drawer" ||
    cat?.category === "cabinet_glass" ||
    cat?.category === "pegboard";

  if (isWallMod && cat) {
    if (wallBays.length === 0) {
      return {
        valid: false,
        kind: "wall_module",
        bayIndex: 0,
        xCm: 0,
        zCm: -40,
        yCm: 150,
        widthCm: dims.w,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: "No Sections · Click + Add Section",
        reason: "Add at least one 60cm/80cm wall section first.",
      };
    }

    const bayIndex = Math.min(
      wallBays.length - 1,
      Math.max(0, Math.floor(normX * wallBays.length))
    );
    const bay = wallBays[bayIndex];
    const { bays } = computeBayBoundsCm(wallBays);
    const bayCenterXCm = bays[bayIndex]?.centerCm ?? 0;
    const modType: WallModuleType =
      cat.category === "overhead_shelf" || cat.category === "u_shelf"
        ? "shelf"
        : cat.category === "slanted_shelf"
          ? "slanted_shelf"
          : cat.category === "rail_bar"
            ? "rail_bar"
            : cat.category === "cabinet_drawer"
              ? "drawer_cabinet"
              : cat.category === "cabinet_glass"
                ? "glass_cabinet"
                : "pegboard";

    if (needs80cmSection(modType) && bay.widthCm < 80) {
      return {
        valid: false,
        kind: "wall_module",
        bayIndex,
        xCm: Math.round(bayCenterXCm),
        zCm: -42,
        yCm: 150,
        widthCm: 80,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: `Needs 80cm · Section ${bayIndex + 1}`,
        reason: "Needs an 80cm section",
      };
    }

    // 5cm vertical magnetic snap with physical sibling & monitor clearance
    const rawYCm = clampModuleYCm(Math.round((1 - normY) * ceilingHeightCm), {
      hasDesk,
      ceilingHeightCm,
    });
    const candidates = Array.from(
      new Set([rawYCm, 145, 185, 175, 120, 165, 200, 55, 90])
    );
    const yCm =
      candidates.find((cy) => {
        const check = assessWallModuleCompatibility({
          mod: {
            id: "__drop_check__",
            bayIndex,
            type: modType,
            yCm: cy,
          },
          wallBays,
          wallModules,
          mountMode: "wall_track",
          placedItems,
          deskLength,
          hasDesk,
        });
        return check.status !== "incompatible";
      }) ?? rawYCm;

    const finalCheck = assessWallModuleCompatibility({
      mod: { id: "__drop_check__", bayIndex, type: modType, yCm },
      wallBays,
      wallModules,
      mountMode: "wall_track",
      placedItems,
      deskLength,
      hasDesk,
    });
    if (finalCheck.status === "incompatible") {
      return {
        valid: false,
        kind: "wall_module",
        bayIndex,
        xCm: Math.round(bayCenterXCm),
        zCm: -30,
        yCm,
        widthCm: bay.widthCm,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: finalCheck.reason.split(" (")[0],
        reason: finalCheck.reason.split(" (")[0],
      };
    }

    return {
      valid: true,
      kind: "wall_module",
      bayIndex,
      xCm: Math.round(bayCenterXCm),
      zCm: -30,
      yCm,
      widthCm: bay.widthCm,
      depthCm: dims.d,
      heightCm: dims.h,
      targetLabel: `Snap to Section ${bayIndex + 1} · ${yCm}cm`,
      reason: `Attaches on 5cm rail increment inside Section ${bayIndex + 1} (${bay.widthCm}cm).`,
    };
  }

  const isPegboardAcc =
    skuId === "RND-HOK-01" || skuId === "RND-HK-SMALL" || skuId === "RND-BOX-ORG";

  if (isPegboardAcc) {
    const pegMod = wallModules.find((m) => m.type === "pegboard");
    if (!pegMod || !wallBays[pegMod.bayIndex]) {
      return {
        valid: false,
        kind: "pegboard_accessory",
        bayIndex: 0,
        xCm: 0,
        zCm: -36,
        yCm: 145,
        widthCm: dims.w,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: "Incompatible · Needs Pegboard",
        reason: "Requires an 80×40cm Pegboard installed in wall tracks.",
      };
    }
    const { bays } = computeBayBoundsCm(wallBays);
    const pegX = bays[pegMod.bayIndex]?.centerCm ?? 0;
    return {
      valid: true,
      kind: "pegboard_accessory",
      bayIndex: pegMod.bayIndex,
      xCm: Math.round(pegX),
      zCm: -34,
      yCm: pegMod.yCm,
      widthCm: dims.w,
      depthCm: dims.d,
      heightCm: dims.h,
      targetLabel: `Snap to Pegboard (Section ${pegMod.bayIndex + 1})`,
      reason: "Snaps onto steel pegboard hole matrix.",
    };
  }

  // Shelf surface placement (when dragged high or when desk is disabled)
  const shelfHosts = wallModules.filter(
    (m) => m.type === "shelf" || m.type === "drawer_cabinet"
  );
  if ((!hasDesk || normY < 0.56) && shelfHosts.length > 0 && wallBays.length > 0) {
    const { bays } = computeBayBoundsCm(wallBays);
    const pointerXCm = (normX - 0.5) * wallWidthCm;
    const pointerYCm = (1 - normY) * ceilingHeightCm;
    let bestMod = shelfHosts[0];
    let bestDist = Infinity;
    for (const m of shelfHosts) {
      const b = bays[m.bayIndex];
      if (!b) continue;
      const dist = Math.hypot(pointerXCm - b.centerCm, pointerYCm - m.yCm);
      if (dist < bestDist) {
        bestDist = dist;
        bestMod = m;
      }
    }
    const hostBay = bays[bestMod.bayIndex];
    if (hostBay) {
      const snappedX = snap5Cm(
        Math.max(
          hostBay.leftCm + 14,
          Math.min(hostBay.rightCm - 14, pointerXCm)
        )
      );
      const surfaceY =
        bestMod.type === "drawer_cabinet" ? bestMod.yCm + 15 : bestMod.yCm;
      return {
        valid: true,
        kind: "shelf_prop",
        bayIndex: bestMod.bayIndex,
        wallModuleId: bestMod.id,
        xCm: snappedX,
        zCm: -30,
        yCm: surfaceY,
        widthCm: dims.w,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: `Snap to Section ${bestMod.bayIndex + 1} Shelf (${surfaceY}cm)`,
        reason: `Places ${cat?.shortName ?? "prop"} cleanly onto Section ${bestMod.bayIndex + 1} shelf.`,
      };
    }
  }

  if (!hasDesk) {
    return {
      valid: false,
      kind: "shelf_prop",
      bayIndex: 0,
      xCm: 0,
      zCm: -30,
      yCm: 110,
      widthCm: dims.w,
      depthCm: dims.d,
      heightCm: dims.h,
      targetLabel: "Needs a Shelf or Desk",
      reason: "Enable a desk or add a wall shelf first to place props.",
    };
  }

  // Desktop freestanding placement with 5cm snap
  const rawXCm = snap5Cm((normX - 0.5) * (deskLength + 34));
  const rawZCm =
    cat?.category === "monitor_riser" || cat?.category === "monitor_display"
      ? -15
      : snap5Cm(
          Math.max(
            -deskDepthCm * 0.34,
            Math.min(deskDepthCm * 0.34, (normY - 0.6) * 40)
          )
        );
  const halfSpan = deskLength / 2;
  const itemHalfW = dims.w / 2;
  const valid = Math.abs(rawXCm) + Math.min(itemHalfW, 18) <= halfSpan + 2;
  const snappedX = snap5Cm(
    Math.max(
      -Math.round(halfSpan - Math.min(itemHalfW, 14)),
      Math.min(Math.round(halfSpan - Math.min(itemHalfW, 14)), rawXCm)
    )
  );

  return {
    valid,
    kind: "desktop",
    bayIndex: 0,
    xCm: valid ? snappedX : rawXCm,
    zCm: rawZCm,
    yCm: 75,
    widthCm: dims.w,
    depthCm: dims.d,
    heightCm: dims.h,
    targetLabel: valid
      ? `Snap to Desktop (${snappedX >= 0 ? `+${snappedX}` : snappedX}cm)`
      : `Incompatible · Overhangs ${deskLength}cm Top`,
    reason: valid
      ? `Snaps in 5cm increments onto ${deskLength}×${deskDepthCm}cm desktop.`
      : `Position exceeds ${deskLength}cm desktop width boundary.`,
  };
}
