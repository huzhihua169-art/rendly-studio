"use client";

import React, { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Grid3x3,
  Hand,
  Layers,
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
          Loading Architectural 3D Workspace…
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
  const explodedView = useDeskStore((s) => s.explodedView);
  const dragPreview = useDeskStore((s) => s.dragPreview);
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
  const toggleExplodedView = useDeskStore((s) => s.toggleExplodedView);
  const triggerCameraZoom = useDeskStore((s) => s.triggerCameraZoom);
  const setShowRulers = useDeskStore((s) => s.setShowRulers);
  const setLampOn = useDeskStore((s) => s.setLampOn);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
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

  // Restore shared room configuration if ?cfg=... is present in URL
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

  // Sync store to 2D only after client mount if WebGL is genuinely unavailable
  useEffect(() => {
    if (!isClient) return;
    if (!detectWebGLSupport() && viewDimension === "3d") {
      handleFallbackTo2D("WebGL unavailable — switched to interactive 2D view");
    }
  }, [isClient, viewDimension, handleFallbackTo2D]);

  // 4-second timeout guard: never block UI if 3D initialization stalls
  useEffect(() => {
    if (!isClient || viewDimension !== "3d" || !detectWebGLSupport()) {
      threeReadyRef.current = false;
      return;
    }
    threeReadyRef.current = false;
    const timer = window.setTimeout(() => {
      if (!threeReadyRef.current) {
        handleFallbackTo2D("3D stage took >4s — switched to instant 2D view");
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [isClient, viewDimension, handleFallbackTo2D]);

  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => clearStatusToast(), 2600);
    return () => clearTimeout(t);
  }, [statusToast, clearStatusToast]);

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
      {/* Hidden shared room upload input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleRoomUpload}
        className="hidden"
      />

      {/* Area 1: Top Architectural Navigation (~64px) */}
      <TopNav totalPieces={bom.totalPieces} />

      {/* Main Middle Workspace: Left Guidance + Central 3D/2D Stage + Right Hybrid Panel */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* Area 2: Left Guidance Column (~20% desktop width) */}
        <LeftGuidanceRail />

        {/* Mobile/Tablet Compact Room Setups & Quick Actions Strip (<1024px) */}
        <div className="lg:hidden px-4 py-2 border-b border-[#D8D2C7] bg-[#EAE6DD] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[15px] font-semibold text-[#282A27] leading-tight">
                Rendly Studio
              </div>
              <div className="text-[11px] text-[#77766F] tabular-nums">
                {wallWidthCm}×{ceilingHeightCm}cm · {bom.totalPieces} pcs · ${bom.phase1TotalUsd.toLocaleString()}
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
                BOM ({bom.totalPieces})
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

        {/* Area 3: Central 3D / 2D Stage (~58% desktop width) */}
        <section
          aria-label="Central Product Stage"
          data-stage-dropzone="true"
          className={`relative flex-1 min-h-[380px] lg:min-h-0 min-w-0 bg-[#EAE6DD] transition-shadow duration-200 ${
            dragPreview
              ? "ring-2 ring-inset ring-[#34483A]/35"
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

          {/* Contextual Floating Module / Obstacle / Prop Inspector */}
          <FloatingModuleInspector />

          {/* Quick + Add Bay & Collision Alert Badges (Top-Left of Stage) */}
          {!bomDrawerOpen && !posterModalOpen && (
            <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addWallBay(60)}
                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC]/94 text-[11px] font-medium text-[#282A27] hover:border-[#34483A] shadow-2xs transition-colors"
                  title="Append a new 60cm modular wall bay"
                >
                  <Plus className="w-3 h-3 text-[#34483A]" />
                  <span>Add Bay</span>
                </button>
                {viewDimension === "3d" && explodedView && (
                  <span className="pointer-events-none px-2.5 py-1 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC]/92 text-[10.5px] text-[#282A27] shadow-2xs">
                    Exploded View
                  </span>
                )}
              </div>

              {collision.messages.length > 0 && (
                <div
                  data-collision-alert="true"
                  className="pointer-events-none max-w-[270px] flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] border border-[#B93829]/45 bg-[#FBF4F2]/96 text-[10.5px] font-medium text-[#9B2C20] shadow-xs"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#B93829]" />
                  <span className="truncate">{collision.messages[0]}</span>
                </div>
              )}
            </div>
          )}

          {/* Minimal Stage Toast (bottom-right corner, clear of Floating Inspector & camera pill) */}
          {statusToast && (
            <div
              className={`pointer-events-none absolute right-3 z-20 px-3 py-1.5 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[11px] shadow-sm whitespace-nowrap ${
                viewDimension === "3d" ? "bottom-14" : "bottom-4"
              }`}
            >
              {statusToast}
            </div>
          )}

          {/* Subtle Studio Stage Controls (single-row compact pill) */}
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
                title="Orbit Rotate mode"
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
                title="Camera Pan mode"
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
                title="Toggle W / H / D dimension rulers"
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
                title="Toggle subtle alignment grid"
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
                onClick={toggleExplodedView}
                aria-pressed={explodedView}
                title="Toggle Exploded Structural View"
                aria-label="Toggle exploded view"
                className={`cursor-pointer inline-flex items-center gap-1 px-1.5 py-1 rounded-[6px] text-[10.5px] transition-colors duration-200 shrink-0 whitespace-nowrap ${
                  explodedView
                    ? "bg-[#34483A] text-[#F6F3EC] font-medium"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                <Layers className="w-3 h-3" />
                <span className="hidden xl:inline">Explode</span>
              </button>

              <button
                type="button"
                onClick={() => setLampOn(!lampOn)}
                title="Toggle 2700K desk lamp"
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

        {/* Area 4: Right Hybrid Configuration Panel (~22% desktop width) */}
        <div className="px-4 py-3 lg:p-0 lg:flex">
          <RightConfigPanel
            totalPieces={bom.totalPieces}
            totalPriceUsd={bom.totalPriceUsd}
            phase1TotalUsd={bom.phase1TotalUsd}
            onTriggerRoomUpload={() => fileInputRef.current?.click()}
          />
        </div>
      </main>

      {/* Area 5: Bottom Horizontal Component Library (~132-140px) */}
      <BottomComponentLibrary />
    </div>
  );
}
