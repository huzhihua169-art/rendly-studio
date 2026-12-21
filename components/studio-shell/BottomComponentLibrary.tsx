"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { catalogData, catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  evaluateStageDropTarget,
  type DragSnapEvaluation,
} from "@/lib/compatibility";
import { ProductIllustration } from "@/components/ProductIllustration";
import { useDeskStore } from "@/store/useDeskStore";
import type { CatalogItem as CatItem, ProductVariant } from "@/types/catalog";

type BottomCategoryId =
  | "all"
  | "shelves"
  | "desk_accessories"
  | "storage"
  | "lighting"
  | "pegboard"
  | "others";

const CATEGORY_TABS: {
  id: BottomCategoryId;
  label: string;
  dividerBefore?: boolean;
}[] = [
  { id: "all", label: "All" },
  { id: "shelves", label: "Shelves" },
  { id: "desk_accessories", label: "Desk Accessories" },
  { id: "storage", label: "Storage", dividerBefore: true },
  { id: "lighting", label: "Lighting" },
  { id: "pegboard", label: "Pegboard" },
  { id: "others", label: "Others" },
];

function matchesBottomCategory(item: CatItem, cat: BottomCategoryId): boolean {
  if (cat === "all") return true;
  if (cat === "shelves") {
    return item.category === "overhead_shelf" || item.category === "monitor_riser";
  }
  if (cat === "desk_accessories") {
    return (
      item.category === "headphone_hook" ||
      item.category === "small_hook" ||
      item.category === "desk_tray" ||
      item.category === "mini_plant" ||
      item.category === "monitor_display" ||
      item.sku_id === "RND-OWN-MARSHALL"
    );
  }
  if (cat === "storage") {
    return (
      item.category === "cabinet_drawer" ||
      item.category === "cabinet_glass" ||
      item.category === "storage_box"
    );
  }
  if (cat === "lighting") {
    return item.sku_id === "RND-LMP-WARM";
  }
  if (cat === "pegboard") {
    return item.category === "pegboard";
  }
  return (
    item.category === "desk_top" ||
    item.category === "desk_frame" ||
    item.category === "pillar"
  );
}

interface HoverPreviewState {
  item: CatItem;
  variant: ProductVariant;
  leftPx: number;
  bottomPx: number;
}

interface DragState {
  item: CatItem;
  variant: ProductVariant;
  clientX: number;
  clientY: number;
  overStage: boolean;
  snap: DragSnapEvaluation | null;
}

export function BottomComponentLibrary() {
  const [activeCat, setActiveCat] = useState<BottomCategoryId>("all");
  const [hovered, setHovered] = useState<HoverPreviewState | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const searchQuery = useDeskStore((s) => s.searchQuery);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);

  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const addWallModule = useDeskStore((s) => s.addWallModule);
  const addPlacedItemAt = useDeskStore((s) => s.addPlacedItemAt);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setDragPreview = useDeskStore((s) => s.setDragPreview);
  const setStatusToast = useDeskStore((s) => s.setStatusToast);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogData.items.filter((item) => {
      if (!matchesBottomCategory(item, activeCat)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.editorialLabel.toLowerCase().includes(q) ||
        item.sku_id.toLowerCase().includes(q)
      );
    });
  }, [activeCat, searchQuery]);

  const isItemActive = (item: CatItem): boolean => {
    if (item.category === "desk_top") {
      return item.sku_id === `RND-TOP-${deskLength}`;
    }
    if (item.category === "desk_frame" || item.category === "pillar") return true;
    if (item.category === "overhead_shelf") {
      return wallModules.some((m) => m.type === "shelf");
    }
    if (item.category === "cabinet_drawer") {
      return wallModules.some((m) => m.type === "drawer_cabinet");
    }
    if (item.category === "cabinet_glass") {
      return wallModules.some((m) => m.type === "glass_cabinet");
    }
    if (item.category === "pegboard") {
      return wallModules.some((m) => m.type === "pegboard");
    }
    return placedItems.some((p) => p.skuId === item.sku_id);
  };

  const isItemInspected = (item: CatItem): boolean => {
    if (!selectedTarget) return false;
    if (selectedTarget.type === "desk_top") {
      return item.sku_id === `RND-TOP-${deskLength}`;
    }
    if (selectedTarget.type === "desk_frame") {
      return item.category === "desk_frame";
    }
    if (selectedTarget.type === "instance") {
      const p = placedItems.find((x) => x.instanceId === selectedTarget.instanceId);
      return p?.skuId === item.sku_id;
    }
    if (selectedTarget.type === "wall_module") {
      const m = wallModules.find((x) => x.id === selectedTarget.moduleId);
      if (!m) return false;
      if (m.type === "shelf") return item.category === "overhead_shelf";
      if (m.type === "drawer_cabinet") return item.category === "cabinet_drawer";
      if (m.type === "glass_cabinet") return item.category === "cabinet_glass";
      if (m.type === "pegboard") return item.category === "pegboard";
    }
    return false;
  };

  const resolveVariant = (item: CatItem): ProductVariant => {
    const preferredFinish =
      item.category === "desk_top" ||
      item.category === "overhead_shelf" ||
      item.category === "cabinet_drawer" ||
      item.category === "cabinet_glass" ||
      item.category === "monitor_riser"
        ? deskTopVariantId
        : item.category === "desk_frame" || item.category === "pillar"
          ? deskFrameVariantId
          : item.defaultVariantId;
    return getVariant(item, preferredFinish);
  };

  const handleSelectOrAdd = (item: CatItem) => {
    if (item.category === "desk_top") {
      const w = item.dimensionsCm.w;
      if (w === 160 || w === 180 || w === 210 || w === 220) {
        setDeskLength(w);
        setSelectedTarget({ type: "desk_top" });
      }
      return;
    }
    if (item.category === "desk_frame" || item.category === "pillar") {
      setSelectedTarget({ type: "desk_frame" });
      return;
    }
    if (item.category === "overhead_shelf") {
      addWallModule(0, "shelf");
      return;
    }
    if (item.category === "cabinet_drawer") {
      addWallModule(0, "drawer_cabinet");
      return;
    }
    if (item.category === "cabinet_glass") {
      addWallModule(0, "glass_cabinet");
      return;
    }
    if (item.category === "pegboard") {
      addWallModule(wallBays.length > 1 ? 1 : 0, "pegboard");
      return;
    }
    quickAddPlacedItem(item.sku_id);
  };

  const handleStageDrop = (
    item: CatItem,
    clientX: number,
    clientY: number,
    rect: DOMRect
  ) => {
    const normX = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    const normY = Math.max(0.08, Math.min(0.92, (clientY - rect.top) / rect.height));
    const snap = evaluateStageDropTarget({
      skuId: item.sku_id,
      normX,
      normY,
      deskLength,
      deskDepthCm,
      wallBays,
      wallModules,
    });

    if (!snap.valid) {
      setStatusToast(`Blocked: ${snap.reason}`);
      return;
    }

    if (snap.kind === "base") {
      handleSelectOrAdd(item);
      return;
    }
    if (item.category === "overhead_shelf") {
      addWallModule(snap.bayIndex, "shelf");
      return;
    }
    if (item.category === "cabinet_drawer") {
      addWallModule(snap.bayIndex, "drawer_cabinet");
      return;
    }
    if (item.category === "cabinet_glass") {
      addWallModule(snap.bayIndex, "glass_cabinet");
      return;
    }
    if (item.category === "pegboard") {
      addWallModule(snap.bayIndex, "pegboard");
      return;
    }
    addPlacedItemAt(
      item.sku_id,
      normX * 100,
      normY * 100,
      snap.xCm,
      snap.zCm
    );
  };

  const dragCallbacksRef = useRef({
    handleSelectOrAdd,
    handleStageDrop,
    evaluateDrop: (skuId: string, normX: number, normY: number) =>
      evaluateStageDropTarget({
        skuId,
        normX,
        normY,
        deskLength,
        deskDepthCm,
        wallBays,
        wallModules,
      }),
  });
  useEffect(() => {
    dragCallbacksRef.current = {
      handleSelectOrAdd,
      handleStageDrop,
      evaluateDrop: (skuId: string, normX: number, normY: number) =>
        evaluateStageDropTarget({
          skuId,
          normX,
          normY,
          deskLength,
          deskDepthCm,
          wallBays,
          wallModules,
        }),
    };
  });

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: CatItem,
    variant: ProductVariant
  ) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let isDragging = false;
    let lastPreviewKey = "";

    const getStageRect = () => {
      const el = document.querySelector<HTMLElement>('[data-stage-dropzone="true"]');
      return el ? el.getBoundingClientRect() : null;
    };

    const isInside = (cx: number, cy: number, r: DOMRect | null) =>
      Boolean(r && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom);

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!isDragging && dist > 8) {
        isDragging = true;
        setHovered(null);
      }
      if (isDragging) {
        const rect = getStageRect();
        const overStage = isInside(ev.clientX, ev.clientY, rect);
        let snap: DragSnapEvaluation | null = null;
        if (overStage && rect) {
          const normX = Math.max(0.02, Math.min(0.98, (ev.clientX - rect.left) / rect.width));
          const normY = Math.max(0.08, Math.min(0.92, (ev.clientY - rect.top) / rect.height));
          snap = dragCallbacksRef.current.evaluateDrop(item.sku_id, normX, normY);
          // Quantize 3D dragPreview store updates (~25 steps) to prevent React thrashing
          const qKey = `${Math.round(normX * 25)}:${Math.round(normY * 18)}`;
          if (qKey !== lastPreviewKey) {
            lastPreviewKey = qKey;
            setDragPreview({ skuId: item.sku_id, normX, normY });
          }
        } else if (lastPreviewKey !== "") {
          lastPreviewKey = "";
          setDragPreview(null);
        }
        setDragState({
          item,
          variant,
          clientX: ev.clientX,
          clientY: ev.clientY,
          overStage,
          snap,
        });
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragPreview(null);
      if (isDragging) {
        const rect = getStageRect();
        if (rect && isInside(ev.clientX, ev.clientY, rect)) {
          dragCallbacksRef.current.handleStageDrop(item, ev.clientX, ev.clientY, rect);
        }
        setDragState(null);
      } else {
        dragCallbacksRef.current.handleSelectOrAdd(item);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const scrollRail = (dx: number) => {
    railRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  return (
    <section
      aria-label="Component Library"
      className="relative h-[132px] xl:h-[140px] shrink-0 border-t border-[#D8D2C7] bg-[#F6F3EC] px-4 sm:px-6 lg:px-8 pt-2 pb-2.5 flex flex-col justify-between z-20"
    >
      {/* Floating Hover Preview Popover (non-blocking) */}
      {hovered && !dragState && (
        <div
          className="pointer-events-none fixed z-40 w-[230px] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-lg transition-opacity duration-150"
          style={{
            left: Math.min(
              Math.max(12, hovered.leftPx - 45),
              typeof window !== "undefined" ? window.innerWidth - 246 : 900
            ),
            bottom: hovered.bottomPx + 8,
          }}
        >
          <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono text-[#77766F]">
            <span>{hovered.item.sku_id}</span>
            <span className="tabular-nums">
              {hovered.item.dimensionsCm.w}×{hovered.item.dimensionsCm.d}×
              {hovered.item.dimensionsCm.h}cm
            </span>
          </div>
          <div className="h-[58px] my-1 rounded-[7px] bg-[#EAE6DD]/65 border border-[#D8D2C7]/70 flex items-center justify-center p-1.5">
            <ProductIllustration item={hovered.item} variant={hovered.variant} />
          </div>
          <div className="text-[11.5px] font-semibold text-[#282A27] truncate">
            {hovered.item.editorialLabel}
          </div>
          <div className="text-[10px] text-[#77766F] truncate">
            {hovered.item.shortName} ·{" "}
            {hovered.item.isOwnedPlaceholder
              ? "Owned gear"
              : hovered.item.supplier?.observedPriceCny
                ? `1688 ${hovered.item.supplier.observedPriceCny}`
                : "1688 Pending quote"}
          </div>
        </div>
      )}

      {/* Drag-into-Stage Ghost Pill with Smart Snap Validation */}
      {dragState && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-[10px] border px-2.5 py-2 shadow-xl flex items-center gap-2 bg-[#F6F3EC] transition-colors"
          style={{
            left: dragState.clientX,
            top: dragState.clientY,
            borderColor:
              dragState.overStage && dragState.snap
                ? dragState.snap.valid
                  ? "#34483A"
                  : "#C77D5B"
                : "#D8D2C7",
          }}
        >
          <div className="w-9 h-7 flex items-center justify-center shrink-0">
            <ProductIllustration
              item={dragState.item}
              variant={dragState.variant}
            />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#282A27] whitespace-nowrap">
              {dragState.item.editorialLabel}
            </div>
            <div
              className={`text-[9.5px] font-medium whitespace-nowrap ${
                dragState.overStage && dragState.snap
                  ? dragState.snap.valid
                    ? "text-[#34483A]"
                    : "text-[#C77D5B]"
                  : "text-[#77766F]"
              }`}
            >
              {dragState.overStage && dragState.snap
                ? dragState.snap.targetLabel
                : "Drag onto Studio Stage"}
            </div>
          </div>
        </div>
      )}

      {/* Category Navigation Row */}
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Component categories"
          className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = activeCat === tab.id;
            return (
              <React.Fragment key={tab.id}>
                {tab.dividerBefore && (
                  <span
                    className="h-3.5 w-px bg-[#D8D2C7] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCat(tab.id)}
                  className={`cursor-pointer relative py-1 text-[11.5px] whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? "font-medium text-[#282A27]"
                      : "text-[#77766F] hover:text-[#282A27]"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#34483A] rounded-full" />
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <span className="hidden md:inline-flex items-center gap-1.5 text-[10.5px] text-[#77766F] tabular-nums shrink-0">
          <GripVertical className="w-3 h-3 opacity-60" />
          <span>Click or drag to stage · {filteredItems.length} SKUs</span>
        </span>
      </div>

      {/* Horizontal Card Shelf */}
      <div className="relative flex items-center gap-2">
        <button
          type="button"
          aria-label="Scroll components left"
          onClick={() => scrollRail(-320)}
          className="cursor-pointer w-7 h-7 rounded-full border border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27] flex items-center justify-center hover:border-[#34483A] shrink-0 shadow-2xs"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div
          ref={railRef}
          className="flex-1 flex items-center gap-2.5 overflow-x-auto editorial-scroll py-0.5"
        >
          {filteredItems.length === 0 ? (
            <div className="w-full py-3 text-center text-[12px] text-[#77766F]">
              No catalog SKUs match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredItems.map((item) => {
              const variant = resolveVariant(item);
              const active = isItemActive(item);
              const inspected = isItemInspected(item);
              const catInfo = catalogItemsBySku[item.sku_id];

              return (
                <button
                  key={item.sku_id}
                  type="button"
                  draggable={false}
                  data-sku-card={item.sku_id}
                  onPointerDown={(e) => handleCardPointerDown(e, item, variant)}
                  onMouseEnter={(e) => {
                    if (dragState) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHovered({
                      item,
                      variant,
                      leftPx: rect.left,
                      bottomPx: window.innerHeight - rect.top,
                    });
                  }}
                  onMouseLeave={() => setHovered(null)}
                  title={`${item.editorialLabel} · ${item.sku_id}`}
                  className={`group cursor-grab active:cursor-grabbing relative shrink-0 w-[132px] h-[78px] rounded-[9px] border px-2 py-1.5 flex flex-col items-center justify-between transition-all duration-200 select-none ${
                    inspected
                      ? "border-[#34483A] ring-[1.5px] ring-[#34483A] bg-[#EAE6DD]"
                      : active
                        ? "border-[#34483A]/55 bg-[#EAE6DD]/85"
                        : "border-[#D8D2C7] bg-[#EAE6DD]/35 hover:bg-[#EAE6DD]/80 hover:border-[#71816E]"
                  }`}
                >
                  {active && (
                    <span
                      className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                        inspected ? "bg-[#34483A]" : "bg-[#C77D5B]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="w-full h-[46px] flex items-center justify-center overflow-hidden group-hover:scale-108 transition-transform duration-200 pointer-events-none">
                    <ProductIllustration item={catInfo ?? item} variant={variant} />
                  </div>
                  <div className="w-full flex items-center justify-between gap-1 text-[10px] leading-none pointer-events-none">
                    <span className="truncate font-medium text-[#282A27]">
                      {item.editorialLabel}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] text-[#77766F] tabular-nums">
                      {item.isOwnedPlaceholder
                        ? "Owned"
                        : item.supplier?.priceBasis === "detail_sku"
                          ? `$${item.priceUsd}`
                          : `Est.$${item.priceUsd}`}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          aria-label="Scroll components right"
          onClick={() => scrollRail(320)}
          className="cursor-pointer w-7 h-7 rounded-full border border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27] flex items-center justify-center hover:border-[#34483A] shrink-0 shadow-2xs"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
