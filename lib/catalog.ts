import rawCatalog from "@/data/catalog.json";
import type {
  CatalogData,
  CatalogItem,
  DockTabId,
  RoomPreset,
} from "@/types/catalog";

export const catalogData: CatalogData = rawCatalog as CatalogData;

export const catalogItemsBySku: Record<string, CatalogItem> = Object.fromEntries(
  catalogData.items.map((item) => [item.sku_id, item])
);

export const DOCK_TABS: { id: DockTabId; label: string }[] = [
  { id: "pillars_frames", label: "Pillars & Frames" },
  { id: "shelves_boards", label: "Shelves & Cabinets" },
  { id: "hooks_smalls", label: "Hooks & Lighting" },
  { id: "desk_devices", label: "Desk Gear" },
  { id: "life_props", label: "Life Props (Free)" },
  { id: "room_elements", label: "Room Elements" },
];

export function getVariant(item: CatalogItem, variantId: string) {
  return (
    item.variants.find((v) => v.id === variantId) ??
    item.variants.find((v) => v.id === item.defaultVariantId) ??
    item.variants[0]
  );
}

export function getRoomPreset(id: RoomPreset["id"]): RoomPreset {
  return (
    catalogData.roomPresets.find((p) => p.id === id) ??
    catalogData.roomPresets[0]
  );
}

/**
 * Sample dominant wall color from an uploaded room photo and return DataURL
 */
export async function processRoomPhoto(file: File): Promise<{
  dataUrl: string;
  sampledHex: string;
  isDark: boolean;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

  const { hex, isDark } = await new Promise<{ hex: string; isDark: boolean }>(
    (resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 24;
          canvas.height = 24;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({ hex: "#E5DDD0", isDark: false });
            return;
          }
          ctx.drawImage(img, 0, 0, 24, 24);
          // 采样上半部分墙面区域（行 2..12）平均色
          const pixels = ctx.getImageData(2, 2, 20, 10).data;
          let r = 0;
          let g = 0;
          let b = 0;
          const count = pixels.length / 4;
          for (let i = 0; i < pixels.length; i += 4) {
            r += pixels[i];
            g += pixels[i + 1];
            b += pixels[i + 2];
          }
          const avgR = Math.round(r / count);
          const avgG = Math.round(g / count);
          const avgB = Math.round(b / count);
          const toHex = (n: number) => n.toString(16).padStart(2, "0");
          const hex = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`.toUpperCase();
          const luminance = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;
          resolve({ hex, isDark: luminance < 0.45 });
        } catch {
          resolve({ hex: "#E5DDD0", isDark: false });
        }
      };
      img.onerror = () => resolve({ hex: "#E5DDD0", isDark: false });
      img.src = dataUrl;
    }
  );

  return { dataUrl, sampledHex: hex, isDark };
}
