import gsap from "gsap";
import { catalogItemsBySku } from "@/lib/catalog";
import type { PlacedItem } from "@/store/useDeskStore";

export const DESK_SURFACE_Y = 65.5;

export function getDeskBounds(deskLength: number) {
  return deskLength <= 210
    ? { left: 17, right: 83 }
    : { left: 15, right: 85 };
}

export interface SnapResult {
  x: number;
  y: number;
  snappedTarget?: string;
  guideLineY?: number;
  guideLineX?: number;
  highlightedIds: string[];
  mountHint?: string;
}

const clampX = gsap.utils.clamp(10, 90);
const clampY = gsap.utils.clamp(14, 78);

export function computeSnapPosition(
  skuId: string,
  rawX: number,
  rawY: number,
  deskLength: number,
  existingItems: PlacedItem[],
  ignoreInstanceId?: string
): SnapResult {
  const item = catalogItemsBySku[skuId];
  const bounds = getDeskBounds(deskLength);
  const others = existingItems.filter((p) => p.instanceId !== ignoreInstanceId);

  if (!item) {
    return {
      x: clampX(rawX),
      y: clampY(rawY),
      highlightedIds: [],
    };
  }

  let x = clampX(rawX);
  let y = clampY(rawY);
  let snappedTarget: string | undefined;
  let guideLineY: number | undefined;
  let guideLineX: number | undefined;
  const highlightedIds: string[] = [];
  let mountHint: string | undefined;

  const pillars = others.filter((p) => p.skuId === "RND-PIL-SLIM");
  const pegboards = others.filter((p) => p.skuId === "RND-PEG-8040");
  const shelves = others.filter(
    (p) => p.skuId === "RND-SHF-100" || p.skuId === "RND-SHF-60"
  );
  const risers = others.filter((p) => p.skuId === "RND-RSR-120");

  switch (item.snapBehavior) {
    case "desk_edge_pillar": {
      x = gsap.utils.clamp(bounds.left + 2.5, bounds.right - 2.5, x);
      const columnAnchors = [bounds.left + 3.5, 50, bounds.right - 3.5];
      for (const anchor of columnAnchors) {
        if (Math.abs(x - anchor) <= 2.4) {
          x = anchor;
          guideLineX = anchor;
          break;
        }
      }
      y = DESK_SURFACE_Y;
      guideLineY = DESK_SURFACE_Y;
      snappedTarget = "Snapped to desktop rear edge";
      break;
    }

    case "pillar_or_wall": {
      x = gsap.utils.clamp(15, 85, x);
      y = gsap.utils.clamp(18, 63, y);

      if (pillars.length >= 2) {
        for (let i = 0; i < pillars.length; i++) {
          for (let j = i + 1; j < pillars.length; j++) {
            const mid = (pillars[i].x + pillars[j].x) / 2;
            if (Math.abs(x - mid) <= 4.5 && Math.abs(pillars[i].x - pillars[j].x) <= 34) {
              x = mid;
              highlightedIds.push(pillars[i].instanceId, pillars[j].instanceId);
              mountHint = "Bay aligned";
              snappedTarget = "Aligned between uprights";
              break;
            }
          }
        }
      }

      if (highlightedIds.length === 0) {
        for (const p of pillars) {
          if (Math.abs(x - p.x) <= 3.5) {
            x = p.x;
            guideLineX = p.x;
            highlightedIds.push(p.instanceId);
            mountHint = "Upright snap";
            snappedTarget = "Snapped to upright track";
            break;
          }
        }
      }

      for (const ref of [...shelves, ...pegboards]) {
        if (Math.abs(y - ref.y) <= 2.8) {
          y = ref.y;
          guideLineY = ref.y;
          snappedTarget = snappedTarget ?? "Level aligned";
          break;
        }
      }

      if (!guideLineY && pillars.length > 0) {
        for (const tierY of [38.5, 48]) {
          if (Math.abs(y - tierY) <= 2.4) {
            y = tierY;
            guideLineY = tierY;
            break;
          }
        }
      }
      break;
    }

    case "wall_zone": {
      x = gsap.utils.clamp(16, 84, x);
      y = gsap.utils.clamp(22, 57, y);

      for (const peg of pegboards) {
        const sideOffset = 21.5;
        if (Math.abs(x - (peg.x - sideOffset)) <= 2.8) {
          x = peg.x - sideOffset;
          y = peg.y;
          guideLineY = peg.y;
          highlightedIds.push(peg.instanceId);
          snappedTarget = "Aligned with adjacent pegboard";
          break;
        }
        if (Math.abs(x - (peg.x + sideOffset)) <= 2.8) {
          x = peg.x + sideOffset;
          y = peg.y;
          guideLineY = peg.y;
          highlightedIds.push(peg.instanceId);
          snappedTarget = "Aligned with adjacent pegboard";
          break;
        }
      }

      if (!guideLineY && y >= 52) {
        y = 56.5;
        guideLineY = 56.5;
        snappedTarget = snappedTarget ?? "Aligned above desktop";
      }

      if (!guideLineY) {
        for (const shf of shelves) {
          if (Math.abs(y - shf.y) <= 2.8) {
            y = shf.y;
            guideLineY = shf.y;
            snappedTarget = snappedTarget ?? "Level aligned to shelf";
            break;
          }
        }
      }
      break;
    }

    case "mount_target": {
      for (const peg of pegboards) {
        if (Math.abs(x - peg.x) <= 10.5 && Math.abs(y - peg.y) <= 10.5) {
          const localDx = gsap.utils.snap(2.4, x - peg.x);
          const localDy = gsap.utils.snap(2.8, y - peg.y);
          x = gsap.utils.clamp(peg.x - 9, peg.x + 9, peg.x + localDx);
          y = gsap.utils.clamp(peg.y - 8, peg.y + 8, peg.y + localDy);
          highlightedIds.push(peg.instanceId);
          mountHint = "Mountable";
          snappedTarget = "Mounted to pegboard";
          break;
        }
      }

      if (highlightedIds.length === 0) {
        for (const pil of pillars) {
          if (Math.abs(x - pil.x) <= 4.5 && y >= 31 && y <= 69) {
            x = pil.x;
            y = gsap.utils.clamp(35, 65, y);
            guideLineX = pil.x;
            highlightedIds.push(pil.instanceId);
            mountHint = "Mountable";
            snappedTarget = "Mounted to upright";
            break;
          }
        }
      }

      if (highlightedIds.length === 0 && y >= 65) {
        x = gsap.utils.clamp(bounds.left + 2, bounds.right - 2, x);
        y = DESK_SURFACE_Y + 2.2;
        guideLineY = DESK_SURFACE_Y;
        snappedTarget = "Clamped to desktop edge";
      }
      break;
    }

    case "desk_surface": {
      const canSitOnShelf =
        item.category === "mini_plant" ||
        item.category === "desk_tray" ||
        item.category === "ambient_gear";

      if (canSitOnShelf) {
        for (const shf of shelves) {
          const halfSpan = shf.skuId === "RND-SHF-100" ? 11.5 : 7.2;
          if (
            Math.abs(x - shf.x) <= halfSpan &&
            y <= shf.y + 4.5 &&
            y >= shf.y - 10
          ) {
            y = shf.y - 1.4;
            guideLineY = y;
            highlightedIds.push(shf.instanceId);
            mountHint = "Shelf surface";
            snappedTarget = "Placed on wall shelf";
            break;
          }
        }
      }

      if (highlightedIds.length === 0 && item.category !== "monitor_riser") {
        for (const riser of risers) {
          if (
            Math.abs(x - riser.x) <= 12.5 &&
            y <= riser.y - 1 &&
            y >= riser.y - 14
          ) {
            const riserTopY = riser.y - 3.9;
            y = riserTopY;
            guideLineY = riserTopY;
            highlightedIds.push(riser.instanceId);
            mountHint = "Riser surface";
            snappedTarget = "Placed on monitor riser";
            break;
          }
        }
      }

      if (highlightedIds.length === 0 && y >= 48) {
        x = gsap.utils.clamp(bounds.left + 3, bounds.right - 3, x);
        y = DESK_SURFACE_Y;
        guideLineY = DESK_SURFACE_Y;
        snappedTarget = "Snapped to desktop";
      }
      break;
    }

    default:
      break;
  }

  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    snappedTarget,
    guideLineY,
    guideLineX,
    highlightedIds,
    mountHint,
  };
}

/**
 * 单击底部道具卡时的智能快速落位算法（避免同款重叠）
 */
export function getSmartClickPlacement(
  skuId: string,
  deskLength: number,
  existingItems: PlacedItem[]
): SnapResult {
  const item = catalogItemsBySku[skuId];
  const bounds = getDeskBounds(deskLength);
  const sameSkuCount = existingItems.filter((p) => p.skuId === skuId).length;

  const pillars = existingItems.filter((p) => p.skuId === "RND-PIL-SLIM");
  const pegboards = existingItems.filter((p) => p.skuId === "RND-PEG-8040");
  const risers = existingItems.filter((p) => p.skuId === "RND-RSR-120");
  const shelves = existingItems.filter(
    (p) => p.skuId === "RND-SHF-100" || p.skuId === "RND-SHF-60"
  );

  let rawX = item?.defaultPosition.x ?? 50;
  let rawY = item?.defaultPosition.y ?? DESK_SURFACE_Y;

  if (skuId === "RND-PIL-SLIM") {
    const slots = [bounds.left + 3.5, 35.5, bounds.right - 3.5, 64.5];
    rawX = slots[sameSkuCount % slots.length];
    rawY = DESK_SURFACE_Y;
  } else if (skuId === "RND-SHF-100" || skuId === "RND-SHF-60") {
    if (pillars.length >= 2 && sameSkuCount === 0) {
      rawX = (pillars[0].x + pillars[1].x) / 2;
      rawY = 38.5;
    } else {
      rawX = sameSkuCount % 2 === 0 ? 32 : 66;
      rawY = 38.5 + (sameSkuCount % 3) * 10;
    }
  } else if (skuId === "RND-PEG-8040") {
    const baseX = shelves.length > 0 ? 69 : 50;
    rawX = baseX + (sameSkuCount % 2 === 0 ? 0 : -21.5);
    rawY = 40;
  } else if (
    skuId === "RND-HOK-01" ||
    skuId === "RND-HK-SMALL" ||
    skuId === "RND-BOX-ORG"
  ) {
    if (pegboards.length > 0) {
      const targetPeg = pegboards[sameSkuCount % pegboards.length];
      const offsets = [
        { dx: -5, dy: 2 },
        { dx: 5, dy: -2 },
        { dx: 0, dy: 4 },
        { dx: -4, dy: -4 },
      ];
      const off = offsets[sameSkuCount % offsets.length];
      rawX = targetPeg.x + off.dx;
      rawY = targetPeg.y + off.dy;
    } else if (pillars.length > 0) {
      const targetPil = pillars[sameSkuCount % pillars.length];
      rawX = targetPil.x;
      rawY = 48 + (sameSkuCount % 2) * 10;
    } else {
      rawX = bounds.right - 6 - (sameSkuCount % 3) * 7;
      rawY = DESK_SURFACE_Y + 2;
    }
  } else if (skuId === "RND-OWN-MONITOR") {
    if (risers.length > 0) {
      const targetRiser = risers[sameSkuCount % risers.length];
      rawX = targetRiser.x + (sameSkuCount === 0 ? 0 : 8);
      rawY = targetRiser.y - 3.9;
    } else {
      rawX = 48 + (sameSkuCount % 2) * 14;
      rawY = DESK_SURFACE_Y;
    }
  } else if (skuId === "RND-RSR-120") {
    rawX = sameSkuCount === 0 ? 40 : 62;
    rawY = DESK_SURFACE_Y;
  } else if (skuId === "RND-PLT-MINI") {
    if (shelves.length > 0 && sameSkuCount === 0) {
      rawX = shelves[0].x - 7;
      rawY = shelves[0].y - 1.5;
    } else {
      rawX = 24 + (sameSkuCount % 4) * 12;
      rawY = DESK_SURFACE_Y;
    }
  } else {
    rawX = gsap.utils.clamp(
      bounds.left + 6,
      bounds.right - 6,
      (item?.defaultPosition.x ?? 50) + (sameSkuCount % 3) * 8 - (sameSkuCount > 0 ? 4 : 0)
    );
    rawY = DESK_SURFACE_Y;
  }

  return computeSnapPosition(skuId, rawX, rawY, deskLength, existingItems);
}
