"use client";

import React from "react";
import { PanelRightClose, PanelRightOpen, ReceiptText } from "lucide-react";
import { getVariant } from "@/lib/catalog";
import { computeDeskSummary, useDeskStore } from "@/store/useDeskStore";

export function RightBomPanel() {
  const deskLength = useDeskStore((s) => s.deskLength);
  const modules = useDeskStore((s) => s.modules);
  const bomCollapsed = useDeskStore((s) => s.bomCollapsed);
  const selectedSkuId = useDeskStore((s) => s.selectedSkuId);

  const setBomCollapsed = useDeskStore((s) => s.setBomCollapsed);
  const setSelectedSkuId = useDeskStore((s) => s.setSelectedSkuId);

  const summary = computeDeskSummary(modules, deskLength);

  if (bomCollapsed) {
    return (
      <aside
        aria-label="已折叠 SKU 物料清单"
        className="w-full lg:w-[52px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#E2DACB] bg-[#FBF8F2] flex lg:flex-col items-center px-4 py-3 lg:px-0 lg:py-4 justify-between lg:h-full"
      >
        <button
          type="button"
          onClick={() => setBomCollapsed(false)}
          aria-label="展开 SKU 物料清单"
          title="展开 SKU 物料清单"
          className="cursor-pointer p-2 rounded-lg border border-[#E2DACB] bg-[#F6F1E7] text-[#24211E] hover:border-[#6E4B35] transition-colors"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>

        <div className="hidden lg:block text-[11px] tracking-[0.2em] uppercase text-[#7A746C] select-none [writing-mode:vertical-rl]">
          SKU 物料清单 · BOM ({summary.activeCount})
        </div>
        <div className="lg:hidden text-[12px] tracking-[0.12em] uppercase text-[#7A746C]">
          SKU 物料清单 · BOM ({summary.activeCount})
        </div>

        <div className="text-[11px] font-medium tabular-nums text-[#24211E]">
          ${summary.totalPriceUsd}
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="SKU 物料清单"
      className="w-full lg:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#E2DACB] bg-[#FBF8F2] flex flex-col lg:h-full overflow-hidden"
    >
      {/* 头部 */}
      <div className="px-5 pt-5 pb-4 border-b border-[#E2DACB] flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
            <ReceiptText className="w-3 h-3" aria-hidden="true" />
            Bill of Materials
          </div>
          <h2 className="font-editorial text-[20px] leading-tight text-[#24211E] mt-1">
            真实 SKU 物料清单
          </h2>
          <p className="text-[11.5px] text-[#7A746C] mt-0.5 tabular-nums">
            已选 {summary.activeItems.length} 类 · 共 {summary.activeCount} 件组件
          </p>
        </div>

        <button
          type="button"
          onClick={() => setBomCollapsed(true)}
          aria-label="折叠 SKU 物料清单"
          title="折叠物料清单"
          className="cursor-pointer p-1.5 rounded-lg border border-[#E2DACB] bg-[#F6F1E7] text-[#7A746C] hover:text-[#24211E] hover:border-[#C7A47C] transition-colors"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* SKU 列表 */}
      <div className="flex-1 overflow-y-auto editorial-scroll px-5 py-3 divide-y divide-[#E2DACB]/80">
        {summary.activeItems.length === 0 ? (
          <div className="py-12 text-center text-[12.5px] text-[#7A746C]">
            当前未启用任何模块，请在左侧选择组件。
          </div>
        ) : (
          summary.activeItems.map(({ item, selection }) => {
            const variant = getVariant(item, selection.variantId);
            const isSelected = selectedSkuId === item.sku_id;
            const lineSubtotal = item.isOwnedPlaceholder
              ? 0
              : item.priceUsd * selection.quantity;

            return (
              <div
                key={item.sku_id}
                onClick={() => setSelectedSkuId(item.sku_id)}
                className={`py-3 cursor-pointer transition-colors rounded-md px-2 -mx-2 ${
                  isSelected ? "bg-[#F6F1E7]" : "hover:bg-[#F6F1E7]/55"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] tracking-wider px-1.5 py-0.5 rounded bg-[#EFE7D8] text-[#5C4B3B]">
                        {item.sku_id}
                      </span>
                      {item.isOwnedPlaceholder && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E6DDD0] text-[#6E4B35] font-medium">
                          已有设备
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] font-medium text-[#24211E] mt-1">
                      {item.name}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {item.isOwnedPlaceholder ? (
                      <span className="text-[12px] text-[#7A746C]">
                        不计入总价
                      </span>
                    ) : (
                      <>
                        <div className="text-[13px] font-medium tabular-nums text-[#24211E]">
                          ${lineSubtotal.toLocaleString()}
                        </div>
                        <div className="text-[10.5px] text-[#7A746C] tabular-nums">
                          ${item.priceUsd} × {selection.quantity}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#7A746C]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                      style={{ backgroundColor: variant.colorHex }}
                      aria-hidden="true"
                    />
                    {variant.label}
                    {item.category === "headphone_hook" &&
                      ` · ${
                        selection.mountTarget === "pegboard"
                          ? "洞洞板挂载"
                          : "桌边夹持"
                      }`}
                  </span>
                  <span className="tabular-nums">
                    {item.dimensionsCm.w}×{item.dimensionsCm.d}×
                    {item.dimensionsCm.h} cm
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 汇总底栏 */}
      <div className="px-5 py-4 border-t border-[#E2DACB] bg-[#F6F1E7]/75 space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-[12px] text-[#7A746C]">预估配置总价</span>
          <span className="font-editorial text-[26px] leading-none tabular-nums text-[#24211E]">
            ${summary.totalPriceUsd.toLocaleString()}
          </span>
        </div>
        <p className="text-[10.5px] text-[#7A746C] leading-relaxed">
          * 仅统计 Rendly 模块化组件（美元估算）；Marshall 音箱已标注为「已有设备占位」，不计入总价。
        </p>
      </div>
    </aside>
  );
}
