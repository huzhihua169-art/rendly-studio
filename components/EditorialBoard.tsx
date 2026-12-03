"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { toPng } from "html-to-image";
import {
  Box,
  Check,
  Download,
  GripHorizontal,
  Layers,
  LayoutGrid,
  Move,
  Palette,
} from "lucide-react";
import { catalogData, getVariant } from "@/lib/catalog";
import { computeDeskSummary, useDeskStore } from "@/store/useDeskStore";
import type { CatalogItem, Position2D } from "@/types/catalog";
import { ProductIllustration } from "@/components/ProductIllustration";

gsap.registerPlugin(useGSAP);

function getCardWidthClass(item: CatalogItem) {
  switch (item.category) {
    case "desk_top":
      return item.dimensionsCm.w >= 220
        ? "w-[218px] xl:w-[244px]"
        : "w-[202px] xl:w-[226px]";
    case "desk_frame":
      return "w-[200px] xl:w-[224px]";
    case "monitor_riser":
      return "w-[178px] xl:w-[198px]";
    case "pegboard":
      return "w-[162px] xl:w-[180px]";
    case "overhead_shelf":
      return "w-[170px] xl:w-[190px]";
    case "headphone_hook":
      return "w-[82px] xl:w-[92px]";
    case "desk_tray":
      return "w-[122px] xl:w-[136px]";
    case "ambient_gear":
      return item.isOwnedPlaceholder
        ? "w-[122px] xl:w-[136px]"
        : "w-[98px] xl:w-[110px]";
  }
}

function CurvedEditorialArrow({
  direction,
}: {
  direction: "down" | "up";
}) {
  if (direction === "down") {
    return (
      <svg
        width="48"
        height="17"
        viewBox="0 0 48 17"
        className="text-[#5C5348] shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M 8 1 C 19 3, 27 8, 30 15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M 26 12.5 L 30.4 15.8 L 32.8 10.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width="48"
      height="17"
      viewBox="0 0 48 17"
      className="text-[#5C5348] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M 10 16 C 19 14, 27 9, 30 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M 26 4.8 L 30.4 1.5 L 32.8 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditorialBoard() {
  const deskLength = useDeskStore((s) => s.deskLength);
  const globalWood = useDeskStore((s) => s.globalWood);
  const globalMetal = useDeskStore((s) => s.globalMetal);
  const moodSwatches = useDeskStore((s) => s.moodSwatches);
  const modules = useDeskStore((s) => s.modules);
  const activeTab = useDeskStore((s) => s.activeTab);
  const selectedSkuId = useDeskStore((s) => s.selectedSkuId);
  const autoArrangeTick = useDeskStore((s) => s.autoArrangeTick);
  const lastTransitionReason = useDeskStore((s) => s.lastTransitionReason);

  const setActiveTab = useDeskStore((s) => s.setActiveTab);
  const setGlobalWood = useDeskStore((s) => s.setGlobalWood);
  const setGlobalMetal = useDeskStore((s) => s.setGlobalMetal);
  const setMoodSwatch = useDeskStore((s) => s.setMoodSwatch);
  const updateItemPosition = useDeskStore((s) => s.updateItemPosition);
  const autoArrangeLayout = useDeskStore((s) => s.autoArrangeLayout);
  const setSelectedSkuId = useDeskStore((s) => s.setSelectedSkuId);

  const summary = computeDeskSummary(modules, deskLength);

  const boardScopeRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const animRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevPositionsRef = useRef<Record<string, Position2D>>({});
  const prevActiveKeyRef = useRef<string>("");

  const [openSwatchEditor, setOpenSwatchEditor] = useState<
    "wall" | "floor" | null
  >(null);
  const [draggingSkuId, setDraggingSkuId] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<
    "idle" | "exporting" | "done" | "error"
  >("idle");

  // 跟踪上一次各组件位置，以便一键整理排版时做平滑位移动画
  useEffect(() => {
    const snap: Record<string, Position2D> = {};
    for (const { item, selection } of summary.activeItems) {
      snap[item.sku_id] = { ...selection.position };
    }
    const timer = requestAnimationFrame(() => {
      prevPositionsRef.current = snap;
    });
    return () => cancelAnimationFrame(timer);
  }, [summary.activeItems]);

  const activeIdsKey = summary.activeItems
    .map((x) => `${x.item.sku_id}:${x.selection.variantId}:${x.selection.quantity}`)
    .join("|");

  // GSAP 入场与材质/组件切换微动效
  useGSAP(
    () => {
      if (activeTab !== "2d") return;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        // 尊重系统减少动态效果设置
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (prevActiveKeyRef.current === "") {
          // 首次挂载入场
          gsap.from(".collage-anim", {
            opacity: 0,
            y: 12,
            scale: 0.96,
            duration: 0.48,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          });
        } else if (
          prevActiveKeyRef.current !== activeIdsKey &&
          lastTransitionReason !== "layout"
        ) {
          gsap.fromTo(
            ".collage-anim",
            { opacity: 0.78, scale: 0.965 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.36,
              stagger: 0.02,
              ease: "power2.out",
              clearProps: "transform,opacity",
            }
          );
        }
        prevActiveKeyRef.current = activeIdsKey;
      });

      return () => mm.revert();
    },
    {
      scope: boardScopeRef,
      dependencies: [activeIdsKey, activeTab],
    }
  );

  // 一键自动整理排版 GSAP 平滑归位
  useGSAP(
    () => {
      if (autoArrangeTick === 0 || activeTab !== "2d") return;
      const stageEl = stageRef.current;
      if (!stageEl) return;

      const stageRect = stageEl.getBoundingClientRect();
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        summary.activeItems.forEach(({ item, selection }, idx) => {
          const animEl = animRefs.current[item.sku_id];
          const prev = prevPositionsRef.current[item.sku_id];
          if (!animEl) return;

          const dx = prev
            ? ((prev.x - selection.position.x) / 100) * stageRect.width
            : 0;
          const dy = prev
            ? ((prev.y - selection.position.y) / 100) * stageRect.height
            : 0;

          gsap.fromTo(
            animEl,
            { x: dx, y: dy, scale: 0.97 },
            {
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.56,
              delay: idx * 0.02,
              ease: "power3.out",
              clearProps: "transform",
            }
          );
        });
      });

      return () => mm.revert();
    },
    {
      scope: boardScopeRef,
      dependencies: [autoArrangeTick],
    }
  );

  // 鼠标指针拖拽处理
  const dragSessionRef = useRef<{
    skuId: string;
    startClientX: number;
    startClientY: number;
    startPos: Position2D;
    latestPos: Position2D;
    stageWidth: number;
    stageHeight: number;
  } | null>(null);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    skuId: string,
    currentPos: Position2D
  ) => {
    if (e.button !== 0) return;
    const stageEl = stageRef.current;
    const slotEl = slotRefs.current[skuId];
    if (!stageEl || !slotEl) return;

    e.stopPropagation();
    setSelectedSkuId(skuId);
    setOpenSwatchEditor(null);

    const animEl = animRefs.current[skuId];
    if (animEl) gsap.killTweensOf(animEl);

    const rect = stageEl.getBoundingClientRect();
    dragSessionRef.current = {
      skuId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPos: { ...currentPos },
      latestPos: { ...currentPos },
      stageWidth: Math.max(rect.width, 320),
      stageHeight: Math.max(rect.height, 280),
    };
    setDraggingSkuId(skuId);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session) return;
    const slotEl = slotRefs.current[session.skuId];
    if (!slotEl) return;

    const dxPct = ((e.clientX - session.startClientX) / session.stageWidth) * 100;
    const dyPct = ((e.clientY - session.startClientY) / session.stageHeight) * 100;

    const nextX = Math.min(91, Math.max(9, session.startPos.x + dxPct));
    const nextY = Math.min(89, Math.max(11, session.startPos.y + dyPct));

    session.latestPos = { x: nextX, y: nextY };
    slotEl.style.left = `${nextX}%`;
    slotEl.style.top = `${nextY}%`;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragSessionRef.current = null;
    setDraggingSkuId(null);
    updateItemPosition(session.skuId, session.latestPos);
  };

  // 键盘微调支持（无障碍）
  const handleCardKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    skuId: string,
    pos: Position2D
  ) => {
    const step = e.shiftKey ? 4 : 1.5;
    let next: Position2D | null = null;
    if (e.key === "ArrowLeft") next = { x: pos.x - step, y: pos.y };
    if (e.key === "ArrowRight") next = { x: pos.x + step, y: pos.y };
    if (e.key === "ArrowUp") next = { x: pos.x, y: pos.y - step };
    if (e.key === "ArrowDown") next = { x: pos.x, y: pos.y + step };
    if (next) {
      e.preventDefault();
      updateItemPosition(skuId, next);
    }
  };

  // 导出高清搭配图 PNG
  const handleExportPng = async () => {
    if (!exportRef.current || activeTab !== "2d") return;
    try {
      setExportStatus("exporting");
      setOpenSwatchEditor(null);
      setSelectedSkuId(null);
      if (typeof document !== "undefined" && "fonts" in document) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 80));

      const dataUrl = await toPng(exportRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#F6F1E7",
        filter: (node) => {
          if (
            node instanceof HTMLElement &&
            node.dataset.exportIgnore === "true"
          ) {
            return false;
          }
          return true;
        },
      });

      const link = document.createElement("a");
      link.download = `rendly-moodboard-${deskLength}cm-${globalWood}.png`;
      link.href = dataUrl;
      link.click();

      setExportStatus("done");
      setTimeout(() => setExportStatus("idle"), 2400);
    } catch {
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 3000);
    }
  };

  const wallPresets =
    catalogData.roomSpec.referenceSwatches.find((s) => s.id === "wall")
      ?.presets ?? [];
  const floorPresets =
    catalogData.roomSpec.referenceSwatches.find((s) => s.id === "floor")
      ?.presets ?? [];

  return (
    <main
      ref={boardScopeRef}
      className="flex-1 min-w-0 h-full flex flex-col paper-grain overflow-hidden"
      onClick={() => {
        setOpenSwatchEditor(null);
        setSelectedSkuId(null);
      }}
    >
      {/* 顶部模式切换与工具栏 */}
      <header className="px-6 py-3 border-b border-[#E2DACB] bg-[#FBF8F2]/85 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div
          role="tablist"
          aria-label="画布视图模式"
          className="flex items-center gap-1 p-1 rounded-lg bg-[#EFE7D8]/75 border border-[#E2DACB]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "2d"}
            onClick={(e) => {
              e.stopPropagation();
              setActiveTab("2d");
            }}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12.5px] transition-all ${
              activeTab === "2d"
                ? "bg-[#FBF8F2] text-[#24211E] font-medium shadow-[0_1px_2px_rgba(36,33,30,0.08)]"
                : "text-[#7A746C] hover:text-[#24211E]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            2D 杂志拼贴
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "3d"}
            onClick={(e) => {
              e.stopPropagation();
              setActiveTab("3d");
            }}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12.5px] transition-all ${
              activeTab === "3d"
                ? "bg-[#FBF8F2] text-[#24211E] font-medium shadow-[0_1px_2px_rgba(36,33,30,0.08)]"
                : "text-[#7A746C] hover:text-[#24211E]"
            }`}
          >
            <Box className="w-3.5 h-3.5" aria-hidden="true" />
            3D 预览（第 2 步敬请期待）
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === "2d" && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  autoArrangeLayout();
                }}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CEBE] bg-[#FBF8F2] text-[12.5px] text-[#24211E] hover:border-[#6E4B35] transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#6E4B35]" aria-hidden="true" />
                一键自动整理排版
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportPng();
                }}
                disabled={exportStatus === "exporting"}
                className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24211E] text-[#FBF8F2] text-[12.5px] hover:bg-[#3A342F] disabled:opacity-60 transition-colors"
              >
                {exportStatus === "done" ? (
                  <Check className="w-3.5 h-3.5 text-[#C7A47C]" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {exportStatus === "exporting"
                  ? "生成高清图中…"
                  : exportStatus === "done"
                    ? "已导出高清 PNG"
                    : exportStatus === "error"
                      ? "导出失败，请重试"
                      : "导出高清搭配图 PNG"}
              </button>
            </>
          )}
        </div>
      </header>

      {/* 画布主视口 */}
      <div className="flex-1 overflow-y-auto editorial-scroll p-4 lg:p-5">
        {activeTab === "3d" ? (
          <div className="max-w-3xl mx-auto my-8 rounded-xl border border-[#E2DACB] bg-[#FBF8F2] p-10 text-center space-y-5">
            <div className="text-[11px] tracking-[0.2em] uppercase text-[#7A746C]">
              Phase 02 · Spatial Preview Roadmap
            </div>
            <h2 className="font-editorial text-[32px] leading-tight text-[#24211E]">
              3D 空间预览将于第 2 阶段开放
            </h2>
            <p className="text-[14px] text-[#7A746C] max-w-lg mx-auto leading-relaxed">
              当前 MVP 第 1 阶段聚焦「2D 杂志风拼贴搭配板 + 真实 SKU 清单」。第 2 阶段将把当前 {deskLength}cm 模块化桌面配置直接映射至 {catalogData.roomSpec.dimensionsM.w}m × {catalogData.roomSpec.dimensionsM.d}m 双人电竞房三维样板。
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("2d")}
                className="cursor-pointer px-5 py-2.5 rounded-lg bg-[#24211E] text-[#FBF8F2] text-[13px] hover:bg-[#3A342F] transition-colors"
              >
                返回 2D 杂志拼贴画板
              </button>
            </div>
          </div>
        ) : (
          /* 可导出杂志画板区域 */
          <div
            ref={exportRef}
            className="max-w-[1060px] mx-auto rounded-xl border border-[#DFD7C8] paper-grain shadow-[0_14px_40px_-24px_rgba(36,33,30,0.22)] overflow-hidden"
          >
            {/* 杂志刊头横幅 */}
            <div className="px-6 pt-4 pb-3 border-b border-[#E2DACB] flex flex-wrap items-end justify-between gap-4 bg-[#FBF8F2]/60">
              <div>
                <div className="text-[10px] tracking-[0.22em] uppercase text-[#7A746C]">
                  Issue No. 01 · Editorial Furniture Moodboard
                </div>
                <h2 className="font-editorial text-[26px] lg:text-[29px] leading-tight text-[#24211E] mt-0.5">
                  Modular Desk Composition
                </h2>
              </div>

              <div className="text-right">
                <div className="font-handwriting text-[19px] leading-none text-[#6E4B35]">
                  {catalogData.roomSpec.dimensionsM.w}m ×{" "}
                  {catalogData.roomSpec.dimensionsM.d}m Studio Room
                </div>
                <div className="mt-1 text-[10.5px] tracking-[0.12em] uppercase text-[#7A746C] tabular-nums">
                  {deskLength} CM SPAN ·{" "}
                  {globalWood === "walnut" ? "WALNUT" : "LIGHT OAK"} ·{" "}
                  {globalMetal === "matte_black"
                    ? "MATTE BLACK"
                    : "BRUSHED SILVER"}
                </div>
              </div>
            </div>

            {/* 画布上半区：色彩与材质情绪板 */}
            <section
              aria-label="色彩与材质情绪板"
              className="px-6 py-3.5 border-b border-[#E2DACB] bg-[#FBF8F2]/45"
            >
              <div className="mb-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Palette className="w-3.5 h-3.5 text-[#7A746C] shrink-0" aria-hidden="true" />
                    <span className="text-[10.5px] tracking-[0.14em] uppercase text-[#7A746C] truncate">
                      Material & Color Moodboard · 点击色块可微调参考色彩
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {catalogData.roomSpec.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full border border-[#DFD6C7] bg-[#F6F1E7] text-[10px] tracking-wide text-[#5B544C] whitespace-nowrap"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* 墙面参考色块 */}
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSwatchEditor(
                        openSwatchEditor === "wall" ? null : "wall"
                      )
                    }
                    className="cursor-pointer w-full text-left rounded-lg border border-[#E2DACB] bg-[#FBF8F2] p-2 hover:border-[#C7A47C] transition-colors group"
                  >
                    <div
                      className="h-9 rounded-md border border-black/10 transition-colors"
                      style={{ backgroundColor: moodSwatches.wallHex }}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-1.5">
                      <span className="text-[11.5px] font-medium text-[#24211E] truncate min-w-0">
                        墙面 · {moodSwatches.wallLabel}
                      </span>
                      <span className="font-mono text-[9.5px] text-[#7A746C] uppercase shrink-0">
                        {moodSwatches.wallHex}
                      </span>
                    </div>
                  </button>

                  {openSwatchEditor === "wall" && (
                    <div
                      data-export-ignore="true"
                      className="absolute left-0 top-full mt-2 z-30 w-60 rounded-lg border border-[#D8CEBE] bg-[#FBF8F2] p-3 shadow-lg space-y-2.5"
                    >
                      <div className="text-[11px] font-medium text-[#24211E]">
                        微调房间墙面色
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {wallPresets.map((p) => (
                          <button
                            key={p.hex}
                            type="button"
                            onClick={() => setMoodSwatch("wall", p.hex, p.label)}
                            className="cursor-pointer flex items-center gap-1.5 px-2 py-1 rounded border border-[#E2DACB] hover:border-[#6E4B35] text-[11px] text-[#24211E]"
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: p.hex }}
                            />
                            <span className="truncate">{p.label}</span>
                          </button>
                        ))}
                      </div>
                      <label className="flex items-center justify-between pt-2 border-t border-[#E2DACB] text-[11px] text-[#7A746C]">
                        <span>自定义取色</span>
                        <input
                          type="color"
                          value={moodSwatches.wallHex}
                          onChange={(e) =>
                            setMoodSwatch("wall", e.target.value, "自定义墙色")
                          }
                          className="cursor-pointer w-7 h-5 rounded border border-[#D8CEBE] bg-transparent"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* 地板参考色块 */}
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSwatchEditor(
                        openSwatchEditor === "floor" ? null : "floor"
                      )
                    }
                    className="cursor-pointer w-full text-left rounded-lg border border-[#E2DACB] bg-[#FBF8F2] p-2 hover:border-[#C7A47C] transition-colors group"
                  >
                    <div
                      className="h-9 rounded-md border border-black/10 transition-colors"
                      style={{ backgroundColor: moodSwatches.floorHex }}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-1.5">
                      <span className="text-[11.5px] font-medium text-[#24211E] truncate min-w-0">
                        地板 · {moodSwatches.floorLabel}
                      </span>
                      <span className="font-mono text-[9.5px] text-[#7A746C] uppercase shrink-0">
                        {moodSwatches.floorHex}
                      </span>
                    </div>
                  </button>

                  {openSwatchEditor === "floor" && (
                    <div
                      data-export-ignore="true"
                      className="absolute left-0 top-full mt-2 z-30 w-60 rounded-lg border border-[#D8CEBE] bg-[#FBF8F2] p-3 shadow-lg space-y-2.5"
                    >
                      <div className="text-[11px] font-medium text-[#24211E]">
                        微调房间地板色
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {floorPresets.map((p) => (
                          <button
                            key={p.hex}
                            type="button"
                            onClick={() =>
                              setMoodSwatch("floor", p.hex, p.label)
                            }
                            className="cursor-pointer flex items-center gap-1.5 px-2 py-1 rounded border border-[#E2DACB] hover:border-[#6E4B35] text-[11px] text-[#24211E]"
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: p.hex }}
                            />
                            <span className="truncate">{p.label}</span>
                          </button>
                        ))}
                      </div>
                      <label className="flex items-center justify-between pt-2 border-t border-[#E2DACB] text-[11px] text-[#7A746C]">
                        <span>自定义取色</span>
                        <input
                          type="color"
                          value={moodSwatches.floorHex}
                          onChange={(e) =>
                            setMoodSwatch("floor", e.target.value, "自定义地板")
                          }
                          className="cursor-pointer w-7 h-5 rounded border border-[#D8CEBE] bg-transparent"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* 当前木色块（点击可在胡桃木/浅橡木间切换） */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGlobalWood(globalWood === "walnut" ? "oak" : "walnut");
                  }}
                  title="点击切换全局木色"
                  className="cursor-pointer text-left rounded-lg border border-[#E2DACB] bg-[#FBF8F2] p-2 hover:border-[#6E4B35] transition-colors"
                >
                  <div
                    className="h-9 rounded-md border border-black/10 transition-colors"
                    style={{
                      backgroundColor:
                        globalWood === "walnut" ? "#6E4B35" : "#C7A47C",
                    }}
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-1.5">
                    <span className="text-[11.5px] font-medium text-[#24211E] truncate min-w-0">
                      木色 · {globalWood === "walnut" ? "胡桃木" : "浅橡木"}
                    </span>
                    <span className="font-mono text-[9.5px] text-[#7A746C] shrink-0">
                      {globalWood === "walnut" ? "#6E4B35" : "#C7A47C"}
                    </span>
                  </div>
                </button>

                {/* 当前金属色块（点击可在哑光黑/拉丝银间切换） */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGlobalMetal(
                      globalMetal === "matte_black"
                        ? "brushed_silver"
                        : "matte_black"
                    );
                  }}
                  title="点击切换全局金属色"
                  className="cursor-pointer text-left rounded-lg border border-[#E2DACB] bg-[#FBF8F2] p-2 hover:border-[#6E4B35] transition-colors"
                >
                  <div
                    className="h-9 rounded-md border border-black/10 transition-colors"
                    style={{
                      backgroundColor:
                        globalMetal === "matte_black" ? "#1F1F1F" : "#C9CDD1",
                    }}
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-1.5">
                    <span className="text-[11.5px] font-medium text-[#24211E] truncate min-w-0">
                      金属 ·{" "}
                      {globalMetal === "matte_black" ? "哑光黑" : "拉丝银"}
                    </span>
                    <span className="font-mono text-[9.5px] text-[#7A746C] shrink-0">
                      {globalMetal === "matte_black" ? "#1F1F1F" : "#C9CDD1"}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* 画布下半区：产品独立陈列拼贴区 */}
            <section aria-label="产品独立陈列拼贴区" className="p-4 lg:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-[10.5px] tracking-[0.16em] uppercase text-[#7A746C]">
                  <Move className="w-3.5 h-3.5" aria-hidden="true" />
                  Product Collage Plate · 可直接拖拽任意单品调整构图
                </div>
                <div className="font-handwriting text-[17px] text-[#6E4B35]">
                  Curated {summary.activeItems.length} Pieces · Ready to Build
                </div>
              </div>

              <div
                ref={stageRef}
                className="relative w-full h-[530px] lg:h-[545px] rounded-lg border border-[#E6DFD1] bg-[#FBF8F2]/65 overflow-hidden select-none"
              >
                {/* 极淡杂志裁切十字定位角标 */}
                <span className="pointer-events-none absolute top-3 left-3 text-[11px] text-[#B7AEA0] font-mono">
                  +
                </span>
                <span className="pointer-events-none absolute top-3 right-3 text-[11px] text-[#B7AEA0] font-mono">
                  +
                </span>
                <span className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-[#B7AEA0] font-mono">
                  +
                </span>
                <span className="pointer-events-none absolute bottom-3 right-3 text-[11px] text-[#B7AEA0] font-mono">
                  +
                </span>

                {summary.activeItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-[#7A746C] text-[13px]">
                    暂无展示组件，请在左侧模块库勾选添加。
                  </div>
                ) : (
                  summary.activeItems.map(({ item, selection }, index) => {
                    const variant = getVariant(item, selection.variantId);
                    const isSelected = selectedSkuId === item.sku_id;
                    const isDragging = draggingSkuId === item.sku_id;
                    const labelAbove = (item.annotationOffset?.dy ?? -40) < 0;

                    return (
                      <div
                        key={item.sku_id}
                        ref={(el) => {
                          slotRefs.current[item.sku_id] = el;
                        }}
                        tabIndex={0}
                        role="group"
                        aria-label={`${item.name}，可用方向键微调摆放位置`}
                        onKeyDown={(e) =>
                          handleCardKeyDown(e, item.sku_id, selection.position)
                        }
                        onPointerDown={(e) =>
                          handlePointerDown(e, item.sku_id, selection.position)
                        }
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        style={{
                          left: `${selection.position.x}%`,
                          top: `${selection.position.y}%`,
                          transform: "translate(-50%, -50%)",
                          zIndex: isDragging ? 40 : isSelected ? 30 : 10 + index,
                        }}
                        className={`collage-slot absolute focus:outline-none ${
                          isDragging ? "cursor-grabbing" : "cursor-grab"
                        }`}
                      >
                        <div
                          ref={(el) => {
                            animRefs.current[item.sku_id] = el;
                          }}
                          className={`collage-anim group relative flex flex-col items-center rounded-lg px-2 py-1.5 transition-shadow ${
                            isSelected || isDragging
                              ? "ring-1 ring-[#6E4B35]/55 bg-[#FBF8F2]/85 shadow-[0_12px_28px_-14px_rgba(36,33,30,0.28)]"
                              : "hover:bg-[#FBF8F2]/55"
                          }`}
                        >
                          {/* 顶部手写标注 + 细曲线箭头 */}
                          {labelAbove && (
                            <div className="flex flex-col items-center mb-0.5 pointer-events-none">
                              <span className="font-handwriting text-[15.5px] leading-none text-[#3C352E] whitespace-nowrap">
                                {item.editorialLabel}
                              </span>
                              <CurvedEditorialArrow direction="down" />
                            </div>
                          )}

                          {/* 产品正视 SVG 图 */}
                          <div
                            className={`${getCardWidthClass(item)} relative pointer-events-none`}
                          >
                            <ProductIllustration item={item} variant={variant} />

                            {/* 编号与数量小徽章 */}
                            <div className="absolute -top-0.5 -left-0.5 flex items-center gap-1">
                              <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-[#F6F1E7]/90 border border-[#DFD6C7] text-[#5E564C]">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              {selection.quantity > 1 && (
                                <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-[#24211E] text-[#FBF8F2]">
                                  ×{selection.quantity}
                                </span>
                              )}
                            </div>

                            {item.isOwnedPlaceholder && (
                              <span className="absolute -top-0.5 -right-0.5 text-[9px] px-1.5 py-0.5 rounded bg-[#EAE2D3] border border-[#C7B9A1] text-[#6E4B35] font-medium">
                                已有设备占位
                              </span>
                            )}
                          </div>

                          {/* 底部手写标注 + 细曲线箭头 */}
                          {!labelAbove && (
                            <div className="flex flex-col items-center mt-0.5 pointer-events-none">
                              <CurvedEditorialArrow direction="up" />
                              <span className="font-handwriting text-[15.5px] leading-none text-[#3C352E] whitespace-nowrap">
                                {item.editorialLabel}
                              </span>
                            </div>
                          )}

                          {/* 精致中文副标题（选中或悬浮可见） */}
                          <div
                            className={`mt-0.5 flex items-center gap-1 text-[10px] text-[#7A746C] whitespace-nowrap transition-opacity ${
                              isSelected || isDragging
                                ? "opacity-100"
                                : "opacity-85 group-hover:opacity-100"
                            }`}
                          >
                            <GripHorizontal
                              data-export-ignore="true"
                              className="w-3 h-3 opacity-55"
                              aria-hidden="true"
                            />
                            <span>{item.name}</span>
                            <span>·</span>
                            <span>{variant.label}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* 杂志版式落款注脚 */}
              <div className="mt-4 pt-3 border-t border-[#E2DACB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A746C]">
                <span>
                  Rendly Modular Desk Archive · 单一数据源 SKU 驱动（{summary.activeCount} 件）
                </span>
                <span className="tabular-nums">
                  Room {catalogData.roomSpec.dimensionsM.w}m ×{" "}
                  {catalogData.roomSpec.dimensionsM.d}m · Est. $
                  {summary.totalPriceUsd.toLocaleString()} (Excl. Owned Gear)
                </span>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
