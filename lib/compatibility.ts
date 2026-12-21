import { catalogItemsBySku } from "@/lib/catalog";
import type { MountMode, WallBaySpec, WallModule } from "@/lib/supply-chain";
import type { PlacedItem } from "@/store/useDeskStore";

export type CompatibilityStatus = "confirmed" | "unconfirmed" | "incompatible";

export interface CompatibilityAssessment {
  status: CompatibilityStatus;
  label: "Confirmed" | "Unconfirmed" | "Incompatible";
  reason: string;
  connectionType: string;
  installationMethod: string;
}

export function assessDeskTopCompatibility(params: {
  deskLength: number;
  deskDepthCm: number;
}): CompatibilityAssessment {
  if (params.deskDepthCm !== 76) {
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason: `Custom depth (${params.deskDepthCm}cm) is outside the 76cm reference spec; verify board cut & frame bar length.`,
      connectionType: "Under-frame M6 threaded inserts",
      installationMethod: "Bolt top onto dual-leg steel frame",
    };
  }
  if (params.deskLength > 180) {
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason: `Long-span ${params.deskLength}cm top is a custom specification; confirm packaging & mid-span support with factory.`,
      connectionType: "Under-frame M6 threaded inserts",
      installationMethod: "Two-person lift + center cable beam bolt-down",
    };
  }
  return {
    status: "unconfirmed",
    label: "Unconfirmed",
    reason:
      "Matches Luchuang listing width; detailed SKU thickness & hole template pending supplier confirmation.",
    connectionType: "Under-frame steel beam mount",
    installationMethod: "Self-tapping / M6 bolts into leg top plates",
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
    status: "unconfirmed",
    label: "Unconfirmed",
    reason:
      "Luchuang extruded steel desk frame; cross-beam bolt pattern & detail wholesale price pending confirmation.",
    connectionType: "Welded rectangular frame + rear cable beam",
    installationMethod: "Hex bolt assembly + floor leveling pads",
  };
}

export function assessWallModuleCompatibility(params: {
  mod: WallModule;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  mountMode: MountMode;
  placedItems: PlacedItem[];
  deskLength: number;
}): CompatibilityAssessment {
  const { mod, wallBays, wallModules, mountMode, placedItems, deskLength } =
    params;
  const bay = wallBays[mod.bayIndex];

  const connectionType =
    mod.type === "pegboard"
      ? "Backplate hooks / slotted rail clips"
      : "3mm carbon-steel slotted shelf brackets (1 pair)";
  const installationMethod =
    mountMode === "floor_tension"
      ? "Floor-to-ceiling tension pole (no-drill)"
      : "Wall-anchored LC-261203 slotted tracks (expansion bolts)";

  if (!bay) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Assigned Bay ${mod.bayIndex + 1} does not exist in the current ${wallBays.length}-bay track layout.`,
      connectionType,
      installationMethod,
    };
  }

  if (mod.type === "pegboard" && bay.widthCm < 80) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `80×40cm steel pegboard exceeds ${bay.widthCm}cm bay span.`,
      connectionType,
      installationMethod,
    };
  }

  // Check vertical clearance against 27" monitor below
  const totalTrackM = wallBays.reduce((a, b) => a + b.widthCm / 100, 0);
  let bayCenterXCm = -totalTrackM * 50;
  for (let i = 0; i <= mod.bayIndex; i += 1) {
    const bw = wallBays[i].widthCm;
    bayCenterXCm += i < mod.bayIndex ? bw : bw / 2;
  }
  const hasMonitorOverlap = placedItems.some(
    (p) =>
      p.skuId === "RND-OWN-MONITOR" &&
      Math.abs(p.xCm - bayCenterXCm) < bay.widthCm / 2 + 20
  );
  const minClearanceY =
    mod.type === "drawer_cabinet" || mod.type === "glass_cabinet" ? 138 : 126;

  if (hasMonitorOverlap && mod.yCm < minClearanceY) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Height ${mod.yCm}cm clips 27" display below (needs >= ${minClearanceY}cm).`,
      connectionType,
      installationMethod,
    };
  }

  // Check vertical overlap against sibling modules in same bay
  const minGap = mod.type === "shelf" ? 20 : 28;
  const siblingCollision = wallModules.find(
    (other) =>
      other.id !== mod.id &&
      other.bayIndex === mod.bayIndex &&
      Math.abs(other.yCm - mod.yCm) <
        (other.type === "shelf" && mod.type === "shelf" ? 20 : minGap)
  );
  if (siblingCollision) {
    return {
      status: "incompatible",
      label: "Incompatible",
      reason: `Overlaps adjacent module in Bay ${mod.bayIndex + 1} (needs vertical separation >= ${minGap}cm).`,
      connectionType,
      installationMethod,
    };
  }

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
        "Floor tension pole load capacity & clamp hardware require confirmation on Luchuang detail page.",
      connectionType,
      installationMethod,
    };
  }

  if (mod.type === "pegboard") {
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason:
        "Cross-factory interface: Jijianhui steel pegboard vs Luchuang slotted track pitch is not yet factory-verified.",
      connectionType,
      installationMethod,
    };
  }

  return {
    status: "unconfirmed",
    label: "Unconfirmed",
    reason:
      "Luchuang LC-261203 track series; exact slot pitch tolerance & 3mm bracket load test pending supplier confirmation.",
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
        installationMethod: "Snap onto Jijianhui steel pegboard slots",
      };
    }
    return {
      status: "unconfirmed",
      label: "Unconfirmed",
      reason:
        "Jijianhui pegboard hardware (JJ2432); slot pitch compatibility with shelf brackets pending sample check.",
      connectionType: "Pegboard hook / magnetic mount",
      installationMethod: "Tool-free snap & magnetic hold",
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
      status: "unconfirmed",
      label: "Unconfirmed",
      reason:
        "Modified from Luchuang flat board SKU; riser foot-bracket height & load limit pending confirmation.",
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
  kind: "wall_module" | "pegboard_accessory" | "desktop" | "base";
  bayIndex: number;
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
}): DragSnapEvaluation {
  const {
    skuId,
    normX,
    normY,
    deskLength,
    deskDepthCm,
    wallBays,
    wallModules,
  } = params;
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
        targetLabel: "Blocked · No wall bays",
        reason: "Enable Wall Track bays in configuration panel first.",
      };
    }

    const bayIndex = Math.min(
      wallBays.length - 1,
      Math.max(0, Math.floor(normX * wallBays.length))
    );
    const bay = wallBays[bayIndex];
    const totalTrackCm = wallBays.reduce((a, b) => a + b.widthCm, 0);
    let bayCenterXCm = -totalTrackCm / 2;
    for (let i = 0; i <= bayIndex; i += 1) {
      bayCenterXCm += i < bayIndex ? wallBays[i].widthCm : wallBays[i].widthCm / 2;
    }

    // Choose non-overlapping vertical slot height within target bay
    const desiredY = Math.round(186 - normY * 52);
    const occupiedYs = wallModules
      .filter((m) => m.bayIndex === bayIndex)
      .map((m) => m.yCm);
    const candidates = [desiredY, 174, 146, 186, 136, 160];
    const yCm =
      candidates.find((cy) => occupiedYs.every((oy) => Math.abs(oy - cy) >= 24)) ??
      Math.max(134, Math.min(188, desiredY));

    if (cat.category === "pegboard" && bay.widthCm < 80) {
      return {
        valid: false,
        kind: "wall_module",
        bayIndex,
        xCm: Math.round(bayCenterXCm),
        zCm: -42,
        yCm,
        widthCm: 80,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: `Incompatible · Bay ${bayIndex + 1} (${bay.widthCm}cm)`,
        reason: `80×40cm pegboard exceeds Bay ${bayIndex + 1} (${bay.widthCm}cm span).`,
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
      targetLabel: `Snap to Bay ${bayIndex + 1} (${bay.widthCm}cm)`,
      reason: `Attaches cleanly inside Bay ${bayIndex + 1} slotted rails.`,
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
        yCm: 146,
        widthCm: dims.w,
        depthCm: dims.d,
        heightCm: dims.h,
        targetLabel: "Incompatible · Needs Pegboard",
        reason: "Requires an 80×40cm Pegboard installed in wall tracks.",
      };
    }
    const totalTrackCm = wallBays.reduce((a, b) => a + b.widthCm, 0);
    let pegX = -totalTrackCm / 2;
    for (let i = 0; i <= pegMod.bayIndex; i += 1) {
      pegX +=
        i < pegMod.bayIndex ? wallBays[i].widthCm : wallBays[i].widthCm / 2;
    }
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
      targetLabel: `Snap to Pegboard (Bay ${pegMod.bayIndex + 1})`,
      reason: "Snaps onto steel pegboard hole matrix.",
    };
  }

  // Desktop freestanding placement
  const rawXCm = Math.round((normX - 0.5) * (deskLength + 34));
  const rawZCm =
    cat?.category === "monitor_riser" || cat?.category === "monitor_display"
      ? -15
      : Math.round(Math.max(-deskDepthCm * 0.34, Math.min(deskDepthCm * 0.34, (normY - 0.6) * 40)));
  const halfSpan = deskLength / 2;
  const itemHalfW = dims.w / 2;
  const valid = Math.abs(rawXCm) + Math.min(itemHalfW, 18) <= halfSpan + 2;
  const snappedX = Math.max(
    -Math.round(halfSpan - Math.min(itemHalfW, 16)),
    Math.min(Math.round(halfSpan - Math.min(itemHalfW, 16)), rawXCm)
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
      ? `Snaps flush onto ${deskLength}×${deskDepthCm}cm desktop surface.`
      : `Position exceeds ${deskLength}cm desktop width boundary.`,
  };
}
