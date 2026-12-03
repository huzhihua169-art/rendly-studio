export type CategoryId =
  | "desk_top"
  | "desk_frame"
  | "monitor_riser"
  | "pegboard"
  | "overhead_shelf"
  | "headphone_hook"
  | "desk_tray"
  | "ambient_gear";

export type WoodFinishId = "walnut" | "oak";
export type MetalFinishId = "matte_black" | "brushed_silver";

export type MaterialRole = "wood" | "metal" | "neutral" | "owned";

export interface ProductVariant {
  id: string;
  label: string;
  enLabel: string;
  colorHex: string;
  materialRole: MaterialRole;
  finishNote: string;
}

export interface DimensionsCm {
  w: number;
  d: number;
  h: number;
}

export interface Position2D {
  x: number;
  y: number;
}

export interface CatalogItem {
  sku_id: string;
  name: string;
  editorialLabel: string;
  category: CategoryId;
  categoryLabel: string;
  dimensionsCm: DimensionsCm;
  variants: ProductVariant[];
  defaultVariantId: string;
  priceUsd: number;
  isOwnedPlaceholder?: boolean;
  mountType:
    | "frame_mounted"
    | "floor_support"
    | "desktop"
    | "wall_or_clamp"
    | "pegboard_or_desk_edge";
  zone: "structure" | "overhead" | "surface" | "accessory";
  compatibleWith: CategoryId[];
  allowMultiple?: boolean;
  defaultEnabled?: boolean;
  defaultPosition: Position2D;
  annotationOffset?: {
    dx: number;
    dy: number;
    align: "left" | "right" | "center";
  };
  imageUrl: string | null;
}

export interface RoomReferenceSwatch {
  id: string;
  label: string;
  enLabel: string;
  defaultHex: string;
  presets: { label: string; hex: string }[];
}

export interface RoomTemplateSpec {
  id: string;
  name: string;
  dimensionsM: { w: number; d: number };
  subtitle: string;
  keywords: string[];
  referenceSwatches: RoomReferenceSwatch[];
}

export interface CatalogData {
  studioName: string;
  roomSpec: RoomTemplateSpec;
  items: CatalogItem[];
}
