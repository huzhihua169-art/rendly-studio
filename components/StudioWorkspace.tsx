"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, Box, Plus, RotateCcw, Square } from "lucide-react";
import { TopLeftIsland } from "@/components/studio-shell/TopLeftIsland";
import { TopRightIsland } from "@/components/studio-shell/TopRightIsland";
import { Elevation2DView } from "@/components/studio-shell/Elevation2DView";
import { BottomComponentLibrary } from "@/components/studio-shell/BottomComponentLibrary";
import { FloatingModuleInspector } from "@/components/studio-shell/FloatingModuleInspector";
import { MobileBottomSheet } from "@/components/studio-shell/MobileBottomSheet";
import { OnboardingModal } from "@/components/studio-shell/OnboardingModal";
import { useMobileLayout } from "@/lib/useMobileLayout";
import { formatLength } from "@/lib/units";
import { useLocaleStore } from "@/store/useLocaleStore";
import { catalogItemsBySku } from "@/lib/catalog";
import { detectRoomCollisions, ROOM_SETUPS } from "@/lib/sandbox";
import { buildingDragState } from "@/lib/building/snapEngine3D";
import { computeBomSummary, useDeskStore } from "@/store/useDeskStore";
import type { RoomSetupId } from "@/types/catalog";

let cachedWebGLSupport: boolean | null = null;

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    (gl as WebGLRenderingContext)
      .getExtension("WEBGL_lose_context")
      ?.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

const PRESET_ALIASES: Record<string, RoomSetupId> = {
  minimal_work: "minimal_work",
  minimalist: "minimal_work",
  gaming_audio: "gaming_audio",
  gaming: "gaming_audio",
  audio: "gaming_audio",
  renter_study: "renter_study",
  renter: "renter_study",
  study: "renter_study",
  creator_pegboard: "creator_pegboard",
  pegboard: "creator_pegboard",
  gaming_work: "minimal_work",
  creator: "creator_pegboard",
  living_media: "creator_pegboard",
  living: "creator_pegboard",
  vinyl: "creator_pegboard",
  compact_studio: "renter_study",
  compact: "renter_study",
  blank_wall: "blank_wall",
  empty: "blank_wall",
};

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

const StudioCanvas = dynamic(
  () =>
    import("@/components/studio3d/StudioCanvas").then((m) => m.StudioCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="pointer-events-none w-full h-full flex flex-col items-center justify-center bg-[#F5F2EB] text-[#77766F]">
        <div className="text-[22px] font-semibold tracking-tight text-[#282A27]">
          rendly
        </div>
        <div className="mt-2 text-[11px] tracking-[0.16em] uppercase text-[#77766F]">
          Preparing your space…
        </div>
      </div>
    ),
  }
);

export function StudioWorkspace() {
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const toggleViewDimension = useDeskStore((s) => s.toggleViewDimension);
  const dragPreview = useDeskStore((s) => s.dragPreview);
  const dragSession = useDeskStore((s) => s.dragSession);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);
  const statusToast = useDeskStore((s) => s.statusToast);
  const tapToPlaceSku = useDeskStore((s) => s.tapToPlaceSku);
  const cancelTapToPlace = useDeskStore((s) => s.cancelTapToPlace);

  const resetCameraView = useDeskStore((s) => s.resetCameraView);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const setOnboardingOpen = useDeskStore((s) => s.setOnboardingOpen);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setHasDesk = useDeskStore((s) => s.setHasDesk);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const removeObstacle = useDeskStore((s) => s.removeObstacle);
  const undo = useDeskStore((s) => s.undo);
  const redo = useDeskStore((s) => s.redo);
  const setViewDimension = useDeskStore((s) => s.setViewDimension);
  const setStatusToast = useDeskStore((s) => s.setStatusToast);
  const clearStatusToast = useDeskStore((s) => s.clearStatusToast);
  const applyRoomSetup = useDeskStore((s) => s.applyRoomSetup);
  const hydrateFromQuery = useDeskStore((s) => s.hydrateFromQuery);

  const { isMobile } = useMobileLayout();
  const unit = useLocaleStore((s) => s.unit);
  const locale = useLocaleStore((s) => s.locale);
  // Default tray state is derived: collapsed on mobile (<768px), expanded on desktop unless user toggles.
  const [dockOverride, setDockOverride] = useState<boolean | null>(null);
  const dockCollapsed = dockOverride ?? isMobile;
  const handleToggleDock = useCallback(() => {
    setDockOverride((prev) => !(prev ?? isMobile));
  }, [isMobile]);
  const [hintDismissed, setHintDismissed] = useState(false);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);

  const threeReadyRef = useRef(false);
  const hydratedQueryRef = useRef(false);
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted
  );
  const webglAvailable = isClient ? detectWebGLSupport() : false;

  // Dual-entry initialization:
  // Entry A: ?cfg=<...> or ?preset=<setupId> -> skip onboarding, jump straight to 3D room
  // Entry B: No params -> show centered 2-step onboarding modal over blurred 3D room
  useEffect(() => {
    if (!isClient || hydratedQueryRef.current) return;
    hydratedQueryRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const cfg = params.get("cfg");
    const presetRaw = params.get("preset");
    if (cfg) {
      const ok = hydrateFromQuery(cfg);
      if (ok) {
        setOnboardingOpen(false);
        return;
      }
    }
    if (presetRaw) {
      const key = presetRaw.trim().toLowerCase();
      const matched =
        PRESET_ALIASES[key] ??
        ROOM_SETUPS.find((s) => s.id === key)?.id;
      if (matched) {
        applyRoomSetup(matched);
        setOnboardingOpen(false);
        return;
      }
    }
    setOnboardingOpen(true);
  }, [isClient, hydrateFromQuery, applyRoomSetup, setOnboardingOpen]);

  // Dismiss subtle first-visit interaction hint after first pointer move / touch
  useEffect(() => {
    if (!isClient || onboardingOpen || hintDismissed) return;
    const dismiss = () => setHintDismissed(true);
    window.addEventListener("pointermove", dismiss, { once: true, passive: true });
    window.addEventListener("pointerdown", dismiss, { once: true, passive: true });
    window.addEventListener("wheel", dismiss, { once: true, passive: true });
    return () => {
      window.removeEventListener("pointermove", dismiss);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("wheel", dismiss);
    };
  }, [isClient, onboardingOpen, hintDismissed]);

  const handleFallbackTo2D = useCallback(
    (reason: string) => {
      threeReadyRef.current = false;
      setViewDimension("2d");
      setStatusToast(reason);
    },
    [setStatusToast, setViewDimension]
  );

  useEffect(() => {
    if (!isClient) return;
    if (!detectWebGLSupport() && viewDimension === "3d") {
      handleFallbackTo2D("Switched to interactive 2D view");
    }
  }, [isClient, viewDimension, handleFallbackTo2D]);

  useEffect(() => {
    if (!isClient || viewDimension !== "3d" || !detectWebGLSupport()) {
      threeReadyRef.current = false;
      return;
    }
    threeReadyRef.current = false;
    const timer = window.setTimeout(() => {
      if (!threeReadyRef.current) {
        handleFallbackTo2D("Switched to instant 2D view");
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [isClient, viewDimension, handleFallbackTo2D]);

  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => clearStatusToast(), 2400);
    return () => clearTimeout(t);
  }, [statusToast, clearStatusToast]);

  // Global keyboard shortcuts (Undo / Redo / Delete / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useDeskStore.getState();

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }

      if (e.key === "Escape") {
        if (
          state.dragSession ||
          state.pendingDragPlacement ||
          buildingDragState.draggingExisting ||
          buildingDragState.draggingFromLibrary ||
          Date.now() - buildingDragState.lastDragEndAt < 200
        ) {
          return;
        }
        if (state.tapToPlaceSku) {
          state.cancelTapToPlace();
        } else if (state.onboardingOpen) {
          setOnboardingOpen(false);
        } else if (state.bomDrawerOpen) {
          setBomDrawerOpen(false);
        } else if (state.posterModalOpen) {
          setPosterModalOpen(false);
        } else if (state.selectedTarget) {
          setSelectedTarget(null);
        }
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        !state.bomDrawerOpen &&
        !state.posterModalOpen &&
        !state.onboardingOpen &&
        state.selectedTarget
      ) {
        e.preventDefault();
        const sel = state.selectedTarget;
        if (sel.type === "wall_module") removeWallModule(sel.moduleId);
        else if (sel.type === "instance") removePlacedItem(sel.instanceId);
        else if (sel.type === "obstacle") removeObstacle(sel.obstacleId);
        else if (sel.type === "desk_top") setHasDesk(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    undo,
    redo,
    setOnboardingOpen,
    setBomDrawerOpen,
    setPosterModalOpen,
    setSelectedTarget,
    removeWallModule,
    removePlacedItem,
    removeObstacle,
    setHasDesk,
  ]);

  const bom = useMemo(
    () =>
      computeBomSummary({
        hasDesk,
        deskPhase,
        deskLength,
        deskDepthCm,
        deskTopVariantId,
        deskFrameVariantId,
        wallBays,
        wallModules,
        placedItems,
      }),
    [
      hasDesk,
      deskPhase,
      deskLength,
      deskDepthCm,
      deskTopVariantId,
      deskFrameVariantId,
      wallBays,
      wallModules,
      placedItems,
    ]
  );

  const collision = useMemo(
    () =>
      detectRoomCollisions({
        obstacles,
        wallBays,
        wallModules,
        pillarHeightCm,
        mountMode,
        ceilingHeightCm,
        hasDesk,
        deskLength,
        deskOffsetXCm,
      }),
    [
      obstacles,
      wallBays,
      wallModules,
      pillarHeightCm,
      mountMode,
      ceilingHeightCm,
      hasDesk,
      deskLength,
      deskOffsetXCm,
    ]
  );

  const activeErrorMsg =
    dragSession && !dragSession.isValid && dragSession.invalidReason
      ? dragSession.invalidReason
      : collision.messages.length > 0
        ? collision.messages[0]
        : null;

  return (
    <div
      data-studio-root="true"
      className="fixed inset-0 w-full h-dvh overflow-hidden bg-[#F5F2EB] text-[#181A18] select-none"
    >
      {/* 100% Full-Screen Spatial Stage (3D Room or Instant 2D Fallback) */}
      <section
        aria-label="Spatial Room Stage"
        data-stage-dropzone="true"
        className={`absolute inset-0 w-full h-full transition-shadow duration-200 ${
          dragPreview || dragSession
            ? "ring-2 ring-inset ring-[#2F3E30]/28"
            : ""
        }`}
      >
        {viewDimension === "2d" || !webglAvailable ? (
          <Elevation2DView />
        ) : (
          <StudioCanvas
            onReady={() => {
              threeReadyRef.current = true;
            }}
            onFallback={handleFallbackTo2D}
          />
        )}
      </section>

      {/* Island 1 (Top-Left) & Island 2 (Top-Right) */}
      {!onboardingOpen && (
        <div className="pointer-events-none fixed safe-top-islands z-30 flex items-center justify-between gap-2">
          <TopLeftIsland />
          <TopRightIsland phase1TotalUsd={bom.phase1TotalUsd} />
        </div>
      )}

      {/* Contextual Single-Line On-Select Pill (own row below top islands — zero 1280px collision) */}
      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && (
        <div
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[calc(100vw-24px)] md:max-w-[calc(100vw-40px)] ${
            tapToPlaceSku
              ? "top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] md:top-[68px] z-30"
              : "top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] md:top-[68px] z-25"
          }`}
        >
          {tapToPlaceSku ? (
            <div
              data-tap-place-pill="true"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto animate-apple-pop min-h-[44px] pl-3.5 pr-1.5 rounded-full border border-[#B7CDB9]/85 bg-[#FAF8F4]/95 backdrop-blur-md shadow-[0_8px_26px_rgba(47,74,55,0.14)] inline-flex items-center gap-2.5 max-w-full"
            >
              <span className="w-5 h-5 rounded-full bg-[#3F664B] text-[#FAF8F4] inline-flex items-center justify-center shrink-0">
                <Plus className="w-3.5 h-3.5" />
              </span>
              <span className="text-[12.5px] font-medium text-[#282A27] truncate">
                Tap a + spot to place{" "}
                <span className="font-semibold text-[#2F4A37]">
                  {tapToPlaceSku.startsWith("RND-SHF-") || tapToPlaceSku.startsWith("RND-USHF-")
                    ? "U-Shelf"
                    : tapToPlaceSku.startsWith("RND-SLNT-")
                      ? "Display Shelf"
                      : tapToPlaceSku.startsWith("RND-PEG-")
                        ? "Pegboard"
                        : tapToPlaceSku.startsWith("RND-RAILBAR-")
                          ? "Rail Bar"
                          : catalogItemsBySku[tapToPlaceSku]?.shortName ?? "item"}
                </span>
              </span>
              <button
                type="button"
                data-tap-place-cancel="true"
                onClick={() => cancelTapToPlace()}
                className="cursor-pointer h-9 px-3.5 rounded-full bg-[#F5F2EB] hover:bg-[#E4DED2] text-[#282A27] text-[12px] font-semibold shrink-0 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : activeErrorMsg ? (
            <div
              data-collision-alert="true"
              data-drag-invalid-alert={
                dragSession && !dragSession.isValid ? "true" : undefined
              }
              className="pointer-events-none animate-apple-pop h-9 px-4 rounded-full border border-[#C75B4B]/45 bg-[#FDF5F3]/92 backdrop-blur-md text-[11.5px] font-medium text-[#A43B2C] shadow-[0_8px_24px_rgba(164,59,44,0.12)] inline-flex items-center gap-1.5 whitespace-nowrap max-w-full"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#C75B4B]" />
              <span className="truncate">{activeErrorMsg}</span>
            </div>
          ) : (
            !isMobile && <FloatingModuleInspector />
          )}
        </div>
      )}

      {/* Mobile Bottom-Thumb Control Sheet (never blocks 3D room above) */}
      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && (
        <MobileBottomSheet />
      )}

      {/* Subtle Toast Notification (only transient feedback, fades cleanly) */}
      {statusToast &&
        !tapToPlaceSku &&
        !onboardingOpen &&
        !bomDrawerOpen &&
        !posterModalOpen &&
        !(isMobile && activeErrorMsg) && (
          <div
            className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#2F3E30]/92 backdrop-blur-md text-[#FAF8F4] text-[11.5px] font-medium shadow-[0_8px_22px_rgba(30,36,31,0.16)] whitespace-nowrap animate-apple-pop max-w-[calc(100vw-24px)] truncate ${
              isMobile
                ? "top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] z-40"
                : dockCollapsed
                  ? "bottom-[116px] md:bottom-[76px]"
                  : "bottom-[208px] md:bottom-[178px]"
            }`}
          >
            {statusToast}
          </div>
        )}

      {/* First-Visit Interaction Hint (desktop only, fades out after first pointer move) */}
      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && !hintDismissed && !statusToast && (
        <div
          data-interaction-hint="true"
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-10 px-4 py-1 rounded-full bg-[#FAF8F4]/72 backdrop-blur-sm text-[11px] font-medium text-[#77766F] whitespace-nowrap transition-opacity duration-500 apple-ease hidden md:block ${
            dockCollapsed ? "bottom-[76px]" : "bottom-[176px]"
          }`}
        >
          Drag items to move · Drag background to rotate · Scroll to zoom
        </div>
      )}

      {/* Island 3 (Bottom-Center Floating Tray: Furniture / Decor (Free) / Room) */}
      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && (
        <div className="pointer-events-none fixed bottom-safe-tray inset-x-0 z-20 flex justify-center px-3">
          <BottomComponentLibrary
            collapsed={dockCollapsed}
            onToggleCollapse={handleToggleDock}
          />
        </div>
      )}

      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && (
        <div
          className={`pointer-events-auto fixed left-3 md:left-5 z-20 apple-glass rounded-full px-3 h-9 hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-[#77766F] transition-[bottom] duration-[240ms] apple-ease ${
            dockCollapsed ? "bottom-[72px] md:bottom-4" : "bottom-[164px] md:bottom-4"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F3E30]" aria-hidden="true" />
          <span>
            {hasDesk
              ? `${locale === "zh" ? "参考桌面" : "Ref Desk"} · ${formatLength(deskLength, unit, { compact: true })} · $0`
              : locale === "zh"
                ? "纯墙面模式"
                : "Wall Only"}
          </span>
        </div>
      )}

      {/* Corner Utility (Reset View + 2D / 3D): non-conflicting spot above bottom bar */}
      {!onboardingOpen && !bomDrawerOpen && !posterModalOpen && (
        <div
          className={`pointer-events-auto fixed right-3 md:right-5 z-20 apple-glass rounded-full p-1 flex items-center gap-0.5 transition-[bottom] duration-[240ms] apple-ease ${
            isMobile
              ? selectedTarget || !dockCollapsed
                ? "hidden"
                : "bottom-mobile-utility"
              : dockCollapsed
                ? "bottom-[72px] md:bottom-4"
                : "bottom-[164px] md:bottom-4"
          }`}
        >
          <button
            type="button"
            onClick={resetCameraView}
            title="Reset View"
            aria-label="Reset View"
            className="cursor-pointer h-8 px-2.5 md:px-3 rounded-full text-[11.5px] font-medium text-[#282A27] hover:bg-[#E4DED2]/80 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#77766F]" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            data-toggle-view-dim="true"
            onClick={toggleViewDimension}
            aria-label={viewDimension === "2d" ? "Switch to 3D" : "Switch to 2D"}
            className={`cursor-pointer h-8 px-3 md:px-3.5 rounded-full text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              viewDimension === "2d"
                ? "bg-[#2F3E30] text-[#FAF8F4]"
                : "text-[#181A18] hover:bg-[#EBF0EA]/70"
            }`}
          >
            {viewDimension === "2d" ? (
              <>
                <Box className="w-3.5 h-3.5" />
                <span>3D</span>
              </>
            ) : (
              <>
                <Square className="w-3.5 h-3.5 text-[#77766F]" />
                <span>2D</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Dual-Entry Onboarding Modal (Entry B only; Entry A skips automatically) */}
      <OnboardingModal />
    </div>
  );
}
