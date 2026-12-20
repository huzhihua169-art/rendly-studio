"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  DoorOpen,
  FileImage,
  ImagePlus,
  Lightbulb,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { catalogData, catalogItemsBySku } from "@/lib/catalog";
import { AiSolverPanel } from "@/components/AiSolverPanel";
import { SupplyTracePanel } from "@/components/SupplyTracePanel";
import {
  computeBomSummary,
  useDeskStore,
  type CameraPreset,
  type StudioMode,
} from "@/store/useDeskStore";
import type { DeskSpanCm, PillarHeightCm, WallBaySpec } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const StudioCanvas = dynamic(
  () =>
    import("@/components/studio3d/StudioCanvas").then((m) => m.StudioCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#EFE9DE] text-[#5B544C]">
        <div className="font-editorial text-[26px] text-[#24211E]">
          Rendly 3D Studio
        </div>
        <div className="mt-2 text-[12px] tracking-[0.16em] uppercase text-[#7A746C]">
          正在加载实时 PBR 材质与三维空间引擎…
        </div>
      </div>
    ),
  }
);

const BAY_PRESETS: { id: string; label: string; bays: WallBaySpec[] }[] = [
  { id: "1bay", label: "单跨 80cm", bays: [{ widthCm: 80 }] },
  { id: "2bay", label: "双跨 80+60", bays: [{ widthCm: 80 }, { widthCm: 60 }] },
  {
    id: "3bay",
    label: "三跨 60+80+60",
    bays: [{ widthCm: 60 }, { widthCm: 80 }, { widthCm: 60 }],
  },
];

export function StudioWorkspace() {
  const studioMode = useDeskStore((s) => s.studioMode);
  const cameraPreset = useDeskStore((s) => s.cameraPreset);
  const showRulers = useDeskStore((s) => s.showRulers);
  const lampOn = useDeskStore((s) => s.lampOn);
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const statusToast = useDeskStore((s) => s.statusToast);

  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const setCameraPreset = useDeskStore((s) => s.setCameraPreset);
  const setShowRulers = useDeskStore((s) => s.setShowRulers);
  const setLampOn = useDeskStore((s) => s.setLampOn);
  const setRoomPreset = useDeskStore((s) => s.setRoomPreset);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const setMountMode = useDeskStore((s) => s.setMountMode);
  const setPillarHeightCm = useDeskStore((s) => s.setPillarHeightCm);
  const setWallBayLayout = useDeskStore((s) => s.setWallBayLayout);
  const addWallModule = useDeskStore((s) => s.addWallModule);
  const moveWallModuleY = useDeskStore((s) => s.moveWallModuleY);
  const toggleWallModuleOpen = useDeskStore((s) => s.toggleWallModuleOpen);
  const updateWallModuleFinish = useDeskStore((s) => s.updateWallModuleFinish);
  const removeWallModule = useDeskStore((s) => s.removeWallModule);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const updatePlacedItem3D = useDeskStore((s) => s.updatePlacedItem3D);
  const updatePlacedItemVariant = useDeskStore(
    (s) => s.updatePlacedItemVariant
  );
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const loadDemoPreset = useDeskStore((s) => s.loadDemoPreset);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const clearStatusToast = useDeskStore((s) => s.clearStatusToast);
  const panelOpen = useDeskStore((s) => s.panelOpen);
  const setPanelOpen = useDeskStore((s) => s.setPanelOpen);

  const [targetBayIdx, setTargetBayIdx] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);

  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => clearStatusToast(), 2600);
    return () => clearTimeout(t);
  }, [statusToast, clearStatusToast]);

  const bom = useMemo(
    () =>
      computeBomSummary({
        deskLength,
        deskTopVariantId,
        deskFrameVariantId,
        wallBays,
        wallModules,
        placedItems,
      }),
    [
      deskLength,
      deskTopVariantId,
      deskFrameVariantId,
      wallBays,
      wallModules,
      placedItems,
    ]
  );

  const selectedWallMod =
    selectedTarget?.type === "wall_module"
      ? wallModules.find((m) => m.id === selectedTarget.moduleId) ?? null
      : null;

  const selectedDesktopItem =
    selectedTarget?.type === "instance"
      ? placedItems.find((p) => p.instanceId === selectedTarget.instanceId) ??
        null
      : null;

  const selectedDesktopCatalog = selectedDesktopItem
    ? catalogItemsBySku[selectedDesktopItem.skuId]
    : null;

  const handleRoomUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { processRoomPhoto } = await import("@/lib/catalog");
    const res = await processRoomPhoto(file);
    setCustomRoomPhoto(res.dataUrl, res.sampledHex, res.isDark);
    e.target.value = "";
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#EFE9DE] text-[#24211E] select-none">
      {/* 全屏实时 3D PBR 舞台 */}
      <div className="absolute inset-0">
        <StudioCanvas />
      </div>

      {/* 顶部杂志风导航栏 */}
      <header className="fixed top-3 left-4 right-4 z-30 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 pointer-events-none">
        {/* 左侧品牌标题 */}
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD7C8] shadow-sm">
          <div className="flex items-baseline gap-2">
            <span className="font-editorial text-[19px] leading-none text-[#24211E]">
              Rendly
            </span>
            <span className="text-[9.5px] tracking-[0.16em] uppercase text-[#7A746C] hidden 2xl:inline">
              AI Modular Studio
            </span>
          </div>
          <span className="hidden xl:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#EFE7D8] text-[#6E4B35]">
            <Sparkles className="w-2.5 h-2.5" />
            1688 实采库
          </span>
        </div>

        {/* 中央三段式全流程切换：Build / AI Design / Supply Trace */}
        <div className="pointer-events-auto flex items-center gap-0.5 p-1 rounded-full bg-[#FBF8F2]/94 backdrop-blur-md border border-[#DFD7C8] shadow-sm">
          {[
            { id: "build" as StudioMode, label: "Build · 3D 定制" },
            { id: "ai_design" as StudioMode, label: "Design · AI 空间求解" },
            { id: "supply_trace" as StudioMode, label: "Supply · 中国供应链" },
          ].map((tab) => {
            const active = studioMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStudioMode(tab.id);
                  setPanelOpen(true);
                }}
                className={`cursor-pointer px-3 py-1 rounded-full text-[11px] transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#24211E] text-[#FBF8F2] font-medium"
                    : "text-[#5B544C] hover:text-[#24211E] hover:bg-[#EFE7D8]/70"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 右侧工具与 BOM 报价按钮 */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRulers(!showRulers)}
            title="显示/隐藏 3D 尺寸标尺"
            className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] backdrop-blur-md transition-colors ${
              showRulers
                ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                : "bg-[#FBF8F2]/92 text-[#5B544C] border-[#DFD7C8] hover:text-[#24211E]"
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">标尺</span>
          </button>

          <button
            type="button"
            onClick={() => setLampOn(!lampOn)}
            title="开关桌灯 2700K 暖光"
            className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] backdrop-blur-md transition-colors ${
              lampOn
                ? "bg-[#F7EAD2] text-[#6E4B35] border-[#C7A47C]"
                : "bg-[#FBF8F2]/92 text-[#5B544C] border-[#DFD7C8]"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">暖灯</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#DFD7C8] bg-[#FBF8F2]/92 backdrop-blur-md text-[11px] text-[#5B544C] hover:text-[#24211E]"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#6E4B35]" />
            房间照
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleRoomUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => requestPosterCapture()}
            className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DFD7C8] bg-[#FBF8F2]/92 backdrop-blur-md text-[11px] font-medium text-[#24211E] hover:border-[#6E4B35]"
          >
            <FileImage className="w-3.5 h-3.5 text-[#6E4B35]" />
            出海报
          </button>

          <button
            type="button"
            onClick={() => setBomDrawerOpen(true)}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#24211E] text-[#FBF8F2] text-[11px] font-medium shadow-md hover:bg-[#3A342F] transition-colors tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C7A47C]" />
            <span>{bom.totalPieces} 件</span>
            <span className="text-[#C7A47C]">·</span>
            <span>${bom.totalPriceUsd.toLocaleString()}</span>
          </button>
        </div>
      </header>

      {/* 顶部反馈 Toast（停靠左上留白墙面，不遮挡墙面轨道与 CAD 标尺） */}
      {statusToast && (
        <div className="fixed top-[58px] left-4 z-30 px-3.5 py-1.5 rounded-full bg-[#24211E]/90 text-[#FBF8F2] text-[11.5px] shadow-lg backdrop-blur-sm pointer-events-none">
          {statusToast}
        </div>
      )}

      {/* 左下角：3D 机位预设 + 墙面氛围切换 */}
      <div className="fixed bottom-4 left-4 z-20 flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#FBF8F2]/90 backdrop-blur-md border border-[#DFD7C8] shadow-sm">
          <span className="text-[10px] tracking-[0.12em] uppercase text-[#7A746C] mr-1">
            视角
          </span>
          {[
            { id: "hero" as CameraPreset, label: "斜角主视" },
            { id: "front" as CameraPreset, label: "正视标尺" },
            { id: "detail" as CameraPreset, label: "五金特写" },
            { id: "wide" as CameraPreset, label: "工作室全景" },
          ].map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => setCameraPreset(cam.id)}
              className={`cursor-pointer px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                cameraPreset === cam.id
                  ? "bg-[#24211E] text-[#FBF8F2] font-medium"
                  : "text-[#5B544C] hover:bg-[#EFE7D8]"
              }`}
            >
              {cam.label}
            </button>
          ))}

          <span className="mx-1 h-3.5 w-[1px] bg-[#DFD7C8] hidden sm:inline-block" />

          <div className="flex items-center gap-1.5">
            {catalogData.roomPresets.map((rp) => {
              const active = roomPresetId === rp.id;
              return (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => setRoomPreset(rp.id)}
                  title={rp.name}
                  className={`cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] border transition-colors ${
                    active
                      ? "border-[#6E4B35] bg-[#EFE7D8] text-[#24211E]"
                      : "border-transparent text-[#7A746C] hover:text-[#24211E]"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: rp.wallHex }}
                  />
                  <span className="hidden md:inline">{rp.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-[#FBF8F2]/80 border border-[#DFD7C8]/80 text-[10.5px] text-[#7A746C] self-start">
          左键拖拽 360° 旋转 · 滚轮缩放 · 再次点击选中的抽屉/玻璃吊柜可动态开合
        </div>
      </div>

      {/* 右侧浮动参数化定制 / AI 求解 / 中国供应链透视抽屉 */}
      {!panelOpen ? (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="fixed top-20 right-4 z-30 cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/94 backdrop-blur-md border border-[#DFD7C8] shadow-md text-[11.5px] font-medium text-[#24211E]"
        >
          <PanelRightOpen className="w-4 h-4 text-[#6E4B35]" />
          打开定制面板
        </button>
      ) : (
        <aside className="fixed top-[60px] right-4 bottom-4 z-20 w-[324px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#DFD7C8] bg-[#FBF8F2]/92 backdrop-blur-md shadow-[0_18px_45px_-20px_rgba(36,33,30,0.32)] flex flex-col overflow-hidden">
          {/* 面板头部 */}
          <div className="px-4 py-3 border-b border-[#E2DACB] flex items-center justify-between gap-2 shrink-0">
            <div>
              <div className="text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
                {studioMode === "build"
                  ? "Parametric 3D Configurator"
                  : studioMode === "ai_design"
                    ? "AI Spatial Solver"
                    : "China Supply Chain Trace"}
              </div>
              <h2 className="font-editorial text-[18px] leading-tight text-[#24211E]">
                {studioMode === "build"
                  ? "实时 3D 模块定制"
                  : studioMode === "ai_design"
                    ? "AI 空间方案求解"
                    : "AI + 中国供应链拆单"}
              </h2>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={loadDemoPreset}
                title="恢复旗舰样板"
                className="cursor-pointer p-1.5 rounded-full border border-[#E2DACB] bg-[#F6F1E7] text-[#7A746C] hover:text-[#24211E]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                title="收起右侧面板全屏看 3D"
                className="cursor-pointer p-1.5 rounded-full border border-[#E2DACB] bg-[#F6F1E7] text-[#7A746C] hover:text-[#24211E]"
              >
                <PanelRightClose className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 面板主内容区 */}
          <div className="flex-1 overflow-y-auto editorial-scroll p-4 space-y-4">
            {studioMode === "ai_design" && <AiSolverPanel />}
            {studioMode === "supply_trace" && <SupplyTracePanel />}

            {studioMode === "build" && (
              <>
                {/* 选中组件的上下文编辑器 */}
                {selectedWallMod && (
                  <div className="rounded-xl border border-[#C7A47C] bg-[#EFE7D8]/75 p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono text-[#6E4B35]">
                          已选中第 {selectedWallMod.bayIndex + 1} 跨 · 墙面模块
                        </div>
                        <div className="text-[12.5px] font-medium text-[#24211E]">
                          {selectedWallMod.type === "shelf"
                            ? "桦木海洋板层板（含3mm托片）"
                            : selectedWallMod.type === "drawer_cabinet"
                              ? "模块化双层抽屉柜"
                              : selectedWallMod.type === "glass_cabinet"
                                ? "玻璃推拉展示吊柜"
                                : "拉丝不锈铁可磁吸洞洞板"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeWallModule(selectedWallMod.id)}
                        className="cursor-pointer p-1.5 rounded-full bg-[#FBF8F2] text-[#7A746C] hover:text-[#8E3224]"
                        title="移除该模块"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveWallModuleY(selectedWallMod.id, 8)}
                        className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[11px] hover:border-[#6E4B35]"
                      >
                        <ArrowUp className="w-3 h-3" /> 上移 8cm
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWallModuleY(selectedWallMod.id, -8)}
                        className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[11px] hover:border-[#6E4B35]"
                      >
                        <ArrowDown className="w-3 h-3" /> 下移 8cm
                      </button>
                      {(selectedWallMod.type === "drawer_cabinet" ||
                        selectedWallMod.type === "glass_cabinet") && (
                        <button
                          type="button"
                          onClick={() => toggleWallModuleOpen(selectedWallMod.id)}
                          className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#24211E] text-[#FBF8F2] text-[11px]"
                        >
                          <DoorOpen className="w-3 h-3 text-[#C7A47C]" />
                          {selectedWallMod.isOpen ? "合上柜门" : "拉开预览"}
                        </button>
                      )}
                    </div>

                    {selectedWallMod.type === "pegboard" ? (
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] text-[#7A746C]">面板：</span>
                        {(
                          [
                            ["brushed_silver", "拉丝银", "#C9CDD1"],
                            ["matte_black", "哑光黑", "#1F1F1F"],
                            ["warm_white", "暖米白", "#F2ECE1"],
                          ] as const
                        ).map(([fid, flabel, hex]) => (
                          <button
                            key={fid}
                            type="button"
                            onClick={() =>
                              updateWallModuleFinish(selectedWallMod.id, fid)
                            }
                            className="cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[10px]"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: hex }}
                            />
                            {flabel}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] text-[#7A746C]">单品木色：</span>
                        {(
                          [
                            ["birch", "桦木", "#D6BD98"],
                            ["walnut", "胡桃", "#6E4B35"],
                            ["oak", "浅橡", "#C7A47C"],
                          ] as const
                        ).map(([fid, flabel, hex]) => (
                          <button
                            key={fid}
                            type="button"
                            onClick={() =>
                              updateWallModuleFinish(selectedWallMod.id, fid)
                            }
                            className="cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[10px]"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: hex }}
                            />
                            {flabel}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {selectedDesktopItem && selectedDesktopCatalog && (
                  <div className="rounded-xl border border-[#C7A47C] bg-[#EFE7D8]/75 p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono text-[#6E4B35]">
                          {selectedDesktopCatalog.sku_id}
                        </div>
                        <div className="text-[12.5px] font-medium text-[#24211E]">
                          {selectedDesktopCatalog.name}
                        </div>
                        {selectedDesktopCatalog.supplier && (
                          <div className="text-[10px] text-[#7A746C] mt-0.5">
                            源厂：{selectedDesktopCatalog.supplier.supplierName}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removePlacedItem(selectedDesktopItem.instanceId)
                        }
                        className="cursor-pointer p-1.5 rounded-full bg-[#FBF8F2] text-[#7A746C] hover:text-[#8E3224]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updatePlacedItem3D(
                            selectedDesktopItem.instanceId,
                            Math.max(
                              -Math.round(deskLength * 0.42),
                              selectedDesktopItem.xCm - 10
                            ),
                            selectedDesktopItem.zCm
                          )
                        }
                        className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[11px]"
                      >
                        <ArrowLeft className="w-3 h-3" /> 左移
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updatePlacedItem3D(
                            selectedDesktopItem.instanceId,
                            Math.min(
                              Math.round(deskLength * 0.42),
                              selectedDesktopItem.xCm + 10
                            ),
                            selectedDesktopItem.zCm
                          )
                        }
                        className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBF8F2] border border-[#DFD7C8] text-[11px]"
                      >
                        右移 <ArrowRight className="w-3 h-3" />
                      </button>
                      <div className="flex items-center gap-1 ml-auto">
                        {selectedDesktopCatalog.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            title={v.label}
                            onClick={() =>
                              updatePlacedItemVariant(
                                selectedDesktopItem.instanceId,
                                v.id
                              )
                            }
                            className={`cursor-pointer w-4 h-4 rounded-full border ${
                              selectedDesktopItem.variantId === v.id
                                ? "border-[#24211E] scale-110"
                                : "border-black/20"
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 1. 桌面跨度与 PBR 材质 */}
                <section className="space-y-2.5">
                  <div className="text-[11px] font-medium text-[#24211E] flex items-center justify-between">
                    <span>01 · 桌面跨度与材质</span>
                    <span className="font-mono text-[10px] text-[#7A746C]">
                      {deskLength}cm 实木/海洋板
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([160, 180, 210, 220] as DeskSpanCm[]).map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => setDeskLength(len)}
                        className={`cursor-pointer py-1.5 rounded-lg text-[11px] font-mono border transition-colors ${
                          deskLength === len
                            ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                            : "bg-[#F6F1E7] text-[#5B544C] border-[#E2DACB] hover:border-[#C7A47C]"
                        }`}
                      >
                        {len}cm
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ["birch", "桦木海洋板", "#D6BD98"],
                        ["walnut", "北美胡桃木", "#6E4B35"],
                        ["oak", "北欧浅橡木", "#C7A47C"],
                      ] as [WoodFinishId, string, string][]
                    ).map(([id, label, hex]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDeskTopVariant(id)}
                        className={`cursor-pointer flex items-center gap-1.5 p-1.5 rounded-lg border text-[10.5px] transition-colors ${
                          deskTopVariantId === id
                            ? "border-[#6E4B35] bg-[#EFE7D8] font-medium"
                            : "border-[#E2DACB] bg-[#F6F1E7]/70 hover:border-[#C7A47C]"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ["matte_black", "哑光黑金属", "#1F1F1F"],
                        ["brushed_silver", "拉丝阳极氧化铝", "#C9CDD1"],
                      ] as [MetalFinishId, string, string][]
                    ).map(([id, label, hex]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDeskFrameVariant(id)}
                        className={`cursor-pointer flex items-center gap-1.5 p-1.5 rounded-lg border text-[10.5px] transition-colors ${
                          deskFrameVariantId === id
                            ? "border-[#6E4B35] bg-[#EFE7D8] font-medium"
                            : "border-[#E2DACB] bg-[#F6F1E7]/70 hover:border-[#C7A47C]"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* 2. 墙面轨道体系（铝创梯柱 + 极简汇洞洞板） */}
                <section className="pt-3 border-t border-[#E2DACB] space-y-2.5">
                  <div className="text-[11px] font-medium text-[#24211E] flex items-center justify-between">
                    <span>02 · 墙面轨道与安装方式</span>
                    <span className="font-mono text-[10px] text-[#7A746C]">
                      铝创 LC-261203
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMountMode("wall_track")}
                      className={`cursor-pointer py-1.5 px-2 rounded-lg text-[11px] border ${
                        mountMode === "wall_track"
                          ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                          : "bg-[#F6F1E7] text-[#5B544C] border-[#E2DACB]"
                      }`}
                    >
                      壁挂加厚梯柱
                    </button>
                    <button
                      type="button"
                      onClick={() => setMountMode("floor_tension")}
                      className={`cursor-pointer py-1.5 px-2 rounded-lg text-[11px] border ${
                        mountMode === "floor_tension"
                          ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                          : "bg-[#F6F1E7] text-[#5B544C] border-[#E2DACB]"
                      }`}
                    >
                      免打孔顶天立地
                    </button>
                  </div>

                  {mountMode === "wall_track" && (
                    <div className="flex items-center gap-1">
                      <span className="text-[10.5px] text-[#7A746C] shrink-0 mr-1">
                        梯柱高:
                      </span>
                      {([90, 120, 150, 180, 200] as PillarHeightCm[]).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setPillarHeightCm(h)}
                          className={`cursor-pointer flex-1 py-1 rounded text-[10px] font-mono border ${
                            pillarHeightCm === h
                              ? "bg-[#EFE7D8] border-[#6E4B35] text-[#24211E] font-medium"
                              : "bg-[#F6F1E7] border-[#E2DACB] text-[#7A746C]"
                          }`}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1.5">
                    {BAY_PRESETS.map((bp) => {
                      const active =
                        bp.bays.length === wallBays.length &&
                        bp.bays.every((b, idx) => b.widthCm === wallBays[idx]?.widthCm);
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => {
                            setWallBayLayout(bp.bays);
                            setTargetBayIdx(0);
                          }}
                          className={`cursor-pointer py-1.5 px-1.5 rounded-lg text-[10.5px] border ${
                            active
                              ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                              : "bg-[#F6F1E7] text-[#5B544C] border-[#E2DACB] hover:border-[#C7A47C]"
                          }`}
                        >
                          {bp.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* 向指定跨位快速加模块 */}
                  <div className="rounded-xl bg-[#F6F1E7]/90 border border-[#E2DACB] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-[#5B544C]">向轨道加装模块：</span>
                      <div className="flex items-center gap-1">
                        {wallBays.map((b, bi) => (
                          <button
                            key={bi}
                            type="button"
                            onClick={() => setTargetBayIdx(bi)}
                            className={`cursor-pointer px-2 py-0.5 rounded-full text-[10px] font-mono ${
                              targetBayIdx === bi
                                ? "bg-[#6E4B35] text-[#FBF8F2]"
                                : "bg-[#EAE2D3] text-[#5B544C]"
                            }`}
                          >
                            第{bi + 1}跨({b.widthCm})
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { type: "shelf" as const, label: "桦木层板" },
                        { type: "drawer_cabinet" as const, label: "双层抽屉柜" },
                        { type: "glass_cabinet" as const, label: "玻璃吊柜" },
                        { type: "pegboard" as const, label: "磁吸洞洞板" },
                      ].map((m) => (
                        <button
                          key={m.type}
                          type="button"
                          onClick={() => addWallModule(targetBayIdx, m.type)}
                          className="cursor-pointer inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-[#DFD7C8] bg-[#FBF8F2] text-[11px] text-[#24211E] hover:border-[#6E4B35]"
                        >
                          <Plus className="w-3 h-3 text-[#6E4B35]" />
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 3. 桌面设备与挂件快速添加 */}
                <section className="pt-3 border-t border-[#E2DACB] space-y-2">
                  <div className="text-[11px] font-medium text-[#24211E]">
                    03 · 桌面与洞洞板配套件
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { sku: "RND-RSR-120", label: "120cm 增高架" },
                      { sku: "RND-OWN-MONITOR", label: "27寸显示器" },
                      { sku: "RND-LMP-WARM", label: "暖光台灯" },
                      { sku: "RND-OWN-MARSHALL", label: "Marshall 音箱" },
                      { sku: "RND-TRY-01", label: "胡桃木托盘" },
                      { sku: "RND-PLT-MINI", label: "陶盆小绿植" },
                      { sku: "RND-HOK-01", label: "耳机挂架" },
                      { sku: "RND-BOX-ORG", label: "磁吸收纳盒" },
                    ].map((it) => (
                      <button
                        key={it.sku}
                        type="button"
                        onClick={() => quickAddPlacedItem(it.sku)}
                        className="cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-[#E2DACB] bg-[#F6F1E7]/75 text-[11px] text-[#24211E] hover:border-[#C7A47C] hover:bg-[#FBF8F2]"
                      >
                        <span className="truncate">{it.label}</span>
                        <Plus className="w-3 h-3 text-[#7A746C] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>

                {/* 底部引导进入 AI 供应链透视 */}
                <button
                  type="button"
                  onClick={() => setStudioMode("supply_trace")}
                  className="cursor-pointer w-full py-2.5 px-3 rounded-xl border border-[#C7A47C] bg-[#EFE7D8]/70 text-[11.5px] font-medium text-[#6E4B35] flex items-center justify-between hover:bg-[#EFE7D8]"
                >
                  <span>查看本套搭配的 AI 中国供应链拆单</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
