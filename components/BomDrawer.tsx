"use client";

import React from "react";
import { FileImage, Minus, Plus, ReceiptText, X } from "lucide-react";
import { catalogItemsBySku, getVariant } from "@/lib/catalog";
import { computeBomSummary, useDeskStore } from "@/store/useDeskStore";
import { ProductIllustration } from "@/components/ProductIllustration";

export function BomDrawer() {
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);

  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

  if (!bomDrawerOpen) return null;

  const bom = computeBomSummary({
    deskLength,
    deskTopVariantId,
    deskFrameVariantId,
    wallBays,
    wallModules,
    placedItems,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="我的清单抽屉"
      onClick={() => setBomDrawerOpen(false)}
      className="fixed inset-0 z-50 bg-[#24211E]/25 backdrop-blur-[2px] flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] h-full bg-[#FBF8F2] border-l border-[#DFD7C8] shadow-2xl flex flex-col"
      >
        {/* 抽屉头部 */}
        <div className="px-6 pt-5 pb-4 border-b border-[#E2DACB] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
              <ReceiptText className="w-3 h-3" aria-hidden="true" />
              Bill of Materials
            </div>
            <h2 className="font-editorial text-[22px] leading-tight text-[#24211E] mt-1">
              我的真实 SKU 清单
            </h2>
            <p className="text-[11.5px] text-[#7A746C] mt-0.5 tabular-nums">
              已合并同类项 · 共 {bom.lines.length} 组 · {bom.totalPieces} 件模块
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBomDrawerOpen(false)}
            aria-label="关闭我的清单"
            className="cursor-pointer p-1.5 rounded-full border border-[#E2DACB] bg-[#F6F1E7] text-[#7A746C] hover:text-[#24211E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 清单列表 */}
        <div className="flex-1 overflow-y-auto editorial-scroll px-6 py-3 divide-y divide-[#E2DACB]/80">
          {bom.lines.map((line) => {
            const item = catalogItemsBySku[line.skuId];
            if (!item) return null;
            const variant = getVariant(item, line.variantId);

            return (
              <div
                key={line.key}
                onClick={() => {
                  if (line.isBaseStructure) {
                    setSelectedTarget({
                      type:
                        item.category === "desk_top"
                          ? "desk_top"
                          : "desk_frame",
                    });
                  } else if (line.instanceIds[0]) {
                    setSelectedTarget({
                      type: "instance",
                      instanceId: line.instanceIds[0],
                    });
                  }
                }}
                className="py-3.5 flex items-start gap-3 cursor-pointer hover:bg-[#F6F1E7]/50 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="w-14 h-11 rounded-md border border-[#E2DACB] bg-[#F6F1E7] p-1.5 flex items-center justify-center shrink-0">
                  <ProductIllustration item={item} variant={variant} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-[#EFE7D8] text-[#5C4B3B]">
                          {line.skuId}
                        </span>
                        {line.isOwnedPlaceholder && (
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[#E6DDD0] text-[#6E4B35] font-medium">
                            已有设备
                          </span>
                        )}
                        {line.isBaseStructure && (
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[#F1ECE2] text-[#7A746C]">
                            底座
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] font-medium text-[#24211E] mt-1">
                        {line.name}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {line.isOwnedPlaceholder ? (
                        <span className="text-[11.5px] text-[#7A746C]">
                          不计入总价
                        </span>
                      ) : (
                        <>
                          <div className="text-[13.5px] font-medium tabular-nums text-[#24211E]">
                            ${line.subtotalUsd.toLocaleString()}
                          </div>
                          <div className="text-[10.5px] text-[#7A746C] tabular-nums">
                            ${line.unitPriceUsd} × {line.quantity}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-[#7A746C] flex items-center gap-1.5 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: line.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{line.variantLabel}</span>
                      <span>·</span>
                      <span className="tabular-nums shrink-0">
                        {line.dimensionsCm.w}×{line.dimensionsCm.d}×
                        {line.dimensionsCm.h}cm
                      </span>
                    </div>

                    {!line.isBaseStructure && (
                      <div
                        className="inline-flex items-center border border-[#D8CEBE] rounded-full bg-[#F6F1E7] shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`减少一个${line.name}`}
                          onClick={() => {
                            const lastId =
                              line.instanceIds[line.instanceIds.length - 1];
                            if (lastId) removePlacedItem(lastId);
                          }}
                          className="cursor-pointer p-1 text-[#7A746C] hover:text-[#24211E]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-1.5 text-[11px] font-medium tabular-nums text-[#24211E]">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`增加一个${line.name}`}
                          onClick={() => quickAddPlacedItem(line.skuId)}
                          className="cursor-pointer p-1 text-[#7A746C] hover:text-[#24211E]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 底部总价与生成杂志图入口 */}
        <div className="px-6 py-4 border-t border-[#E2DACB] bg-[#F6F1E7] space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[12.5px] text-[#7A746C]">
              预估配置总价（不含已有设备）
            </span>
            <span className="font-editorial text-[28px] leading-none tabular-nums text-[#24211E]">
              ${bom.totalPriceUsd.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setBomDrawerOpen(false);
              setStudioMode("supply_trace");
            }}
            className="cursor-pointer w-full py-2 rounded-full border border-[#D8CEBE] bg-[#FBF8F2] text-[#24211E] text-[12px] font-medium hover:bg-[#EFE7D8] transition-colors"
          >
            打开 AI 中国供应链拆单与双语装机单 →
          </button>

          <button
            type="button"
            onClick={() => {
              setBomDrawerOpen(false);
              setPosterModalOpen(true);
            }}
            className="cursor-pointer w-full py-2.5 rounded-full bg-[#24211E] text-[#FBF8F2] text-[12.5px] font-medium inline-flex items-center justify-center gap-2 hover:bg-[#3A342F] transition-colors"
          >
            <FileImage className="w-4 h-4 text-[#C7A47C]" aria-hidden="true" />
            生成杂志风搭配图海报
          </button>
        </div>
      </aside>
    </div>
  );
}
