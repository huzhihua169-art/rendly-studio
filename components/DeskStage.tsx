"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowLeft,
  Copy,
  FileImage,
  ImagePlus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  catalogItemsBySku,
  getRoomPreset,
  getVariant,
  processRoomPhoto,
} from "@/lib/catalog";
import {
  DESK_SURFACE_Y,
  computeSnapPosition,
  getDeskBounds,
  type SnapResult,
} from "@/lib/snapping";
import {
  computeBomSummary,
  useDeskStore,
  type PlacedItem,
} from "@/store/useDeskStore";
import { ProductIllustration } from "@/components/ProductIllustration";
import { VisualDock } from "@/components/VisualDock";
import type { CatalogItem } from "@/types/catalog";

gsap.registerPlugin(useGSAP);

function getStageWidthClass(item: CatalogItem) {
  switch (item.category) {
    case "pillar":
      return "w-[40px] sm:w-[48px] lg:w-[52px]";
    case "overhead_shelf":
      return item.dimensionsCm.w < 80
        ? "w-[140px] sm:w-[190px] lg:w-[230px]"
        : "w-[220px] sm:w-[300px] lg:w-[375px]";
    case "pegboard":
      return "w-[195px] sm:w-[265px] lg:w-[325px]";
    case "headphone_hook":
      return "w-[48px] sm:w-[60px] lg:w-[68px]";
    case "small_hook":
      return "w-[34px] sm:w-[42px] lg:w-[48px]";
    case "storage_box":
      return "w-[68px] sm:w-[86px] lg:w-[98px]";
    case "mini_plant":
      return "w-[50px] sm:w-[64px] lg:w-[74px]";
    case "desk_tray":
      return "w-[96px] sm:w-[122px] lg:w-[142px]";
    case "monitor_riser":
      return "w-[250px] sm:w-[350px] lg:w-[435px]";
    case "monitor_display":
      return "w-[155px] sm:w-[205px] lg:w-[248px]";
    case "ambient_gear":
      return item.isOwnedPlaceholder
        ? "w-[96px] sm:w-[124px] lg:w-[144px]"
        : "w-[86px] sm:w-[108px] lg:w-[126px]";
    default:
      return "w-[140px]";
  }
}

export function DeskStage() {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const customWallIsDark = useDeskStore((s) => s.customWallIsDark);

  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const lastDroppedInstanceId = useDeskStore((s) => s.lastDroppedInstanceId);
  const statusToast = useDeskStore((s) => s.statusToast);

  const setSceneMode = useDeskStore((s) => s.setSceneMode);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setDeskTopVariant = useDeskStore((s) => s.setDeskTopVariant);
  const setDeskFrameVariant = useDeskStore((s) => s.setDeskFrameVariant);
  const addPlacedItemAt = useDeskStore((s) => s.addPlacedItemAt);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const updatePlacedItemPosition = useDeskStore((s) => s.updatePlacedItemPosition);
  const updatePlacedItemVariant = useDeskStore((s) => s.updatePlacedItemVariant);
  const duplicatePlacedItem = useDeskStore((s) => s.duplicatePlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const bringToFront = useDeskStore((s) => s.bringToFront);
  const loadDemoPreset = useDeskStore((s) => s.loadDemoPreset);
  const clearPlacedItems = useDeskStore((s) => s.clearPlacedItems);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const clearStatusToast = useDeskStore((s) => s.clearStatusToast);

  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemInnerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const itemOuterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [snapPreview, setSnapPreview] = useState<SnapResult | null>(null);
  const [dockDrag, setDockDrag] = useState<{
    skuId: string;
    x: number;
    y: number;
    overStage: boolean;
  } | null>(null);
  const [draggingInstanceId, setDraggingInstanceId] = useState<string | null>(
    null
  );

  const bom = computeBomSummary({
    deskLength,
    deskTopVariantId,
    deskFrameVariantId,
    placedItems,
  });

  const preset = getRoomPreset(roomPresetId);
  const isDarkWall = customRoomImageUrl ? customWallIsDark : Boolean(preset.isDarkWall);
  const wallBg = customWallHex ?? preset.wallHex;
  const wallEdge = preset.wallSecondaryHex;

  const topSku = deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
  const topItem = catalogItemsBySku[topSku];
  const frameItem = catalogItemsBySku["RND-FRM-DUAL"];
  const topVariant = getVariant(topItem, deskTopVariantId);
  const frameVariant = getVariant(frameItem, deskFrameVariantId);
  const deskBounds = getDeskBounds(deskLength);

  // 自动淡出轻提示
  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => clearStatusToast(), 2200);
    return () => clearTimeout(t);
  }, [statusToast, clearStatusToast]);

  // 舞台首帧入场动画
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".stage-enter", {
          opacity: 0,
          scale: 0.96,
          duration: 0.48,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      });
      return () => mm.revert();
    },
    { scope: stageRef }
  );

  // 新落位组件 GSAP 弹性“挂上去了 / 落位了”微动效
  useGSAP(
    () => {
      if (!lastDroppedInstanceId) return;
      const el = itemInnerRefs.current[lastDroppedInstanceId];
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          el,
          { scale: 0.8, y: -12, opacity: 0.65 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.56,
            ease: "elastic.out(1, 0.55)",
            clearProps: "transform,opacity",
          }
        );
      });
      return () => mm.revert();
    },
    { scope: stageRef, dependencies: [lastDroppedInstanceId] }
  );

  // 底部道具栏拖放逻辑
  const handleStartDockDrag = (
    skuId: string,
    clientX: number,
    clientY: number
  ) => {
    const computePos = (cx: number, cy: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const rawX = ((cx - rect.left) / rect.width) * 100;
      const rawY = ((cy - rect.top) / rect.height) * 100;
      const overStage = rawY < 83;
      const snap = computeSnapPosition(
        skuId,
        rawX,
        rawY,
        deskLength,
        placedItems
      );
      return { rawX, rawY, overStage, snap };
    };

    const initial = computePos(clientX, clientY);
    if (initial) {
      setSnapPreview(initial.overStage ? initial.snap : null);
      setDockDrag({
        skuId,
        x: initial.overStage ? initial.snap.x : initial.rawX,
        y: initial.overStage ? initial.snap.y : initial.rawY,
        overStage: initial.overStage,
      });
    }

    const onMove = (ev: PointerEvent) => {
      const res = computePos(ev.clientX, ev.clientY);
      if (!res) return;
      setSnapPreview(res.overStage ? res.snap : null);
      setDockDrag({
        skuId,
        x: res.overStage ? res.snap.x : res.rawX,
        y: res.overStage ? res.snap.y : res.rawY,
        overStage: res.overStage,
      });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      const res = computePos(ev.clientX, ev.clientY);
      setDockDrag(null);
      setSnapPreview(null);
      if (res && res.overStage) {
        addPlacedItemAt(skuId, res.rawX, res.rawY);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // 画布内已有组件的自由拖拽与实时吸附
  const handleInstancePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    placed: PlacedItem
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    setSelectedTarget({ type: "instance", instanceId: placed.instanceId });
    bringToFront(placed.instanceId);

    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!stageRect) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startX = placed.x;
    const startY = placed.y;
    let moved = false;
    let latestSnap: SnapResult = {
      x: startX,
      y: startY,
      highlightedIds: [],
    };

    const innerEl = itemInnerRefs.current[placed.instanceId];
    if (innerEl) gsap.killTweensOf(innerEl);

    setDraggingInstanceId(placed.instanceId);

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(
        ev.clientX - startClientX,
        ev.clientY - startClientY
      );
      if (dist > 3) moved = true;
      if (!moved) return;

      const rawX = startX + ((ev.clientX - startClientX) / stageRect.width) * 100;
      const rawY = startY + ((ev.clientY - startClientY) / stageRect.height) * 100;

      latestSnap = computeSnapPosition(
        placed.skuId,
        rawX,
        rawY,
        deskLength,
        placedItems,
        placed.instanceId
      );

      setSnapPreview(latestSnap);
      const outerEl = itemOuterRefs.current[placed.instanceId];
      if (outerEl) {
        outerEl.style.left = `${latestSnap.x}%`;
        outerEl.style.top = `${latestSnap.y}%`;
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDraggingInstanceId(null);
      setSnapPreview(null);

      if (moved) {
        updatePlacedItemPosition(
          placed.instanceId,
          latestSnap.x,
          latestSnap.y,
          latestSnap.snappedTarget
        );
        if (innerEl && latestSnap.snappedTarget) {
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;
          if (!reduced) {
            gsap.fromTo(
              innerEl,
              { scale: 0.94 },
              {
                scale: 1,
                duration: 0.34,
                ease: "back.out(2)",
                clearProps: "transform",
              }
            );
          }
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const processed = await processRoomPhoto(file);
    setCustomRoomPhoto(processed.dataUrl, processed.sampledHex, processed.isDark);
    e.target.value = "";
  };

  return (
    <div
      ref={stageRef}
      onClick={() => setSelectedTarget(null)}
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ backgroundColor: wallBg }}
    >
      {/* 1. 全屏第一人称靠墙与地面空间层 */}
      {customRoomImageUrl ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[36%] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customRoomImageUrl}
            alt="自定义房间墙面背景"
            className="w-full h-full object-cover opacity-85"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(246,241,231,0.12) 0%, rgba(246,241,231,0.28) 100%)",
            }}
          />
        </div>
      ) : (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 bottom-[36%] transition-colors duration-500"
          style={{
            background: `radial-gradient(ellipse at 28% 20%, rgba(255,244,224,0.34) 0%, transparent 55%), linear-gradient(180deg, ${wallBg} 0%, ${wallEdge} 100%)`,
          }}
        />
      )}

      {/* 踢脚线 + 地面层 */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[36%] h-3"
        style={{
          backgroundColor: isDarkWall ? "#2A2724" : "#D4CBB9",
          opacity: 0.85,
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-[64%] bottom-0"
        style={{
          background: `linear-gradient(180deg, ${preset.floorPlankHex} 0%, ${preset.floorHex} 100%)`,
        }}
      />

      {/* 2. 顶部极简悬浮控制条 */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="fixed top-4 left-4 right-4 z-40 flex flex-wrap items-center justify-between gap-3 pointer-events-none"
      >
        {/* 左上角功能胶囊 */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSceneMode("room")}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD7C8] text-[12px] text-[#24211E] hover:border-[#6E4B35] shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            退回房间视角
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadPhoto}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD7C8] text-[12px] text-[#24211E] hover:border-[#6E4B35] shadow-sm transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#6E4B35]" aria-hidden="true" />
            上传房间照
          </button>

          <button
            type="button"
            onClick={loadDemoPreset}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD7C8] text-[12px] text-[#24211E] hover:border-[#6E4B35] shadow-sm transition-colors"
            title="暖工业双人电竞桌示范配置"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#6E4B35]" aria-hidden="true" />
            一键加载示范
          </button>

          <button
            type="button"
            onClick={clearPlacedItems}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD7C8] text-[12px] text-[#7A746C] hover:text-[#24211E] hover:border-[#C7A47C] shadow-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            清空重搭
          </button>
        </div>

        {/* 右上角：两个克制转化按钮 */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBomDrawerOpen(true)}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FBF8F2]/95 backdrop-blur-md border border-[#D8CEBE] text-[12.5px] font-medium text-[#24211E] hover:border-[#6E4B35] shadow-sm transition-colors tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#6E4B35]" aria-hidden="true" />
            我的清单 · ${bom.totalPriceUsd.toLocaleString()}
          </button>

          <button
            type="button"
            onClick={() => setPosterModalOpen(true)}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#24211E] text-[#FBF8F2] text-[12.5px] font-medium hover:bg-[#3A342F] shadow-sm transition-colors"
          >
            <FileImage className="w-3.5 h-3.5 text-[#C7A47C]" aria-hidden="true" />
            生成杂志搭配图
          </button>
        </div>
      </header>

      {/* 极轻吸附/操作反馈浮条 */}
      {statusToast && (
        <div
          role="status"
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-[#24211E]/88 text-[#FBF8F2] text-[11.5px] tracking-wide shadow-md"
        >
          {statusToast}
        </div>
      )}

      {/* 3. 核心交互舞台层（占 85%+ 屏幕） */}
      <div className="stage-enter relative w-full h-full">
        {/* 空桌引导手写提示（仅当桌面没有任何放置物时显示） */}
        {placedItems.length === 0 && !dockDrag && (
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[36%] text-center space-y-1.5">
            <div
              className={`font-handwriting text-[28px] leading-none ${
                isDarkWall ? "text-[#EFE9DE]/80" : "text-[#6E4B35]/80"
              }`}
            >
              Drag or click modules below to build your desk
            </div>
            <div
              className={`text-[12px] ${
                isDarkWall ? "text-[#D9D0C3]/75" : "text-[#7A746C]"
              }`}
            >
              从底部拖放（或单击）立柱、层板、洞洞板与设备到墙面或桌面上 · 或点击左上角「一键加载示范」
            </div>
          </div>
        )}

        {/* 拖拽时的极细吸附辅助线 */}
        {snapPreview?.guideLineY !== undefined && (
          <div
            className="pointer-events-none absolute inset-x-[10%] border-t border-dashed border-[#6E4B35]/55 z-30"
            style={{ top: `${snapPreview.guideLineY}%` }}
          />
        )}
        {snapPreview?.guideLineX !== undefined && (
          <div
            className="pointer-events-none absolute top-[12%] bottom-[22%] border-l border-dashed border-[#6E4B35]/55 z-30"
            style={{ left: `${snapPreview.guideLineX}%` }}
          />
        )}

        {/* 底座结构：桌面与承重桌腿（固定锚点，点选可换木色/金属色/尺寸） */}
        <div
          style={{
            left: "50%",
            top: `${DESK_SURFACE_Y + 2}%`,
            width: `${deskBounds.right - deskBounds.left}%`,
          }}
          className="absolute -translate-x-1/2 z-10 pointer-events-none"
        >
          {/* 桌架（桌腿） */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTarget({ type: "desk_frame" });
            }}
            className={`pointer-events-auto cursor-pointer mx-auto w-[90%] mt-[2%] relative transition-all ${
              selectedTarget?.type === "desk_frame"
                ? "drop-shadow-[0_0_12px_rgba(110,75,53,0.4)]"
                : ""
            }`}
          >
            <ProductIllustration item={frameItem} variant={frameVariant} />
            {selectedTarget?.type === "desk_frame" && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute left-1/2 -translate-x-1/2 top-2 z-50 px-3 py-1.5 rounded-full bg-[#FBF8F2]/95 backdrop-blur-md border border-[#D8CEBE] shadow-md flex items-center gap-2 whitespace-nowrap"
              >
                <span className="text-[11px] font-medium text-[#24211E]">
                  承重桌架
                </span>
                {frameItem.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    title={v.label}
                    aria-label={`桌架切换为 ${v.label}`}
                    onClick={() =>
                      setDeskFrameVariant(v.id as "matte_black" | "brushed_silver")
                    }
                    className={`cursor-pointer w-4 h-4 rounded-full border ${
                      deskFrameVariantId === v.id
                        ? "border-[#24211E] ring-1 ring-[#6E4B35] ring-offset-1"
                        : "border-black/20 opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: v.colorHex }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 桌板台面实体 */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTarget({ type: "desk_top" });
          }}
          style={{
            left: "50%",
            top: `${DESK_SURFACE_Y - 5}%`,
            width: `${deskBounds.right - deskBounds.left}%`,
          }}
          className={`absolute -translate-x-1/2 z-12 cursor-pointer transition-all ${
            selectedTarget?.type === "desk_top"
              ? "drop-shadow-[0_0_12px_rgba(110,75,53,0.38)]"
              : ""
          }`}
        >
          <ProductIllustration item={topItem} variant={topVariant} />

          {/* 桌板点选胶囊 */}
          {selectedTarget?.type === "desk_top" && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-1/2 -translate-x-1/2 -top-11 z-50 px-3 py-1.5 rounded-full bg-[#FBF8F2]/95 backdrop-blur-md border border-[#D8CEBE] shadow-md flex items-center gap-2 whitespace-nowrap"
            >
              <span className="text-[11px] font-medium text-[#24211E]">
                桌板
              </span>
              <div className="flex items-center gap-1 border-r border-[#E2DACB] pr-2">
                {([210, 220] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setDeskLength(len)}
                    className={`cursor-pointer px-2 py-0.5 rounded-full text-[10.5px] tabular-nums ${
                      deskLength === len
                        ? "bg-[#24211E] text-[#FBF8F2]"
                        : "text-[#7A746C] hover:text-[#24211E]"
                    }`}
                  >
                    {len}cm
                  </button>
                ))}
              </div>
              {topItem.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.label}
                  aria-label={`桌板切换为 ${v.label}`}
                  onClick={() =>
                    setDeskTopVariant(v.id as "walnut" | "oak")
                  }
                  className={`cursor-pointer w-4 h-4 rounded-full border ${
                    deskTopVariantId === v.id
                      ? "border-[#24211E] ring-1 ring-[#6E4B35] ring-offset-1"
                      : "border-black/20 opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: v.colorHex }}
                />
              ))}
            </div>
          )}
        </div>

        {/* 4. 用户自由拖放的模块化实例数组 */}
        {placedItems.map((placed) => {
          const item = catalogItemsBySku[placed.skuId];
          if (!item) return null;
          const variant = getVariant(item, placed.variantId);
          const isSelected =
            selectedTarget?.type === "instance" &&
            selectedTarget.instanceId === placed.instanceId;
          const isDragging = draggingInstanceId === placed.instanceId;
          const isHighlightedTarget =
            snapPreview?.highlightedIds.includes(placed.instanceId) ?? false;

          const transformOriginClass =
            item.anchorMode === "bottom"
              ? "-translate-x-1/2 -translate-y-full"
              : "-translate-x-1/2 -translate-y-1/2";

          return (
            <div
              key={placed.instanceId}
              ref={(el) => {
                itemOuterRefs.current[placed.instanceId] = el;
              }}
              onPointerDown={(e) => handleInstancePointerDown(e, placed)}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTarget({
                  type: "instance",
                  instanceId: placed.instanceId,
                });
              }}
              style={{
                left: `${placed.x}%`,
                top: `${placed.y}%`,
                zIndex: isSelected || isDragging ? 45 : placed.zIndex,
              }}
              className={`absolute ${transformOriginClass} ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {/* 可挂载区域柔和暖金光环 */}
              {isHighlightedTarget && (
                <div className="pointer-events-none absolute -inset-2 rounded-xl ring-2 ring-[#C7A47C] bg-[#F3DFB9]/20 flex items-start justify-center">
                  {snapPreview?.mountHint && (
                    <span className="-mt-6 px-2.5 py-0.5 rounded-full bg-[#6E4B35] text-[#FBF8F2] text-[10.5px] font-medium shadow-sm whitespace-nowrap">
                      {snapPreview.mountHint}
                    </span>
                  )}
                </div>
              )}

              {/* 零干扰点击才显示的胶囊编辑菜单 */}
              {isSelected && !isDragging && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-1/2 -translate-x-1/2 -top-11 z-50 px-2.5 py-1.5 rounded-full bg-[#FBF8F2]/96 backdrop-blur-md border border-[#D8CEBE] shadow-[0_10px_24px_-10px_rgba(36,33,30,0.28)] flex items-center gap-2 whitespace-nowrap"
                >
                  <span className="text-[11px] font-medium text-[#24211E] pl-0.5">
                    {item.shortName}
                  </span>

                  <div className="flex items-center gap-1.5 border-l border-[#E2DACB] pl-2">
                    {item.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        title={v.label}
                        aria-label={`${item.shortName}切换为${v.label}`}
                        onClick={() =>
                          updatePlacedItemVariant(placed.instanceId, v.id)
                        }
                        className={`cursor-pointer w-4 h-4 rounded-full border transition-transform ${
                          variant.id === v.id
                            ? "border-[#24211E] scale-110 ring-1 ring-[#6E4B35] ring-offset-1"
                            : "border-black/20 opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: v.colorHex }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1 border-l border-[#E2DACB] pl-1.5">
                    <button
                      type="button"
                      title="复制一个"
                      aria-label={`复制${item.shortName}`}
                      onClick={() => duplicatePlacedItem(placed.instanceId)}
                      className="cursor-pointer p-1 rounded-full text-[#5B544C] hover:text-[#24211E] hover:bg-[#EFE7D8]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="删除"
                      aria-label={`删除${item.shortName}`}
                      onClick={() => removePlacedItem(placed.instanceId)}
                      className="cursor-pointer p-1 rounded-full text-[#8B4B39] hover:text-[#6B2D1C] hover:bg-[#F3E2DD]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* 模块图形主体（平时零边框、零按钮、零文字干扰） */}
              <div
                ref={(el) => {
                  itemInnerRefs.current[placed.instanceId] = el;
                }}
                className={`${getStageWidthClass(item)} transition-shadow ${
                  isSelected
                    ? "drop-shadow-[0_10px_22px_rgba(36,33,30,0.22)]"
                    : "hover:drop-shadow-[0_6px_14px_rgba(36,33,30,0.16)]"
                }`}
              >
                <ProductIllustration item={item} variant={variant} />
              </div>
            </div>
          );
        })}

        {/* 5. 从底部道具栏拖出时的幽灵跟随预览 */}
        {dockDrag && (() => {
          const item = catalogItemsBySku[dockDrag.skuId];
          if (!item) return null;
          const variant = getVariant(item, item.defaultVariantId);
          const transformOriginClass =
            item.anchorMode === "bottom"
              ? "-translate-x-1/2 -translate-y-full"
              : "-translate-x-1/2 -translate-y-1/2";
          return (
            <div
              style={{ left: `${dockDrag.x}%`, top: `${dockDrag.y}%` }}
              className={`pointer-events-none fixed ${transformOriginClass} z-50 opacity-80 scale-95`}
            >
              <div className={getStageWidthClass(item)}>
                <ProductIllustration item={item} variant={variant} />
              </div>
            </div>
          );
        })()}
      </div>

      {/* 6. 底部悬浮道具栏 */}
      <VisualDock
        onStartDockDrag={handleStartDockDrag}
        onQuickClickItem={(skuId) => quickAddPlacedItem(skuId)}
      />
    </div>
  );
}
