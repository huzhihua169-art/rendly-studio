"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { catalogData, catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  evaluateStageDropTarget,
  type DragSnapEvaluation,
} from "@/lib/compatibility";
import { OBSTACLE_TEMPLATES, type ObstacleTemplate } from "@/lib/sandbox";
import {
  ObstacleIllustration,
  ProductIllustration,
} from "@/components/ProductIllustration";
import { useDeskStore } from "@/store/useDeskStore";
import type { CatalogItem as CatItem, ProductVariant } from "@/types/catalog";

type BottomCategoryId = "furniture" | "decor" | "room_elements";

const CATEGORY_TABS: {
  id: BottomCategoryId;
  label: string;
  dividerBefore?: boolean;
}[] = [
  { id: "furniture", label: "Furniture" },
  { id: "decor", label: "Decor (Free)", dividerBefore: true },
  { id: "room_elements", label: "Room (Doors & Windows)", dividerBefore: true },
];

function matchesBottomCategory(item: CatItem, cat: BottomCategoryId): boolean {
  if (cat === "decor") {
    return Boolean(item.isLifeProp);
  }
  if (cat === "furniture") {
    if (item.isLifeProp) return false;
    // Hide raw structural hardware (auto-calculated by system) & duplicate shelf/desk widths
    if (item.category === "pillar" || item.category === "desk_frame") {
      return false;
    }
    if (item.category === "desk_top") {
      return item.sku_id === "RND-TOP-180";
    }
    if (item.category === "overhead_shelf") {
      return item.sku_id === "RND-SHF-80";
    }
    return true;
  }
  return false;
}

interface HoverPreviewState {
  skuOrObstacle: string;
  title: string;
  subtitle: string;
  dimsText: string;
  item?: CatItem;
  variant?: ProductVariant;
  obstacle?: ObstacleTemplate;
  leftPx: number;
  bottomPx: number;
}

interface DragState {
  dragKey: string;
  title: string;
  item?: CatItem;
  variant?: ProductVariant;
  obstacle?: ObstacleTemplate;
  clientX: number;
  clientY: number;
  overStage: boolean;
  snap: DragSnapEvaluation | null;
}

export function BottomComponentLibrary() {
  const [activeCat, setActiveCat] = useState<BottomCategoryId>("furniture");
  const [hovered, setHovered] = useState<HoverPreviewState | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const searchQuery = useDeskStore((s) => s.searchQuery);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const dragSession = useDeskStore((s) => s.dragSession);

  const setHasDesk = useDeskStore((s) => s.setHasDesk);
  const addWallModule = useDeskStore((s) => s.addWallModule);
  const addPlacedItemAt = useDeskStore((s) => s.addPlacedItemAt);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const addObstacle = useDeskStore((s) => s.addObstacle);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setDragPreview = useDeskStore((s) => s.setDragPreview);
  const setPendingDragPlacement = useDeskStore((s) => s.setPendingDragPlacement);
  const commitDragSession3D = useDeskStore((s) => s.commitDragSession3D);
  const setStatusToast = useDeskStore((s) => s.setStatusToast);

  const filteredItems = useMemo(() => {
    if (activeCat === "room_elements") return [];
    const q = searchQuery.trim().toLowerCase();
    return catalogData.items.filter((item) => {
      if (!matchesBottomCategory(item, activeCat)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.editorialLabel.toLowerCase().includes(q)
      );
    });
  }, [activeCat, searchQuery]);

  const filteredObstacles = useMemo(() => {
    if (activeCat !== "room_elements") return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OBSTACLE_TEMPLATES;
    return OBSTACLE_TEMPLATES.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.shortLabel.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q)
    );
  }, [activeCat, searchQuery]);

  const isItemActive = (item: CatItem): boolean => {
    if (item.category === "desk_top") {
      return hasDesk;
    }
    if (item.category === "desk_frame") return hasDesk;
    if (item.category === "pillar") return wallBays.length > 0;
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
      return item.category === "desk_top";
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
      if (!hasDesk) setHasDesk(true);
      setSelectedTarget({ type: "desk_top" });
      return;
    }
    if (item.category === "desk_frame") {
      if (!hasDesk) setHasDesk(true);
      setSelectedTarget({ type: "desk_frame" });
      return;
    }
    if (item.category === "pillar") {
      quickAddPlacedItem(item.sku_id);
      return;
    }
    const targetBay = wallBays[activeBayIndex] ? activeBayIndex : 0;
    if (item.category === "overhead_shelf") {
      addWallModule(targetBay, "shelf");
      return;
    }
    if (item.category === "cabinet_drawer") {
      addWallModule(targetBay, "drawer_cabinet");
      return;
    }
    if (item.category === "cabinet_glass") {
      addWallModule(targetBay, "glass_cabinet");
      return;
    }
    if (item.category === "pegboard") {
      addWallModule(targetBay, "pegboard");
      return;
    }
    quickAddPlacedItem(item.sku_id);
  };

  const handleStageDrop = (
    skuOrObsKey: string,
    clientX: number,
    clientY: number,
    rect: DOMRect,
    item?: CatItem,
    obs?: ObstacleTemplate
  ) => {
    const normX = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    const normY = Math.max(0.08, Math.min(0.92, (clientY - rect.top) / rect.height));
    const snap = evaluateStageDropTarget({
      skuId: skuOrObsKey,
      normX,
      normY,
      deskLength,
      deskDepthCm,
      wallBays,
      wallModules,
      hasDesk,
      wallWidthCm,
      ceilingHeightCm,
    });

    if (!snap.valid) {
      setStatusToast(`Blocked: ${snap.reason}`);
      return;
    }

    if (obs && snap.kind === "obstacle") {
      addObstacle(obs.type, snap.xCm, snap.yCm);
      return;
    }
    if (!item) return;

    if (snap.kind === "base") {
      handleSelectOrAdd(item);
      return;
    }
    if (item.category === "overhead_shelf") {
      addWallModule(snap.bayIndex, "shelf", snap.yCm);
      return;
    }
    if (item.category === "cabinet_drawer") {
      addWallModule(snap.bayIndex, "drawer_cabinet", snap.yCm);
      return;
    }
    if (item.category === "cabinet_glass") {
      addWallModule(snap.bayIndex, "glass_cabinet", snap.yCm);
      return;
    }
    if (item.category === "pegboard") {
      addWallModule(snap.bayIndex, "pegboard", snap.yCm);
      return;
    }
    addPlacedItemAt(
      item.sku_id,
      normX * 100,
      normY * 100,
      snap.xCm,
      snap.zCm,
      snap.kind === "shelf_prop"
        ? {
            yCm: snap.yCm,
            mountZone: "shelf",
            wallModuleId: snap.wallModuleId,
          }
        : undefined
    );
  };

  const dragCallbacksRef = useRef({
    handleSelectOrAdd,
    handleStageDrop,
    addObstacle,
    commitDragSession3D,
    evaluateDrop: (skuId: string, normX: number, normY: number) =>
      evaluateStageDropTarget({
        skuId,
        normX,
        normY,
        deskLength,
        deskDepthCm,
        wallBays,
        wallModules,
        hasDesk,
        wallWidthCm,
        ceilingHeightCm,
      }),
  });
  useEffect(() => {
    dragCallbacksRef.current = {
      handleSelectOrAdd,
      handleStageDrop,
      addObstacle,
      commitDragSession3D,
      evaluateDrop: (skuId: string, normX: number, normY: number) =>
        evaluateStageDropTarget({
          skuId,
          normX,
          normY,
          deskLength,
          deskDepthCm,
          wallBays,
          wallModules,
          hasDesk,
          wallWidthCm,
          ceilingHeightCm,
        }),
    };
  });

  const startPointerTracking = (
    e: React.PointerEvent<HTMLButtonElement>,
    payload: {
      dragKey: string;
      title: string;
      item?: CatItem;
      variant?: ProductVariant;
      obstacle?: ObstacleTemplate;
    }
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
        const is3D = useDeskStore.getState().viewDimension === "3d";
        let snap: DragSnapEvaluation | null = null;
        if (overStage && rect) {
          if (is3D) {
            setPendingDragPlacement({
              skuId: payload.dragKey,
              clientX: ev.clientX,
              clientY: ev.clientY,
            });
          } else {
            const normX = Math.max(0.02, Math.min(0.98, (ev.clientX - rect.left) / rect.width));
            const normY = Math.max(0.08, Math.min(0.92, (ev.clientY - rect.top) / rect.height));
            snap = dragCallbacksRef.current.evaluateDrop(payload.dragKey, normX, normY);
            const qKey = `${Math.round(normX * 25)}:${Math.round(normY * 18)}`;
            if (qKey !== lastPreviewKey) {
              lastPreviewKey = qKey;
              setDragPreview({ skuId: payload.dragKey, normX, normY });
            }
          }
        } else {
          if (is3D) {
            setPendingDragPlacement(null);
          } else if (lastPreviewKey !== "") {
            lastPreviewKey = "";
            setDragPreview(null);
          }
        }
        setDragState({
          dragKey: payload.dragKey,
          title: payload.title,
          item: payload.item,
          variant: payload.variant,
          obstacle: payload.obstacle,
          clientX: ev.clientX,
          clientY: ev.clientY,
          overStage,
          snap,
        });
      }
    };

    const cleanupTracking = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      window.removeEventListener("keydown", onKeyDown);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        onCancel();
      }
    };

    const onUp = (ev: PointerEvent) => {
      cleanupTracking();
      setDragPreview(null);
      const is3D = useDeskStore.getState().viewDimension === "3d";
      if (isDragging) {
        const rect = getStageRect();
        if (rect && isInside(ev.clientX, ev.clientY, rect)) {
          if (is3D) {
            // Evaluate synchronously at exact release point before committing
            setPendingDragPlacement({
              skuId: payload.dragKey,
              clientX: ev.clientX,
              clientY: ev.clientY,
            });
            dragCallbacksRef.current.commitDragSession3D();
          } else {
            dragCallbacksRef.current.handleStageDrop(
              payload.dragKey,
              ev.clientX,
              ev.clientY,
              rect,
              payload.item,
              payload.obstacle
            );
          }
        }
        setPendingDragPlacement(null);
        setDragState(null);
      } else {
        setPendingDragPlacement(null);
        if (payload.item) {
          dragCallbacksRef.current.handleSelectOrAdd(payload.item);
        } else if (payload.obstacle) {
          dragCallbacksRef.current.addObstacle(payload.obstacle.type);
        }
      }
    };

    const onCancel = () => {
      cleanupTracking();
      setDragPreview(null);
      setPendingDragPlacement(null);
      setDragState(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
    window.addEventListener("keydown", onKeyDown);
  };

  const scrollRail = (dx: number) => {
    railRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  const computeHoverAnchors = (cardRect: DOMRect) => {
    const secRect = sectionRef.current?.getBoundingClientRect();
    const bottomPx = secRect
      ? Math.max(window.innerHeight - secRect.top + 10, 150)
      : window.innerHeight - cardRect.top + 48;
    const minLeft = window.innerWidth >= 1024 ? 292 : 12;
    const leftPx = Math.min(
      Math.max(minLeft, cardRect.left - 24),
      window.innerWidth - 252
    );
    return { leftPx, bottomPx };
  };

  const totalCount = filteredItems.length + filteredObstacles.length;

  return (
    <section
      ref={sectionRef}
      aria-label="Component Library"
      className="relative h-[132px] xl:h-[140px] shrink-0 border-t border-[#D8D2C7] bg-[#F6F3EC] px-4 sm:px-6 lg:px-8 pt-2 pb-2.5 flex flex-col justify-between z-20"
    >
      {/* Floating Hover Preview Popover (always above library tabs & clear of Switch to 2D) */}
      {hovered && !dragState && (
        <div
          data-component-hover-popover="true"
          className="pointer-events-none fixed z-40 w-[235px] rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-lg transition-opacity duration-150"
          style={{
            left: hovered.leftPx,
            bottom: hovered.bottomPx,
          }}
        >
          <div className="flex items-center justify-between gap-2 text-[9.5px] font-medium text-[#77766F]">
            <span>{hovered.skuOrObstacle}</span>
            <span className="tabular-nums">{hovered.dimsText}</span>
          </div>
          <div className="h-[56px] my-1 rounded-[7px] bg-[#EAE6DD]/65 border border-[#D8D2C7]/70 flex items-center justify-center p-1.5">
            {hovered.item && hovered.variant ? (
              <ProductIllustration item={hovered.item} variant={hovered.variant} />
            ) : hovered.obstacle ? (
              <ObstacleIllustration type={hovered.obstacle.type} />
            ) : null}
          </div>
          <div className="text-[11.5px] font-semibold text-[#282A27] truncate">
            {hovered.title}
          </div>
          <div className="text-[10px] text-[#77766F] truncate">
            {hovered.subtitle}
          </div>
        </div>
      )}

      {/* Drag-into-Stage Ghost Pill with Smart Snap Validation */}
      {dragState && (() => {
        const liveValid =
          viewDimension === "3d" && dragState.overStage && dragSession
            ? dragSession.isValid
            : dragState.overStage && dragState.snap
              ? dragState.snap.valid
              : null;
        const liveLabel =
          viewDimension === "3d" && dragState.overStage && dragSession
            ? dragSession.isValid
              ? (dragSession.targetLabel ?? "Snap to stage")
              : "Invalid position"
            : dragState.overStage && dragState.snap
              ? dragState.snap.valid
                ? dragState.snap.targetLabel
                : "Invalid position"
              : "Drag onto Studio Stage";

        return (
          <div
            className="pointer-events-none fixed z-50 rounded-[10px] border px-2.5 py-2 shadow-xl flex items-center gap-2 bg-[#F6F3EC] transition-colors"
            style={{
              left: Math.min(
                typeof window !== "undefined" ? window.innerWidth - 220 : dragState.clientX + 16,
                dragState.clientX + 16
              ),
              top: Math.min(
                typeof window !== "undefined" ? window.innerHeight - 64 : dragState.clientY + 18,
                dragState.clientY + 18
              ),
              borderColor:
                liveValid === null
                  ? "#D8D2C7"
                  : liveValid
                    ? "#34483A"
                    : "#C75B4B",
            }}
          >
            <div className="w-9 h-7 flex items-center justify-center shrink-0">
              {dragState.item && dragState.variant ? (
                <ProductIllustration item={dragState.item} variant={dragState.variant} />
              ) : dragState.obstacle ? (
                <ObstacleIllustration type={dragState.obstacle.type} />
              ) : null}
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#282A27] whitespace-nowrap">
                {dragState.title}
              </div>
              <div
                className={`text-[9.5px] font-medium whitespace-nowrap ${
                  liveValid === null
                    ? "text-[#77766F]"
                    : liveValid
                      ? "text-[#34483A]"
                      : "text-[#C75B4B]"
                }`}
              >
                {liveLabel}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Category Navigation Row */}
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Component categories"
          className="flex items-center gap-3.5 sm:gap-4.5 overflow-x-auto no-scrollbar"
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
                  data-library-tab={tab.id}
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
          <span>Click or drag to stage · {totalCount} items</span>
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
          {totalCount === 0 ? (
            <div className="w-full py-3 text-center text-[12px] text-[#77766F]">
              No catalog entries match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <>
              {/* Room Obstacles (Door / Window / Bay Window / Power Outlet) */}
              {filteredObstacles.map((obs) => {
                const active = obstacles.some((o) => o.type === obs.type);
                return (
                  <button
                    key={`obs-${obs.type}`}
                    type="button"
                    draggable={false}
                    data-obstacle-card={obs.type}
                    onPointerDown={(e) =>
                      startPointerTracking(e, {
                        dragKey: `obstacle:${obs.type}`,
                        title: obs.label,
                        obstacle: obs,
                      })
                    }
                    onMouseEnter={(e) => {
                      if (dragState) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const anchors = computeHoverAnchors(rect);
                      setHovered({
                        skuOrObstacle: "Room Opening",
                        title: obs.label,
                        subtitle: `${obs.description} · Drag to wall`,
                        dimsText: `${obs.defaultWidthCm}×${obs.defaultHeightCm}cm`,
                        obstacle: obs,
                        leftPx: anchors.leftPx,
                        bottomPx: anchors.bottomPx,
                      });
                    }}
                    onMouseLeave={() => setHovered(null)}
                    className={`group cursor-grab active:cursor-grabbing relative shrink-0 w-[134px] h-[78px] rounded-[9px] border px-2 py-1.5 flex flex-col items-center justify-between transition-all duration-200 select-none ${
                      active
                        ? "border-[#34483A]/60 bg-[#EAE6DD]/85"
                        : "border-[#D8D2C7] bg-[#EAE6DD]/35 hover:bg-[#EAE6DD]/80 hover:border-[#71816E]"
                    }`}
                  >
                    {active && (
                      <span
                        className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C77D5B]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="w-full h-[46px] flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform duration-200 pointer-events-none">
                      <ObstacleIllustration type={obs.type} />
                    </div>
                    <div className="w-full flex items-center justify-between gap-1 text-[10px] leading-none pointer-events-none">
                      <span className="truncate font-medium text-[#282A27]">
                        {obs.shortLabel}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] text-[#77766F] tabular-nums">
                        {obs.defaultWidthCm}cm
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Modular Furniture & Free Decor */}
              {filteredItems.map((item) => {
                const isMergedDeskTop = item.category === "desk_top";
                const isMergedShelf = item.category === "overhead_shelf";
                const activeBayW = wallBays[activeBayIndex]?.widthCm ?? 80;
                const resolvedShelfItem = isMergedShelf
                  ? catalogItemsBySku[activeBayW === 60 ? "RND-SHF-60" : "RND-SHF-80"] ?? item
                  : item;
                const resolvedDeskItem = isMergedDeskTop
                  ? catalogItemsBySku[`RND-TOP-${deskLength}`] ?? item
                  : resolvedShelfItem;
                const displayItem = isMergedDeskTop ? resolvedDeskItem : resolvedShelfItem;
                const variant = resolveVariant(displayItem);
                const active = isItemActive(item);
                const inspected = isItemInspected(item);
                const catInfo = catalogItemsBySku[displayItem.sku_id];
                const cardLabel = isMergedDeskTop
                  ? "Desk Top"
                  : isMergedShelf
                    ? "Wall Shelf"
                    : item.shortName;
                const cardTitle = isMergedDeskTop
                  ? "Solid Wood Desk Top (120–220cm)"
                  : isMergedShelf
                    ? "Wall Shelf (Auto-fits 60 or 80cm)"
                    : item.editorialLabel;

                return (
                  <button
                    key={item.sku_id}
                    type="button"
                    draggable={false}
                    data-sku-card={item.sku_id}
                    onPointerDown={(e) =>
                      startPointerTracking(e, {
                        dragKey: displayItem.sku_id,
                        title: cardTitle,
                        item: displayItem,
                        variant,
                      })
                    }
                    onMouseEnter={(e) => {
                      if (dragState) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const anchors = computeHoverAnchors(rect);
                      setHovered({
                        skuOrObstacle: displayItem.isOwnedPlaceholder
                          ? "Free Room Decor"
                          : isMergedDeskTop
                            ? "Custom Width 120–220cm"
                            : isMergedShelf
                              ? "Auto-matches 60 / 80cm"
                              : "Modular System",
                        title: cardTitle,
                        subtitle: displayItem.isOwnedPlaceholder
                          ? "$0 Free · Fits Desk & Shelves"
                          : isMergedDeskTop
                            ? `From $290 · Frame auto-included ($${displayItem.priceUsd} top)`
                            : isMergedShelf
                              ? "From $88 · Pillars & brackets included"
                              : `$${displayItem.priceUsd} USD · Click or drag to place`,
                        dimsText: isMergedDeskTop
                          ? `${deskLength}×${deskDepthCm}×3cm`
                          : isMergedShelf
                            ? "60 / 80 × 30cm"
                            : `${displayItem.dimensionsCm.w}×${displayItem.dimensionsCm.d}×${displayItem.dimensionsCm.h}cm`,
                        item: displayItem,
                        variant,
                        leftPx: anchors.leftPx,
                        bottomPx: anchors.bottomPx,
                      });
                    }}
                    onMouseLeave={() => setHovered(null)}
                    title={cardTitle}
                    className={`group cursor-grab active:cursor-grabbing relative shrink-0 w-[134px] h-[78px] rounded-[9px] border px-2 py-1.5 flex flex-col items-center justify-between transition-all duration-200 select-none ${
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
                    <div className="w-full h-[46px] flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform duration-200 pointer-events-none">
                      <ProductIllustration item={catInfo ?? displayItem} variant={variant} />
                    </div>
                    <div className="w-full flex items-center justify-between gap-1 text-[10px] leading-none pointer-events-none">
                      <span className="truncate font-medium text-[#282A27]">
                        {cardLabel}
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[9px] tabular-nums ${
                          displayItem.isOwnedPlaceholder
                            ? "text-[#71816E] font-medium"
                            : "text-[#77766F]"
                        }`}
                      >
                        {displayItem.isOwnedPlaceholder
                          ? "Free"
                          : isMergedDeskTop
                            ? "$290+"
                            : isMergedShelf
                              ? "$88+"
                              : `$${displayItem.priceUsd}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </>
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
