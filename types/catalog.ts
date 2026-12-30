export type CategoryId =
  | "desk_top"
  | "desk_frame"
  | "pillar"
  | "overhead_shelf"
  | "u_shelf"
  | "slanted_shelf"
  | "rail_bar"
  | "pegboard"
  | "cabinet_drawer"
  | "cabinet_glass"
  | "headphone_hook"
  | "small_hook"
  | "storage_box"
  | "mini_plant"
  | "desk_tray"
  | "monitor_riser"
  | "monitor_display"
  | "ambient_gear"
  | "life_prop";

export type DockTabId =
  | "pillars_frames"
  | "shelves_boards"
  | "hooks_smalls"
  | "desk_devices"
  | "life_props"
  | "room_elements";

export type BuyPhase = "phase_1" | "phase_2";

export type RoomObstacleType = "door" | "window" | "bay_window" | "outlet";

export type RoomSetupId =
  | "minimal_work"
  | "gaming_audio"
  | "renter_study"
  | "creator_pegboard"
  | "gaming_work"
  | "living_media"
  | "compact_studio"
  | "blank_wall";

export type SnapBehavior =
  | "desk_base"
  | "desk_edge_pillar"
  | "pillar_or_wall"
  | "wall_zone"
  | "mount_target"
  | "desk_surface";

export type WoodFinishId = "walnut" | "birch" | "oak";
export type MetalFinishId = "matte_black" | "brushed_silver";
export type MaterialRole = "wood" | "metal" | "neutral" | "owned" | "ceramic" | "glass";

export interface ProductVariant {
  id: string;
  label: string;
  enLabel: string;
  colorHex: string;
  materialRole: MaterialRole;
  finishNote: string;
  shopifyVariantId?: string;
}

export interface DimensionsCm {
  w: number;
  d: number;
  h: number;
}

export interface SupplierProvenance {
  supplierId: "luchuang" | "jijianhui" | "rendly_base" | "owned_gear";
  supplierName: string;
  city: string;
  storeUrl: string;
  offerUrl: string | null;
  offerId?: string;
  supplierSkuCode?: string;
  unitCostCny?: number;
  factorySkuName: string;
  observedPriceCny: string | null;
  priceBasis: "detail_sku" | "listing_promo" | "pending_detail" | "owned";
  weightAnomalyNote?: string;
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
  isLifeProp?: boolean;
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
  supplier?: SupplierProvenance;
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
