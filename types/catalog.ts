export type CategoryId =
  | "desk_top"
  | "desk_frame"
  | "pillar"
  | "overhead_shelf"
  | "pegboard"
  | "headphone_hook"
  | "small_hook"
  | "storage_box"
  | "mini_plant"
  | "desk_tray"
  | "monitor_riser"
  | "monitor_display"
  | "ambient_gear";

export type DockTabId =
  | "pillars_frames"
  | "shelves_boards"
  | "hooks_smalls"
  | "desk_devices";

export type SnapBehavior =
  | "desk_base"
  | "desk_edge_pillar"
  | "pillar_or_wall"
  | "wall_zone"
  | "mount_target"
  | "desk_surface";

export type WoodFinishId = "walnut" | "oak";
export type MetalFinishId = "matte_black" | "brushed_silver";
export type MaterialRole = "wood" | "metal" | "neutral" | "owned" | "ceramic";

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

export interface CatalogItem {
  sku_id: string;
  name: string;
  shortName: string;
  editorialLabel: string;
  category: CategoryId;
  dockTab: DockTabId;
  snapBehavior: SnapBehavior;
  anchorMode: "bottom" | "center";
  dimensionsCm: DimensionsCm;
  variants: ProductVariant[];
  defaultVariantId: string;
  priceUsd: number;
  isOwnedPlaceholder?: boolean;
  isBaseStructure?: boolean;
  mountType:
    | "frame_mounted"
    | "floor_support"
    | "desk_clamp"
    | "wall_or_pillar"
    | "pegboard_or_pillar"
    | "desktop";
  compatibleWith: CategoryId[];
  defaultPosition: { x: number; y: number };
  imageUrl: string | null;
}

export interface RoomPreset {
  id: "limewash" | "warm_wood" | "industrial_gray";
  name: string;
  subtitle: string;
  wallHex: string;
  wallSecondaryHex: string;
  floorHex: string;
  floorPlankHex: string;
  isDarkWall?: boolean;
}

export interface CatalogData {
  studioName: string;
  roomSpec: {
    id: string;
    name: string;
    dimensionsM: { w: number; d: number };
    keywords: string[];
  };
  roomPresets: RoomPreset[];
  items: CatalogItem[];
}
