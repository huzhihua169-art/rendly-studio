import type {
  DeskSpanCm,
  MountMode,
  PillarHeightCm,
  WallBaySpec,
  WallModule,
} from "@/lib/supply-chain";
import type {
  BuyPhase,
  MetalFinishId,
  RoomObstacleType,
  RoomPreset,
  RoomSetupId,
  WoodFinishId,
} from "@/types/catalog";

export interface RoomObstacle {
  id: string;
  type: RoomObstacleType;
  label: string;
  xCm: number; // Center offset from wall center (-wallWidthCm/2 .. +wallWidthCm/2)
  yCm: number; // Bottom edge height above floor (cm)
  widthCm: number;
  heightCm: number;
}

export interface ObstacleTemplate {
  type: RoomObstacleType;
  label: string;
  shortLabel: string;
  description: string;
  defaultYCm: number;
  defaultWidthCm: number;
  defaultHeightCm: number;
}

export const OBSTACLE_TEMPLATES: ObstacleTemplate[] = [
  {
    type: "door",
    label: "Interior Swing Door",
    shortLabel: "Door",
    description: "Floor-to-lintel door clearance zone",
    defaultYCm: 0,
    defaultWidthCm: 86,
    defaultHeightCm: 205,
  },
  {
    type: "window",
    label: "Casement Window",
    shortLabel: "Window",
    description: "Standard wall window opening",
    defaultYCm: 90,
    defaultWidthCm: 120,
    defaultHeightCm: 120,
  },
  {
    type: "bay_window",
    label: "Studio Bay Window",
    shortLabel: "Bay Window",
    description: "Low-sill panoramic window bay",
    defaultYCm: 45,
    defaultWidthCm: 150,
    defaultHeightCm: 165,
  },
  {
    type: "outlet",
    label: "Power Outlet",
    shortLabel: "Outlet",
    description: "Wall socket & cable access point",
    defaultYCm: 35,
    defaultWidthCm: 16,
    defaultHeightCm: 14,
  },
];

export function snap5Cm(valueCm: number): number {
  return Math.round(valueCm / 5) * 5;
}

export function clampWallWidthCm(widthCm: number): number {
  return Math.max(120, Math.min(400, snap5Cm(widthCm)));
}

export function clampCeilingHeightCm(heightCm: number): number {
  return Math.max(220, Math.min(320, snap5Cm(heightCm)));
}

export function clampModuleYCm(
  yCm: number,
  options: { hasDesk: boolean; ceilingHeightCm: number }
): number {
  const minY = options.hasDesk ? 105 : 35;
  const maxY = Math.min(230, Math.max(minY + 15, options.ceilingHeightCm - 25));
  return Math.max(minY, Math.min(maxY, snap5Cm(yCm)));
}

export function computeBayBoundsCm(wallBays: WallBaySpec[]) {
  const totalWidthCm = wallBays.reduce((sum, b) => sum + b.widthCm, 0);
  let cursor = -totalWidthCm / 2;
  const bays = wallBays.map((b, idx) => {
    const leftCm = cursor;
    const rightCm = cursor + b.widthCm;
    const centerCm = cursor + b.widthCm / 2;
    cursor = rightCm;
    return { index: idx, widthCm: b.widthCm, leftCm, rightCm, centerCm };
  });
  return { totalWidthCm, startXCm: -totalWidthCm / 2, endXCm: totalWidthCm / 2, bays };
}

export function getWallModuleHalfHeightCm(
  type: WallModule["type"]
): number {
  return type === "shelf"
    ? 2.5
    : type === "pegboard"
      ? 20
      : type === "drawer_cabinet"
        ? 14
        : 18;
}

/**
 * Physical vertical span (in cm above floor) of the slotted uprights / tension poles.
 * Matches SlottedPillar3D geometry in DeskAndWallModules3D.tsx.
 */
export function getPillarVerticalSpanCm(params: {
  mountMode: MountMode;
  hasDesk: boolean;
  pillarHeightCm: number;
  ceilingHeightCm: number;
}): { bottomCm: number; topCm: number } {
  const { mountMode, hasDesk, pillarHeightCm, ceilingHeightCm } = params;
  const bottomCm = mountMode === "floor_tension" ? 0 : hasDesk ? 86 : 22;
  const heightCm =
    mountMode === "floor_tension"
      ? ceilingHeightCm
      : hasDesk
        ? pillarHeightCm
        : Math.max(pillarHeightCm, 192);
  return { bottomCm, topCm: bottomCm + heightCm };
}

/**
 * Top surface height of a host module (shelf board top or drawer cabinet top) in cm.
 * Used consistently for props resting on shelves/drawers.
 */
export function getHostSurfaceYCm(mod: WallModule): number {
  if (mod.type === "drawer_cabinet") return mod.yCm + 12;
  if (mod.type === "glass_cabinet") return mod.yCm + 16;
  return mod.yCm + 1.2;
}

export function getWallModuleBoxCm(
  mod: WallModule,
  bay: { leftCm: number; rightCm: number; centerCm: number; widthCm: 60 | 80 }
) {
  const halfH = getWallModuleHalfHeightCm(mod.type);
  return {
    leftCm: bay.leftCm + 1.5,
    rightCm: bay.rightCm - 1.5,
    bottomCm: mod.yCm - halfH,
    topCm: mod.yCm + halfH,
  };
}

function rectsOverlap(
  a: { left: number; right: number; bottom: number; top: number },
  b: { left: number; right: number; bottom: number; top: number }
): boolean {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.bottom < b.top &&
    a.top > b.bottom
  );
}

export interface CollisionReport {
  collidingObstacleIds: string[];
  collidingModuleIds: string[];
  deskColliding: boolean;
  messages: string[];
}

export function detectRoomCollisions(params: {
  obstacles: RoomObstacle[];
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  pillarHeightCm: PillarHeightCm;
  mountMode: MountMode;
  ceilingHeightCm: number;
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskOffsetXCm?: number;
}): CollisionReport {
  const deskOffsetXCm = params.deskOffsetXCm ?? 0;
  const collidingObstacleIds = new Set<string>();
  const collidingModuleIds = new Set<string>();
  const messages: string[] = [];
  let deskColliding = false;

  const { bays } = computeBayBoundsCm(params.wallBays);
  const trackHeightCm =
    params.mountMode === "floor_tension"
      ? params.ceilingHeightCm
      : params.pillarHeightCm + 65;

  // Compute upright X positions
  const pillarXs: number[] = [];
  if (bays.length > 0) {
    pillarXs.push(bays[0].leftCm);
    for (const b of bays) pillarXs.push(b.rightCm);
  }

  for (const obs of params.obstacles) {
    const obsBox = {
      left: obs.xCm - obs.widthCm / 2,
      right: obs.xCm + obs.widthCm / 2,
      bottom: obs.yCm,
      top: obs.yCm + obs.heightCm,
    };

    const isArchitecturalOpening = obs.type !== "outlet";

    // Check against wall modules (all types including covered outlets)
    for (const mod of params.wallModules) {
      const bay = bays[mod.bayIndex];
      if (!bay) continue;
      const mb = getWallModuleBoxCm(mod, bay);
      if (
        rectsOverlap(obsBox, {
          left: mb.leftCm,
          right: mb.rightCm,
          bottom: mb.bottomCm,
          top: mb.topCm,
        })
      ) {
        collidingObstacleIds.add(obs.id);
        collidingModuleIds.add(mod.id);
        messages.push(
          `${obs.label} overlaps Section ${mod.bayIndex + 1} ${mod.type.replace("_", " ")}`
        );
      }
    }

    if (isArchitecturalOpening) {
      // Check against uprights/pillars
      const pillarBaseY = params.mountMode === "floor_tension" ? 0 : 75;
      const pillarHit = pillarXs.some((px) =>
        rectsOverlap(obsBox, {
          left: px - 2,
          right: px + 2,
          bottom: pillarBaseY,
          top: trackHeightCm,
        })
      );
      if (pillarHit) {
        collidingObstacleIds.add(obs.id);
        messages.push(`${obs.label} blocks wall upright track`);
      }

      // Check against desk footprint
      if (
        params.hasDesk &&
        rectsOverlap(obsBox, {
          left: deskOffsetXCm - params.deskLength / 2,
          right: deskOffsetXCm + params.deskLength / 2,
          bottom: 0,
          top: 76,
        })
      ) {
        collidingObstacleIds.add(obs.id);
        deskColliding = true;
        messages.push(`${obs.label} collides with ${params.deskLength}cm desk footprint`);
      }
    }
  }

  return {
    collidingObstacleIds: Array.from(collidingObstacleIds),
    collidingModuleIds: Array.from(collidingModuleIds),
    deskColliding,
    messages: Array.from(new Set(messages)),
  };
}

export interface RoomSetupDefinition {
  id: RoomSetupId;
  name: string;
  tagline: string;
  styleTag: string;
  referencePriceUsd: number;
  badge: string;
  wallWidthCm: number;
  ceilingHeightCm: number;
  roomPresetId: RoomPreset["id"];
  hasDesk: boolean;
  deskLength: DeskSpanCm;
  deskDepthCm: number;
  deskOffsetXCm?: number;
  deskTopVariantId: WoodFinishId;
  deskFrameVariantId: MetalFinishId;
  mountMode: MountMode;
  pillarHeightCm: PillarHeightCm;
  wallBays: WallBaySpec[];
  wallModules: WallModule[];
  placedItems: Array<{
    skuId: string;
    variantId: string;
    xCm: number;
    zCm: number;
    yCm?: number;
    mountZone?: "desktop" | "shelf" | "pegboard" | "floor";
    wallModuleId?: string;
    buyPhase?: BuyPhase;
  }>;
  obstacles: RoomObstacle[];
}

export const ROOM_SETUPS: RoomSetupDefinition[] = [
  {
    id: "gaming_work",
    name: "Creator Desk Wall",
    tagline: "180cm Desk · 240cm Wall · $1,170",
    styleTag: "Walnut & Charcoal · Creator",
    referencePriceUsd: 1170,
    badge: "Creator Pick",
    wallWidthCm: 240,
    ceilingHeightCm: 260,
    roomPresetId: "limewash",
    hasDesk: true,
    deskLength: 180,
    deskDepthCm: 76,
    deskTopVariantId: "walnut",
    deskFrameVariantId: "matte_black",
    mountMode: "wall_track",
    pillarHeightCm: 150,
    wallBays: [{ widthCm: 80 }, { widthCm: 60 }],
    wallModules: [
      { id: "gw-peg-1", bayIndex: 0, type: "pegboard", yCm: 145, finishId: "matte_black", buyPhase: "phase_1" },
      { id: "gw-shf-1", bayIndex: 0, type: "shelf", yCm: 185, finishId: "walnut", buyPhase: "phase_1" },
      { id: "gw-shf-2", bayIndex: 1, type: "shelf", yCm: 145, finishId: "walnut", buyPhase: "phase_1" },
    ],
    placedItems: [
      { skuId: "RND-OWN-MONITOR", variantId: "matte_black", xCm: -18, zCm: -18, mountZone: "desktop", buyPhase: "phase_1" },
      { skuId: "RND-PROP-PS5", variantId: "warm_white", xCm: 54, zCm: -14, mountZone: "desktop", buyPhase: "phase_1" },
      { skuId: "RND-OWN-MARSHALL", variantId: "cream_brass", xCm: -68, zCm: -12, mountZone: "desktop", buyPhase: "phase_1" },
      { skuId: "RND-PLT-MINI", variantId: "terracotta", xCm: 40, zCm: -30, yCm: 145, mountZone: "shelf", wallModuleId: "gw-shf-2", buyPhase: "phase_1" },
      { skuId: "RND-PROP-BOOKS", variantId: "warm_linen", xCm: -30, zCm: -30, yCm: 185, mountZone: "shelf", wallModuleId: "gw-shf-1", buyPhase: "phase_1" },
    ],
    obstacles: [],
  },
  {
    id: "living_media",
    name: "Living Vinyl Wall",
    tagline: "240cm System · 280cm Wall · $1,394",
    styleTag: "Birch & Walnut · Living",
    referencePriceUsd: 1394,
    badge: "Living Room",
    wallWidthCm: 280,
    ceilingHeightCm: 260,
    roomPresetId: "warm_wood",
    hasDesk: false,
    deskLength: 180,
    deskDepthCm: 76,
    deskTopVariantId: "birch",
    deskFrameVariantId: "matte_black",
    mountMode: "wall_track",
    pillarHeightCm: 200,
    wallBays: [{ widthCm: 80 }, { widthCm: 80 }, { widthCm: 80 }],
    wallModules: [
      { id: "lm-drw-1", bayIndex: 0, type: "drawer_cabinet", yCm: 55, finishId: "walnut", isOpen: false, buyPhase: "phase_1" },
      { id: "lm-drw-2", bayIndex: 1, type: "drawer_cabinet", yCm: 55, finishId: "walnut", isOpen: false, buyPhase: "phase_1" },
      { id: "lm-drw-3", bayIndex: 2, type: "drawer_cabinet", yCm: 55, finishId: "walnut", isOpen: false, buyPhase: "phase_1" },
      { id: "lm-shf-1", bayIndex: 0, type: "shelf", yCm: 120, finishId: "birch", buyPhase: "phase_1" },
      { id: "lm-cab-1", bayIndex: 1, type: "glass_cabinet", yCm: 145, finishId: "birch", isOpen: false, buyPhase: "phase_1" },
      { id: "lm-shf-2", bayIndex: 2, type: "shelf", yCm: 120, finishId: "birch", buyPhase: "phase_1" },
      { id: "lm-shf-3", bayIndex: 0, type: "shelf", yCm: 175, finishId: "birch", buyPhase: "phase_1" },
      { id: "lm-shf-4", bayIndex: 2, type: "shelf", yCm: 175, finishId: "birch", buyPhase: "phase_1" },
    ],
    placedItems: [
      { skuId: "RND-PROP-TURNTABLE", variantId: "walnut", xCm: -80, zCm: -28, yCm: 70, mountZone: "shelf", wallModuleId: "lm-drw-1", buyPhase: "phase_1" },
      { skuId: "RND-OWN-MARSHALL", variantId: "cream_brass", xCm: 80, zCm: -28, yCm: 70, mountZone: "shelf", wallModuleId: "lm-drw-3", buyPhase: "phase_1" },
      { skuId: "RND-PROP-BOOKS", variantId: "moss_neutral", xCm: -80, zCm: -30, yCm: 120, mountZone: "shelf", wallModuleId: "lm-shf-1", buyPhase: "phase_1" },
      { skuId: "RND-PLT-MINI", variantId: "terracotta", xCm: 80, zCm: -30, yCm: 175, mountZone: "shelf", wallModuleId: "lm-shf-4", buyPhase: "phase_1" },
    ],
    obstacles: [],
  },
  {
    id: "compact_studio",
    name: "Compact Studio",
    tagline: "120cm Nook · 160cm Wall · $1,133",
    styleTag: "Nordic Oak · Tension",
    referencePriceUsd: 1133,
    badge: "Small Space",
    wallWidthCm: 160,
    ceilingHeightCm: 250,
    roomPresetId: "limewash",
    hasDesk: true,
    deskLength: 120,
    deskDepthCm: 70,
    deskTopVariantId: "oak",
    deskFrameVariantId: "brushed_silver",
    mountMode: "floor_tension",
    pillarHeightCm: 200,
    wallBays: [{ widthCm: 60 }, { widthCm: 60 }],
    wallModules: [
      { id: "cs-shf-1", bayIndex: 0, type: "shelf", yCm: 140, finishId: "oak", buyPhase: "phase_1" },
      { id: "cs-shf-2", bayIndex: 1, type: "shelf", yCm: 140, finishId: "oak", buyPhase: "phase_1" },
      { id: "cs-shf-3", bayIndex: 1, type: "shelf", yCm: 180, finishId: "oak", buyPhase: "phase_1" },
    ],
    placedItems: [
      { skuId: "RND-OWN-MONITOR", variantId: "brushed_silver", xCm: -8, zCm: -16, mountZone: "desktop", buyPhase: "phase_1" },
      { skuId: "RND-LMP-WARM", variantId: "brushed_silver", xCm: -44, zCm: -10, mountZone: "desktop", buyPhase: "phase_1" },
      { skuId: "RND-PLT-MINI", variantId: "terracotta", xCm: 30, zCm: -30, yCm: 140, mountZone: "shelf", wallModuleId: "cs-shf-2", buyPhase: "phase_1" },
    ],
    obstacles: [],
  },
  {
    id: "blank_wall",
    name: "Empty Wall",
    tagline: "240cm Open Wall · Start from Zero",
    styleTag: "Blank Canvas · Custom",
    referencePriceUsd: 0,
    badge: "Clean Canvas",
    wallWidthCm: 240,
    ceilingHeightCm: 260,
    roomPresetId: "limewash",
    hasDesk: false,
    deskLength: 180,
    deskDepthCm: 76,
    deskTopVariantId: "walnut",
    deskFrameVariantId: "matte_black",
    mountMode: "wall_track",
    pillarHeightCm: 150,
    wallBays: [],
    wallModules: [],
    placedItems: [],
    obstacles: [],
  },
];

export interface SerializedSandboxPayload {
  v: 2;
  rs: RoomSetupId;
  ww: number;
  ch: number;
  hd: boolean;
  dl: DeskSpanCm;
  dd: number;
  dx?: number;
  dt: WoodFinishId;
  df: MetalFinishId;
  dp?: BuyPhase;
  mm: MountMode;
  ph: PillarHeightCm;
  rp: RoomPreset["id"];
  wb: Array<60 | 80>;
  wm: Array<{
    i: string;
    b: number;
    t: WallModule["type"];
    y: number;
    f?: string;
    o?: boolean;
    p?: BuyPhase;
  }>;
  pi: Array<{
    i: string;
    s: string;
    v: string;
    x: number;
    y: number;
    xc: number;
    zc: number;
    yc?: number;
    mz?: "desktop" | "shelf" | "pegboard" | "floor";
    wm?: string;
    r?: number;
    p?: BuyPhase;
  }>;
  ob: Array<{
    i: string;
    t: RoomObstacleType;
    l: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }>;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeSandboxConfig(payload: SerializedSandboxPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeSandboxConfig(
  encoded: string
): SerializedSandboxPayload | null {
  try {
    const bytes = base64UrlToBytes(encoded.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SerializedSandboxPayload>;
    if (!parsed || parsed.v !== 2 || !Array.isArray(parsed.wb) || !Array.isArray(parsed.wm)) {
      return null;
    }
    return parsed as SerializedSandboxPayload;
  } catch {
    return null;
  }
}

export function buildShopifyCartUrl(
  lines: Array<{
    skuId: string;
    variantId: string;
    quantity: number;
    isOwnedPlaceholder?: boolean;
    shopifyVariantId?: string;
  }>
): string {
  const storeDomain =
    (typeof process !== "undefined" &&
      process.env?.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN) ||
    "rendly-studio.myshopify.com";
  const parts: string[] = [];
  for (const line of lines) {
    if (line.isOwnedPlaceholder || !line.shopifyVariantId || line.quantity <= 0) {
      continue;
    }
    parts.push(`${line.shopifyVariantId}:${line.quantity}`);
  }
  if (parts.length === 0) {
    return `https://${storeDomain}/cart`;
  }
  return `https://${storeDomain}/cart/${parts.join(",")}`;
}
