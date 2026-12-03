import rawCatalog from "@/data/catalog.json";
import type { CatalogData, CatalogItem, CategoryId } from "@/types/catalog";

export const catalogData: CatalogData = rawCatalog as CatalogData;

export const catalogItemsBySku: Record<string, CatalogItem> = Object.fromEntries(
  catalogData.items.map((item) => [item.sku_id, item])
);

export const CATEGORY_ORDER: CategoryId[] = [
  "desk_top",
  "desk_frame",
  "monitor_riser",
  "pegboard",
  "overhead_shelf",
  "headphone_hook",
  "desk_tray",
  "ambient_gear",
];

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  desk_top: "桌板",
  desk_frame: "桌架",
  monitor_riser: "显示器增高架",
  pegboard: "模块化洞洞板",
  overhead_shelf: "上方立柱层板",
  headphone_hook: "耳机挂架",
  desk_tray: "桌面收纳托盘",
  ambient_gear: "氛围配件与占位件",
};

export function getVariant(item: CatalogItem, variantId: string) {
  return (
    item.variants.find((v) => v.id === variantId) ??
    item.variants.find((v) => v.id === item.defaultVariantId) ??
    item.variants[0]
  );
}
