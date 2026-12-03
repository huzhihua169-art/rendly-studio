"use client";

import React from "react";
import {
  AlertCircle,
  Check,
  Info,
  Minus,
  Plus,
  Ruler,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  catalogData,
  getVariant,
} from "@/lib/catalog";
import { computeDeskSummary, useDeskStore } from "@/store/useDeskStore";

export function LeftConfigPanel() {
  const deskLength = useDeskStore((s) => s.deskLength);
  const globalWood = useDeskStore((s) => s.globalWood);
  const globalMetal = useDeskStore((s) => s.globalMetal);
  const modules = useDeskStore((s) => s.modules);
  const selectedSkuId = useDeskStore((s) => s.selectedSkuId);
  const guardrailNotice = useDeskStore((s) => s.guardrailNotice);

  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const setGlobalWood = useDeskStore((s) => s.setGlobalWood);
  const setGlobalMetal = useDeskStore((s) => s.setGlobalMetal);
  const toggleItem = useDeskStore((s) => s.toggleItem);
  const setItemVariant = useDeskStore((s) => s.setItemVariant);
  const setItemQuantity = useDeskStore((s) => s.setItemQuantity);
  const setMountTarget = useDeskStore((s) => s.setMountTarget);
  const setSelectedSkuId = useDeskStore((s) => s.setSelectedSkuId);
  const clearGuardrailNotice = useDeskStore((s) => s.clearGuardrailNotice);

  const summary = computeDeskSummary(modules, deskLength);
  const activeDeskTopSku = deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";

  const overheadRatio = Math.min(
    100,
    Math.round((summary.overheadWidthCm / deskLength) * 100)
  );
  const surfaceRatio = Math.min(
    100,
    Math.round((summary.surfaceWidthCm / deskLength) * 100)
  );

  return (
    <aside
      aria-label="桌面模块配置栏"
      className="w-full lg:w-[308px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E2DACB] bg-[#FBF8F2] flex flex-col lg:h-full overflow-hidden"
    >
      {/* 品牌抬头 */}
      <div className="px-5 pt-5 pb-4 border-b border-[#E2DACB]">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-editorial text-[26px] leading-none tracking-[-0.02em] text-[#24211E]">
            Rendly
          </h1>
          <span className="text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
            Design → Build → Live
          </span>
        </div>
        <p className="mt-2 text-[12px] text-[#7A746C] leading-relaxed">
          样板空间：{catalogData.roomSpec.name}
        </p>
      </div>

      {/* 可滚动配置内容 */}
      <div className="flex-1 overflow-y-auto editorial-scroll px-5 py-4 space-y-5">
        {/* 1. 桌板长度切换 */}
        <section aria-labelledby="section-desk-length">
          <div className="flex items-center justify-between mb-2">
            <h2
              id="section-desk-length"
              className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#7A746C]"
            >
              桌板尺度 · Desk Span
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#7A746C]">
              <Ruler className="w-3 h-3" aria-hidden="true" />
              房间宽 {summary.roomWidthCm}cm
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([210, 220] as const).map((len) => {
              const active = deskLength === len;
              const remaining = summary.roomWidthCm - len;
              return (
                <button
                  key={len}
                  type="button"
                  onClick={() => setDeskLength(len)}
                  className={`cursor-pointer text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E]"
                      : "bg-[#F6F1E7] text-[#24211E] border-[#E2DACB] hover:border-[#C7A47C]"
                  }`}
                >
                  <div className="text-[13px] font-medium tabular-nums">
                    {len} cm
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 tabular-nums ${
                      active ? "text-[#D9D0C3]" : "text-[#7A746C]"
                    }`}
                  >
                    通道余量 {remaining}cm
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. 全局木色 & 金属色一键切换 */}
        <section
          aria-labelledby="section-global-materials"
          className="pt-4 border-t border-[#E2DACB] space-y-3"
        >
          <h2
            id="section-global-materials"
            className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#7A746C]"
          >
            全局材质基调 · Warm Industrial
          </h2>

          {/* 木色 */}
          <div>
            <div className="text-[11px] text-[#7A746C] mb-1.5">木质表面</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "walnut" as const, label: "胡桃木", hex: "#6E4B35" },
                { id: "oak" as const, label: "浅橡木", hex: "#C7A47C" },
              ].map((wood) => {
                const active = globalWood === wood.id;
                return (
                  <button
                    key={wood.id}
                    type="button"
                    onClick={() => setGlobalWood(wood.id)}
                    className={`cursor-pointer flex items-center gap-2 px-2.5 py-2 rounded-lg border text-[12px] transition-all ${
                      active
                        ? "border-[#24211E] bg-[#F6F1E7] text-[#24211E] font-medium shadow-[0_1px_0_rgba(36,33,30,0.06)]"
                        : "border-[#E2DACB] bg-transparent text-[#7A746C] hover:border-[#C7A47C] hover:text-[#24211E]"
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: wood.hex }}
                      aria-hidden="true"
                    />
                    <span>{wood.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 金属色 */}
          <div>
            <div className="text-[11px] text-[#7A746C] mb-1.5">金属构件</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  id: "matte_black" as const,
                  label: "哑光黑",
                  hex: "#1F1F1F",
                },
                {
                  id: "brushed_silver" as const,
                  label: "拉丝银",
                  hex: "#C9CDD1",
                },
              ].map((metal) => {
                const active = globalMetal === metal.id;
                return (
                  <button
                    key={metal.id}
                    type="button"
                    onClick={() => setGlobalMetal(metal.id)}
                    className={`cursor-pointer flex items-center gap-2 px-2.5 py-2 rounded-lg border text-[12px] transition-all ${
                      active
                        ? "border-[#24211E] bg-[#F6F1E7] text-[#24211E] font-medium shadow-[0_1px_0_rgba(36,33,30,0.06)]"
                        : "border-[#E2DACB] bg-transparent text-[#7A746C] hover:border-[#C7A47C] hover:text-[#24211E]"
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: metal.hex }}
                      aria-hidden="true"
                    />
                    <span>{metal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. 空间宽度预算 & 防呆校验 */}
        <section
          aria-labelledby="section-guardrails"
          className="pt-4 border-t border-[#E2DACB] space-y-2.5"
        >
          <h2
            id="section-guardrails"
            className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#7A746C]"
          >
            尺寸预算与防呆校验
          </h2>

          <div className="p-3 rounded-lg bg-[#F6F1E7] border border-[#E2DACB] space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[#7A746C]">上方组件总宽（洞洞板/层板）</span>
                <span
                  className={`tabular-nums font-medium ${
                    summary.overheadWidthCm > deskLength
                      ? "text-[#9A5B25]"
                      : "text-[#24211E]"
                  }`}
                >
                  {summary.overheadWidthCm} / {deskLength} cm
                </span>
              </div>
              <div className="h-1 bg-[#E2DACB] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    summary.overheadWidthCm > deskLength
                      ? "bg-[#B86F2D]"
                      : "bg-[#6E4B35]"
                  }`}
                  style={{ width: `${overheadRatio}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[#7A746C]">桌面层占用总宽</span>
                <span
                  className={`tabular-nums font-medium ${
                    summary.surfaceWidthCm > deskLength
                      ? "text-[#9A5B25]"
                      : "text-[#24211E]"
                  }`}
                >
                  {summary.surfaceWidthCm} / {deskLength} cm
                </span>
              </div>
              <div className="h-1 bg-[#E2DACB] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    summary.surfaceWidthCm > deskLength
                      ? "bg-[#B86F2D]"
                      : "bg-[#C7A47C]"
                  }`}
                  style={{ width: `${surfaceRatio}%` }}
                />
              </div>
            </div>
          </div>

          {guardrailNotice && (
            <div
              role="status"
              className="p-2.5 rounded-lg bg-[#F3E8D6] border border-[#DFC7A3] text-[11.5px] leading-relaxed text-[#5E4124] flex items-start gap-2"
            >
              <AlertCircle
                className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9A5B25]"
                aria-hidden="true"
              />
              <span className="flex-1">{guardrailNotice}</span>
              <button
                type="button"
                onClick={clearGuardrailNotice}
                aria-label="关闭提示"
                className="cursor-pointer text-[#7A746C] hover:text-[#24211E]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {summary.warnings.map((warn) => (
            <div
              key={warn.id}
              className={`p-2.5 rounded-lg border text-[11.5px] leading-relaxed flex items-start gap-2 ${
                warn.level === "gentle"
                  ? "bg-[#F5EBDC] border-[#DFC8A6] text-[#5C4124]"
                  : "bg-[#F6F1E7] border-[#E2DACB] text-[#5A544C]"
              }`}
            >
              <Info
                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                  warn.level === "gentle" ? "text-[#A06229]" : "text-[#7A746C]"
                }`}
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-[#24211E]">{warn.title}</div>
                <div className="mt-0.5">{warn.detail}</div>
              </div>
            </div>
          ))}
        </section>

        {/* 4. 分类模块开关与单品材质微调 */}
        <section
          aria-labelledby="section-modules"
          className="pt-4 border-t border-[#E2DACB] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2
              id="section-modules"
              className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#7A746C]"
            >
              模块组件库 · Modules
            </h2>
            <span className="text-[11px] text-[#7A746C]">8 类核心 SKU</span>
          </div>

          <div className="space-y-3">
            {CATEGORY_ORDER.map((category) => {
              const items = catalogData.items.filter((item) => {
                if (item.category !== category) return false;
                if (category === "desk_top") {
                  return item.sku_id === activeDeskTopSku;
                }
                return true;
              });

              return (
                <div key={category} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#7A746C] tracking-wide">
                    {CATEGORY_LABELS[category]}
                  </div>

                  {items.map((item) => {
                    const mod = modules[item.sku_id];
                    if (!mod) return null;
                    const activeVariant = getVariant(item, mod.variantId);
                    const isSelected = selectedSkuId === item.sku_id;

                    return (
                      <div
                        key={item.sku_id}
                        onClick={() => setSelectedSkuId(item.sku_id)}
                        className={`rounded-lg border p-2.5 transition-colors cursor-pointer ${
                          mod.enabled
                            ? isSelected
                              ? "bg-[#F6F1E7] border-[#6E4B35]"
                              : "bg-[#F6F1E7]/70 border-[#E2DACB] hover:border-[#C7A47C]"
                            : "bg-transparent border-[#E2DACB]/70 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12.5px] font-medium text-[#24211E] truncate">
                                {item.name}
                              </span>
                              {item.isOwnedPlaceholder && (
                                <span className="shrink-0 px-1.5 py-0.5 text-[10px] rounded bg-[#EBE3D5] text-[#6E4B35]">
                                  已有设备
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-[#7A746C] mt-0.5 tabular-nums">
                              {item.sku_id} · {item.dimensionsCm.w}×
                              {item.dimensionsCm.d}×{item.dimensionsCm.h}cm
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleItem(item.sku_id);
                            }}
                            aria-pressed={mod.enabled}
                            aria-label={`${mod.enabled ? "移除" : "添加"}${item.name}`}
                            className={`cursor-pointer w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              mod.enabled
                                ? "bg-[#24211E] border-[#24211E] text-[#FBF8F2]"
                                : "bg-[#FBF8F2] border-[#D3C9B8] text-transparent hover:border-[#6E4B35]"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                          </button>
                        </div>

                        {/* 已启用时显示材质点选 / 数量 / 挂载方式 */}
                        {mod.enabled && (
                          <div
                            className="mt-2 pt-2 border-t border-[#E2DACB]/80 flex items-center justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-1.5">
                              {item.variants.map((v) => {
                                const isVarActive = activeVariant.id === v.id;
                                return (
                                  <button
                                    key={v.id}
                                    type="button"
                                    title={v.label}
                                    aria-label={`${item.name} 切换材质为 ${v.label}`}
                                    onClick={() =>
                                      setItemVariant(item.sku_id, v.id)
                                    }
                                    className={`cursor-pointer w-4 h-4 rounded-full border transition-transform ${
                                      isVarActive
                                        ? "border-[#24211E] scale-110 ring-1 ring-[#24211E]/30 ring-offset-1 ring-offset-[#F6F1E7]"
                                        : "border-black/20 opacity-75 hover:opacity-100"
                                    }`}
                                    style={{ backgroundColor: v.colorHex }}
                                  />
                                );
                              })}
                              <span className="text-[10.5px] text-[#7A746C] ml-1 truncate max-w-[82px]">
                                {activeVariant.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {item.category === "headphone_hook" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMountTarget(
                                      item.sku_id,
                                      mod.mountTarget === "pegboard"
                                        ? "desk_top"
                                        : "pegboard"
                                    )
                                  }
                                  className="cursor-pointer px-1.5 py-0.5 text-[10px] rounded border border-[#D8CEBE] bg-[#FBF8F2] text-[#5E574F] hover:border-[#6E4B35]"
                                  title="切换挂架挂载位置"
                                >
                                  {mod.mountTarget === "pegboard"
                                    ? "挂洞洞板"
                                    : "夹桌边"}
                                </button>
                              )}

                              {item.allowMultiple && (
                                <div className="inline-flex items-center border border-[#D8CEBE] rounded bg-[#FBF8F2]">
                                  <button
                                    type="button"
                                    aria-label={`减少${item.name}数量`}
                                    onClick={() =>
                                      setItemQuantity(item.sku_id, -1)
                                    }
                                    className="cursor-pointer px-1.5 py-0.5 text-[#7A746C] hover:text-[#24211E]"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-1.5 text-[11px] tabular-nums text-[#24211E]">
                                    {mod.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`增加${item.name}数量`}
                                    onClick={() =>
                                      setItemQuantity(item.sku_id, 1)
                                    }
                                    className="cursor-pointer px-1.5 py-0.5 text-[#7A746C] hover:text-[#24211E]"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}
