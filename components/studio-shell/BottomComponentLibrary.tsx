"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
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
import { isMobileTouchDevice, useMobileLayout } from "@/lib/useMobileLayout";
import type { CatalogItem as CatItem, ProductVariant } from "@/types/catalog";

type BottomCategoryId = "furniture" | "decor" | "room";

const CATEGORY_TABS: { id: BottomCategoryId; label: string }[] = [
  { id: "furniture", label: "Furniture" },
  { id: "decor", label: "Decor (Free)" },
  { id: "room", label: "Room" },
];

function matchesBottomCategory(item: CatItem, cat: BottomCategoryId): boolean {
  if (cat === "decor") {
    return Boolean(item.isLifeProp);
  }
  if (cat === "furniture") {
    if (item.isLifeProp) return false;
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

export function BottomComponentLibrary({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [activeCat, setActiveCat] = useState<BottomCategoryId>("furniture");
  const [dragState, setDragState] = useState<DragState | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const { isMobile, isTouchUi } = useMobileLayout();

  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const dragSession = useDeskStore((s) => s.dragSession);

  const setWallWidthCm = useDeskStore((s) => s.setWallWidthCm);
  const setCeilingHeightCm = useDeskStore((s) => s.setCeilingHeightCm);
  const setMountMode = useDeskStore((s) => s.setMountMode);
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
    if (activeCat === "room") return [];
    return catalogData.items.filter((item) =>
      matchesBottomCategory(item, activeCat)
    );
  }, [activeCat]);

  const isItemActive = (item: CatItem): boolean => {
    if (item.category === "desk_top" || item.category === "desk_frame") {
      return hasDesk;
    }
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
    if (selectedTarget.type === "instance") {
      const p = placedItems.find(
        (x) => x.instanceId === selectedTarget.instanceId
      );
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

  // Mobile / touch one-tap placement: smart auto-snap + clear toast, fold tray back so user sees result
  const handleMobileTapAdd = (payload: { item?: CatItem; obstacle?: ObstacleTemplate }) => {
    if (payload.obstacle) {
      addObstacle(payload.obstacle.type);
    } else if (payload.item) {
      handleSelectOrAdd(payload.item);
    }
    const st = useDeskStore.getState();
    if (st.selectedTarget) st.setSelectedTarget(null);
    setDragPreview(null);
    setPendingDragPlacement(null);
    if (!collapsed) onToggleCollapse();
  };

  const handleStageDrop = (
    skuOrObsKey: string,
    clientX: number,
    clientY: number,
    rect: DOMRect,
    item?: CatItem,
    obs?: ObstacleTemplate
  ) => {
    const normX = Math.max(
      0.02,
      Math.min(0.98, (clientX - rect.left) / rect.width)
    );
    const normY = Math.max(
      0.08,
      Math.min(0.92, (clientY - rect.top) / rect.height)
    );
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
    if (isMobileTouchDevice()) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    let isDragging = false;
    let lastPreviewKey = "";

    const getStageRect = () => {
      const el = document.querySelector<HTMLElement>(
        '[data-stage-dropzone="true"]'
      );
      return el ? el.getBoundingClientRect() : null;
    };

    const isInside = (cx: number, cy: number, r: DOMRect | null) =>
      Boolean(r && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom);

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!isDragging && dist > 8) {
        isDragging = true;
      }
      if (!isDragging) return;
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
          const normX = Math.max(
            0.02,
            Math.min(0.98, (ev.clientX - rect.left) / rect.width)
          );
          const normY = Math.max(
            0.08,
            Math.min(0.92, (ev.clientY - rect.top) / rect.height)
          );
          snap = dragCallbacksRef.current.evaluateDrop(
            payload.dragKey,
            normX,
            normY
          );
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
    };

    const cleanupTracking = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      window.removeEventListener("keydown", onKeyDown);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onCancel();
    };

    const onUp = (ev: PointerEvent) => {
      cleanupTracking();
      setDragPreview(null);
      const is3D = useDeskStore.getState().viewDimension === "3d";
      if (isDragging) {
        const rect = getStageRect();
        if (rect && isInside(ev.clientX, ev.clientY, rect)) {
          if (is3D) {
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

  return (
    <section
      aria-label="Floating Component Tray"
      className="pointer-events-auto relative flex flex-col items-center w-full md:w-auto max-w-[calc(100vw-24px)]"
    >
      {/* Drag-into-Stage Ghost Pill */}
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
              ? (dragSession.targetLabel ?? "Drop to place")
              : "Invalid spot"
            : dragState.overStage && dragState.snap
              ? dragState.snap.valid
                ? dragState.snap.targetLabel
                : "Invalid spot"
              : "Drag into room";

        return (
          <div
            className="pointer-events-none fixed z-50 rounded-2xl border px-3 py-2 shadow-xl flex items-center gap-2.5 bg-[#F6F3EC]/95 backdrop-blur-md"
            style={{
              left: Math.min(
                typeof window !== "undefined"
                  ? window.innerWidth - 220
                  : dragState.clientX + 16,
                dragState.clientX + 16
              ),
              top: Math.min(
                typeof window !== "undefined"
                  ? window.innerHeight - 64
                  : dragState.clientY + 18,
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
                <ProductIllustration
                  item={dragState.item}
                  variant={dragState.variant}
                />
              ) : dragState.obstacle ? (
                <ObstacleIllustration type={dragState.obstacle.type} />
              ) : null}
            </div>
            <div>
              <div className="text-[11.5px] font-semibold text-[#282A27] whitespace-nowrap">
                {dragState.title}
              </div>
              <div
                className={`text-[10px] font-medium whitespace-nowrap ${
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

      {/* Main Frosted Glass Floating Tray */}
      <div
        data-mobile-tray-state={collapsed ? "collapsed" : "expanded"}
        className={`apple-glass transition-all duration-[240ms] apple-ease overflow-hidden ${
          collapsed
            ? "rounded-full px-1.5 md:px-2 py-1.5 max-w-full"
            : "rounded-[22px] md:rounded-2xl w-full md:w-[min(888px,calc(100vw-24px))] max-h-[44dvh] md:max-h-none flex flex-col"
        }`}
      >
        {/* Tab Row + Collapse Handle */}
        <div
          className={`flex items-center justify-between gap-1.5 md:gap-2 shrink-0 ${
            collapsed ? "" : "px-2.5 md:px-3 pt-2.5 pb-1.5"
          }`}
        >
          <div
            role="tablist"
            aria-label="Library tabs"
            className="flex items-center gap-0.5 md:gap-1 overflow-x-auto no-scrollbar"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = !collapsed && activeCat === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  data-library-tab={tab.id}
                  onClick={() => {
                    if (collapsed) {
                      setActiveCat(tab.id);
                      onToggleCollapse();
                    } else if (isMobile && activeCat === tab.id) {
                      onToggleCollapse();
                    } else {
                      setActiveCat(tab.id);
                    }
                  }}
                  className={`cursor-pointer h-9 md:h-8 px-3.5 md:px-4 rounded-full text-[12px] font-medium whitespace-nowrap transition-all duration-200 apple-ease ${
                    active
                      ? "bg-[#34483A] text-[#F6F3EC] shadow-[0_3px_10px_rgba(52,72,58,0.2)]"
                      : "text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/70"
                  }`}
                >
                  {tab.id === "decor" ? (
                    <>
                      <span className="md:hidden">Decor</span>
                      <span className="hidden md:inline">Decor (Free)</span>
                    </>
                  ) : (
                    tab.label
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-dock-collapse-toggle="true"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand item tray" : "Collapse item tray"}
            title={collapsed ? "Expand tray" : "Collapse tray"}
            className="cursor-pointer w-8 h-8 rounded-full text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/75 inline-flex items-center justify-center shrink-0 transition-colors"
          >
            {collapsed ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Tray Body */}
        {!collapsed && (
          <div className="px-2.5 md:px-3 pb-3 pt-1 overflow-y-auto ios-scroll overscroll-contain touch-pan-y min-h-0">
            {activeCat === "room" ? (
              <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-3 md:overflow-x-auto no-scrollbar py-1">
                {/* Wall width slider */}
                <div className="shrink-0 w-full md:w-[176px] rounded-xl border border-[#D8D2C7]/75 bg-[#EAE6DD]/45 px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#77766F] font-medium">
                      Wall Width
                    </span>
                    <span className="font-semibold text-[#282A27] tabular-nums">
                      {wallWidthCm}cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={400}
                    step={5}
                    value={wallWidthCm}
                    onChange={(e) => setWallWidthCm(Number(e.target.value))}
                    aria-label="Wall width in cm"
                    className="w-full accent-[#34483A] cursor-pointer"
                  />
                </div>

                {/* Quick Room Toggles (Desk, Mounting, Ceiling) */}
                <div className="shrink-0 flex flex-wrap md:flex-col items-center md:items-start gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHasDesk(!hasDesk)}
                      className={`cursor-pointer h-7 px-3 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                        hasDesk
                          ? "bg-[#34483A] text-[#F6F3EC]"
                          : "bg-[#EAE6DD]/80 text-[#77766F] hover:text-[#282A27]"
                      }`}
                    >
                      {hasDesk ? "Desk On" : "Wall-Only"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMountMode(
                          mountMode === "wall_track"
                            ? "floor_tension"
                            : "wall_track"
                        )
                      }
                      className="cursor-pointer h-7 px-3 rounded-full bg-[#EAE6DD]/80 hover:bg-[#E4DED2] text-[#282A27] text-[11px] font-medium whitespace-nowrap transition-colors"
                    >
                      {mountMode === "floor_tension" ? "Tension" : "Wall Rail"}
                    </button>
                  </div>
                  <div className="flex items-center gap-1 tabular-nums">
                    {[240, 260, 280].map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setCeilingHeightCm(ch)}
                        className={`cursor-pointer h-6 px-2.5 rounded-full text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                          ceilingHeightCm === ch
                            ? "bg-[#282A27] text-[#F6F3EC]"
                            : "bg-[#EAE6DD]/70 text-[#77766F] hover:text-[#282A27]"
                        }`}
                      >
                        {ch}cm
                      </button>
                    ))}
                  </div>
                </div>

                {/* Openings (Door, Window, Bay Window, Outlet): 4-up grid on mobile, row on desktop */}
                <div className="grid grid-cols-4 gap-2 md:flex md:items-center shrink-0 w-full md:w-auto">
                  {OBSTACLE_TEMPLATES.map((obs) => {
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
                        onClick={() => {
                          if (isMobileTouchDevice()) {
                            handleMobileTapAdd({ obstacle: obs });
                          }
                        }}
                        className={`group ${isTouchUi ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"} relative w-full md:w-[108px] md:shrink-0 h-[68px] md:h-[72px] rounded-xl border px-1.5 md:px-2 py-1.5 flex flex-col items-center justify-between transition-all duration-150 select-none ${
                          active
                            ? "border-[#34483A]/60 bg-[#EAE6DD]/90"
                            : "border-[#D8D2C7]/80 bg-[#F6F3EC]/70 hover:bg-[#EAE6DD]/80 hover:border-[#71816E]"
                        }`}
                      >
                        {active && (
                          <span
                            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C77D5B]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="w-full h-[42px] flex items-center justify-center overflow-hidden pointer-events-none group-hover:scale-105 transition-transform duration-150">
                          <ObstacleIllustration type={obs.type} />
                        </div>
                        <span className="text-[10.5px] font-medium text-[#282A27] leading-none whitespace-nowrap pointer-events-none">
                          {obs.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                ref={railRef}
                className="flex items-center gap-2 overflow-x-auto touch-pan-x no-scrollbar py-0.5"
              >
                {filteredItems.map((item) => {
                  const isMergedDeskTop = item.category === "desk_top";
                  const isMergedShelf = item.category === "overhead_shelf";
                  const activeBayW = wallBays[activeBayIndex]?.widthCm ?? 80;
                  const resolvedShelfItem = isMergedShelf
                    ? catalogItemsBySku[
                        activeBayW === 60 ? "RND-SHF-60" : "RND-SHF-80"
                      ] ?? item
                    : item;
                  const displayItem = isMergedDeskTop
                    ? catalogItemsBySku[`RND-TOP-${deskLength}`] ?? item
                    : resolvedShelfItem;
                  const variant = resolveVariant(displayItem);
                  const active = isItemActive(item);
                  const inspected = isItemInspected(item);
                  const catInfo = catalogItemsBySku[displayItem.sku_id];
                  const cardLabel = isMergedDeskTop
                    ? "Desk Top"
                    : isMergedShelf
                      ? "Wall Shelf"
                      : item.shortName;

                  return (
                    <button
                      key={item.sku_id}
                      type="button"
                      draggable={false}
                      data-sku-card={item.sku_id}
                      onPointerDown={(e) =>
                        startPointerTracking(e, {
                          dragKey: displayItem.sku_id,
                          title: cardLabel,
                          item: displayItem,
                          variant,
                        })
                      }
                      onClick={() => {
                        if (isMobileTouchDevice()) {
                          handleMobileTapAdd({ item });
                        }
                      }}
                      title={
                        displayItem.isOwnedPlaceholder
                          ? `${cardLabel} · Free Decor`
                          : `${cardLabel} · $${displayItem.priceUsd}`
                      }
                      className={`group ${isTouchUi ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"} relative shrink-0 w-[134px] h-[76px] rounded-xl border px-2.5 py-1.5 flex flex-col items-center justify-between transition-all duration-150 select-none ${
                        inspected
                          ? "border-[#34483A] ring-[1.5px] ring-[#34483A] bg-[#EAE6DD]"
                          : active
                            ? "border-[#34483A]/45 bg-[#EAE6DD]/85"
                            : "border-[#D8D2C7]/80 bg-[#F6F3EC]/70 hover:bg-[#EAE6DD]/85 hover:border-[#71816E]"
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
                      <div className="w-full h-[44px] flex items-center justify-center overflow-hidden pointer-events-none group-hover:scale-105 transition-transform duration-150">
                        <ProductIllustration
                          item={catInfo ?? displayItem}
                          variant={variant}
                        />
                      </div>
                      <div className="w-full flex items-center justify-between gap-1 text-[10px] leading-none pointer-events-none">
                        <span className="truncate font-medium text-[#282A27]">
                          {cardLabel}
                        </span>
                        <span
                          className={`shrink-0 text-[9.5px] tabular-nums ${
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
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
