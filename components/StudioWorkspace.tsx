"use client";

import React, { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Grid3x3,
  Hand,
  Lightbulb,
  Move3d,
  Plus,
  RotateCcw,
  Ruler,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { TopNav } from "@/components/studio-shell/TopNav";
import { LeftGuidanceRail } from "@/components/studio-shell/LeftGuidanceRail";
import { Elevation2DView } from "@/components/studio-shell/Elevation2DView";
import { RightConfigPanel } from "@/components/studio-shell/RightConfigPanel";
import { BottomComponentLibrary } from "@/components/studio-shell/BottomComponentLibrary";
import { FloatingModuleInspector } from "@/components/studio-shell/FloatingModuleInspector";
import { detectRoomCollisions, ROOM_SETUPS } from "@/lib/sandbox";
import { buildingDragState } from "@/lib/building/snapEngine3D";
import {
  computeBomSummary,
  useDeskStore,
  type CameraPreset,
} from "@/store/useDeskStore";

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

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

const StudioCanvas = dynamic(
  () =>
    import("@/components/studio3d/StudioCanvas").then((m) => m.StudioCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="pointer-events-none w-full h-full flex flex-col items-center justify-center bg-[#EAE6DD] text-[#77766F]">
        <div className="text-[24px] font-semibold tracking-tight text-[#282A27]">
          Rendly Studio
        </div>
        <div className="mt-2 text-[11px] tracking-[0.16em] uppercase text-[#77766F]">
          Loading 3D Room Canvas…
        </div>
      </div>
    ),
  }
);

export function StudioWorkspace() {
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const toggleViewDimension = useDeskStore((s) => s.toggleViewDimension);
  const cameraPreset = useDeskStore((s) => s.cameraPreset);
  const orbitTool = useDeskStore((s) => s.orbitTool);
  const showEditGrid = useDeskStore((s) => s.showEditGrid);
  const dragPreview = useDeskStore((s) => s.dragPreview);
  const dragSession = useDeskStore((s) => s.dragSession);
  const showRulers = useDeskStore((s) => s.showRulers);
  const lampOn = useDeskStore((s) => s.lampOn);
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
  const statusToast = useDeskStore((s) => s.statusToast);

  const setCameraPreset = useDeskStore((s) => s.setCameraPreset);
  const resetCameraView = useDeskStore((s) => s.resetCameraView);
  const setOrbitTool = useDeskStore((s) => s.setOrbitTool);
  const setShowEditGrid = useDeskStore((s) => s.setShowEditGrid);
  const triggerCameraZoom = useDeskStore((s) => s.triggerCameraZoom);
  const setShowRulers = useDeskStore((s) => s.setShowRulers);
  const setLampOn = useDeskStore((s) => s.setLampOn);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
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
  const addWallBay = useDeskStore((s) => s.addWallBay);
  const hydrateFromQuery = useDeskStore((s) => s.hydrateFromQuery);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const threeReadyRef = useRef(false);
  const hydratedQueryRef = useRef(false);
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted
  );
  const webglAvailable = isClient ? detectWebGLSupport() : false;

  useEffect(() => {
    if (!isClient || hydratedQueryRef.current) return;
    hydratedQueryRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const cfg = params.get("cfg");
    if (cfg) {
      hydrateFromQuery(cfg);
    }
  }, [isClient, hydrateFromQuery]);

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
    const t = setTimeout(() => clearStatusToast(), 2600);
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
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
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
        if (state.bomDrawerOpen) {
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
        state.selectedTarget
      ) {
        e.preventDefault();
        const sel = state.selectedTarget;
        if (sel.type === "wall_module") {
          removeWallModule(sel.moduleId);
        } else if (sel.type === "instance") {
          removePlacedItem(sel.instanceId);
        } else if (sel.type === "obstacle") {
          removeObstacle(sel.obstacleId);
        } else if (sel.type === "desk_top") {
          setHasDesk(false);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    undo,
    redo,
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
      }),
    [obstacles, wallBays, wallModules, pillarHeightCm, mountMode, ceilingHeightCm, hasDesk, deskLength]
  );

  const handleRoomUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { processRoomPhoto } = await import("@/lib/catalog");
    const res = await processRoomPhoto(file);
    setCustomRoomPhoto(res.dataUrl, res.sampledHex, res.isDark);
    e.target.value = "";
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#EAE6DD] text-[#282A27] select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleRoomUpload}
        className="hidden"
      />

      {/* Area 1: Top Navigation (~64px) */}
      <TopNav totalPieces={bom.cartQuantity} />

      {/* Main Middle Workspace */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        <LeftGuidanceRail />

        {/* Mobile/Tablet Quick Room Setups Strip */}
        <div className="lg:hidden px-4 py-2 border-b border-[#D8D2C7] bg-[#EAE6DD] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[15px] font-semibold text-[#282A27] leading-tight">
                Rendly Studio
              </div>
              <div className="text-[11px] text-[#77766F] tabular-nums">
                {wallWidthCm}×{ceilingHeightCm}cm · {bom.cartQuantity} items · $
                {bom.phase1TotalUsd.toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleViewDimension}
                className="cursor-pointer px-2.5 py-1 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC] text-[11px] font-medium text-[#282A27]"
              >
                {viewDimension === "2d" ? "3D View" : "Switch to 2D"}
              </button>
              <button
                type="button"
                onClick={() => setBomDrawerOpen(true)}
                className="cursor-pointer px-2.5 py-1 rounded-[7px] bg-[#34483A] text-[#F6F3EC] text-[11px] font-medium"
              >
                Cart ({bom.cartQuantity})
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ROOM_SETUPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => applyRoomSetup(s.id)}
                className={`cursor-pointer shrink-0 px-2.5 py-1 rounded-[7px] text-[11px] border transition-colors ${
                  roomSetupId === s.id
                    ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A] font-medium"
                    : "bg-[#F6F3EC] text-[#282A27] border-[#D8D2C7]"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Area 3: Central Stage */}
        <section
          aria-label="Central Product Stage"
          data-stage-dropzone="true"
          className={`relative flex-1 min-h-[380px] lg:min-h-0 min-w-0 bg-[#EAE6DD] transition-shadow duration-200 ${
            dragPreview || dragSession ? "ring-2 ring-inset ring-[#34483A]/30" : ""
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

          {/* Unified Stage Top Overlay: + Add Section + Floating Inspector (Row 1) + Single Collision Banner (Row 2) */}
          {!bomDrawerOpen && !posterModalOpen && (
            <div className="pointer-events-none absolute top-3 inset-x-3 z-20 flex flex-col items-center gap-2">
              <div className="w-full flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => addWallBay(60)}
                  className="pointer-events-auto cursor-pointer shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC]/94 text-[11px] font-medium text-[#282A27] hover:border-[#34483A] shadow-2xs transition-colors whitespace-nowrap"
                  title="Add another 60cm wall section"
                >
                  <Plus className="w-3 h-3 text-[#34483A]" />
                  <span>Add Section</span>
                </button>

                <div className="flex-1 flex justify-center min-w-0">
                  {dragSession && !dragSession.isValid && dragSession.invalidReason ? (
                    <div
                      data-drag-invalid-alert="true"
                      className="pointer-events-none max-w-full flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#C75B4B]/45 bg-[#FDF5F3]/96 text-[11px] font-medium text-[#A43B2C] shadow-xs"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#C75B4B]" />
                      <span className="truncate">{dragSession.invalidReason}</span>
                    </div>
                  ) : (
                    <FloatingModuleInspector />
                  )}
                </div>

                <div className="hidden xl:block w-[94px] shrink-0" aria-hidden="true" />
              </div>

              {!(dragSession && !dragSession.isValid && dragSession.invalidReason) &&
                collision.messages.length > 0 && (
                  <div
                    data-collision-alert="true"
                    className="pointer-events-none max-w-[92%] flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#B93829]/45 bg-[#FBF4F2]/96 text-[11px] font-medium text-[#9B2C20] shadow-xs"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#B93829]" />
                    <span className="truncate">{collision.messages[0]}</span>
                  </div>
                )}
            </div>
          )}

          {/* Minimal Stage Toast (bottom-right corner, clear of inspector & camera bar) */}
          {statusToast && (
            <div
              className={`pointer-events-none absolute right-3 z-20 px-3 py-1.5 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[11px] shadow-sm whitespace-nowrap ${
                viewDimension === "3d" ? "bottom-14" : "bottom-4"
              }`}
            >
              {statusToast}
            </div>
          )}

          {/* Subtle Studio Stage Camera Controls (no engineering Explode toggle) */}
          {viewDimension === "3d" && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1rem)] overflow-x-auto no-scrollbar flex items-center gap-0.5 px-1.5 py-1 rounded-[9px] border border-[#D8D2C7] bg-[#F6F3EC]/92 shadow-xs">
              {(
                [
                  { id: "hero", label: "3/4 View" },
                  { id: "front", label: "Front" },
                  { id: "top", label: "Top" },
                ] as { id: CameraPreset; label: string }[]
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`cursor-pointer px-2 py-1 rounded-[6px] text-[10.5px] whitespace-nowrap transition-colors duration-200 ${
                    cameraPreset === cam.id
                      ? "bg-[#34483A] text-[#F6F3EC] font-medium"
                      : "text-[#77766F] hover:text-[#282A27]"
                  }`}
                >
                  {cam.label}
                </button>
              ))}

              <button
                type="button"
                onClick={resetCameraView}
                title="Reset camera view"
                aria-label="Reset camera view"
                className="cursor-pointer inline-flex items-center gap-1 px-1.5 py-1 rounded-[6px] text-[10.5px] text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/60 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden xl:inline">Reset</span>
              </button>

              <span className="mx-0.5 h-3.5 w-px bg-[#D8D2C7] shrink-0" />

              <button
                type="button"
                onClick={() => setOrbitTool("rotate")}
                title="Orbit Rotate"
                aria-label="Rotate mode"
                className={`cursor-pointer p-1 rounded-[6px] transition-colors shrink-0 ${
                  orbitTool === "rotate"
                    ? "bg-[#E4DED2] text-[#282A27]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Move3d className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setOrbitTool("pan")}
                title="Pan View"
                aria-label="Pan mode"
                className={`cursor-pointer p-1 rounded-[6px] transition-colors shrink-0 ${
                  orbitTool === "pan"
                    ? "bg-[#E4DED2] text-[#282A27]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => triggerCameraZoom(0.82)}
                title="Zoom in"
                aria-label="Zoom in"
                className="cursor-pointer p-1 rounded-[6px] text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/60 transition-colors shrink-0"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => triggerCameraZoom(1.22)}
                title="Zoom out"
                aria-label="Zoom out"
                className="cursor-pointer p-1 rounded-[6px] text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/60 transition-colors shrink-0"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>

              <span className="mx-0.5 h-3.5 w-px bg-[#D8D2C7] shrink-0" />

              <button
                type="button"
                onClick={() => setShowRulers(!showRulers)}
                title="Show dimensions"
                aria-label="Toggle dimension rulers"
                className={`cursor-pointer p-1 rounded-[6px] transition-colors shrink-0 ${
                  showRulers
                    ? "bg-[#E4DED2] text-[#282A27]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowEditGrid(!showEditGrid)}
                title="Toggle floor grid"
                aria-label="Toggle alignment grid"
                className={`cursor-pointer p-1 rounded-[6px] transition-colors duration-200 shrink-0 ${
                  showEditGrid
                    ? "bg-[#E4DED2] text-[#34483A]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setLampOn(!lampOn)}
                title="Toggle desk lamp light"
                aria-label="Toggle desk lamp"
                className={`cursor-pointer p-1 rounded-[6px] transition-colors shrink-0 ${
                  lampOn
                    ? "bg-[#E4DED2] text-[#805536]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>

        {/* Area 4: Right Configuration Panel */}
        <div className="px-4 py-3 lg:p-0 lg:flex">
          <RightConfigPanel
            totalPieces={bom.cartQuantity}
            totalPriceUsd={bom.totalPriceUsd}
            phase1TotalUsd={bom.phase1TotalUsd}
            onTriggerRoomUpload={() => fileInputRef.current?.click()}
          />
        </div>
      </main>

      {/* Area 5: Bottom Component Library */}
      <BottomComponentLibrary />
    </div>
  );
}
