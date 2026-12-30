"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpenCheck,
  ExternalLink,
  Factory,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { computeSupplyChainTrace } from "@/lib/supply-chain";
import { useDeskStore } from "@/store/useDeskStore";

export function SupplyTracePanel() {
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);

  const [fxRate, setFxRate] = useState(7.2);

  const trace = useMemo(
    () =>
      computeSupplyChainTrace({
        deskLength,
        hasDesk,
        woodFinish: deskTopVariantId,
        metalFinish: deskFrameVariantId,
        mountMode,
        pillarHeightCm,
        wallBays,
        wallModules,
        placedDesktopCount: placedItems.length,
        hasRiser: placedItems.some((p) => p.skuId === "RND-RSR-120"),
        hasLamp: placedItems.some((p) => p.skuId === "RND-LMP-WARM"),
      }),
    [
      hasDesk,
      deskLength,
      deskTopVariantId,
      deskFrameVariantId,
      mountMode,
      pillarHeightCm,
      wallBays,
      wallModules,
      placedItems,
    ]
  );

  // Foreground retail total (modules + rail bundle fee $48/upright if rails exist)
  const railBundleRetailUsd =
    wallBays.length > 0 && wallModules.length > 0
      ? (wallBays.length + 1) * 48
      : 0;
  const moduleRetailUsd = trace.purchaseLines.reduce(
    (sum, l) => sum + l.lineRetailUsd,
    0
  );
  const totalRetailUsd = moduleRetailUsd + railBundleRetailUsd;
  const totalCostUsd = fxRate > 0 ? trace.totalCostCny / fxRate : 0;
  const grossProfitUsd = totalRetailUsd - totalCostUsd;
  const grossMarginPct =
    totalRetailUsd > 0 ? (grossProfitUsd / totalRetailUsd) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* 1. 毛利与汇率测算总览 */}
      <div className="rounded-xl border border-[#181A18]/10 bg-[#FAF8F4] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6E6A63] flex items-center gap-1.5">
              <Factory className="w-3.5 h-3.5 text-[#2F3E30]" />
              商品ID 1068369123719 · 采购单与毛利测算
            </div>
            <p className="text-[11.5px] text-[#6E6A63] mt-0.5">
              按真实 SKU 拿货价与前台 USD 零售价实时核算（不含头程国际运费）
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#181A18] tabular-nums bg-[#F5F2EB] px-2.5 py-1 rounded-full border border-[#181A18]/10">
            <span className="text-[#6E6A63]">汇率 CNY/USD</span>
            <input
              type="number"
              min={5}
              max={10}
              step={0.05}
              value={fxRate}
              onChange={(e) => setFxRate(Math.max(5, Number(e.target.value) || 7.2))}
              className="w-14 bg-transparent font-mono font-semibold text-right focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
          <div className="rounded-lg bg-[#F5F2EB] border border-[#181A18]/8 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#6E6A63]">
              采购总成本 (CNY)
            </div>
            <div className="mt-1 text-[17px] font-semibold text-[#181A18]">
              ¥{trace.totalCostCny.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#6E6A63]">
              ≈ ${totalCostUsd.toFixed(1)} USD
            </div>
          </div>

          <div className="rounded-lg bg-[#F5F2EB] border border-[#181A18]/8 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#6E6A63]">
              墙面套装零售 (USD)
            </div>
            <div className="mt-1 text-[17px] font-semibold text-[#181A18]">
              ${totalRetailUsd.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#6E6A63]">
              模块 ${moduleRetailUsd} + 立柱包 ${railBundleRetailUsd}
            </div>
          </div>

          <div className="rounded-lg bg-[#EBF0EA] border border-[#2F3E30]/15 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#2F3E30]">
              产品毛利 (USD)
            </div>
            <div className="mt-1 text-[17px] font-semibold text-[#2F3E30]">
              ${grossProfitUsd.toFixed(1)}
            </div>
            <div className="text-[10px] text-[#4A5D4B]">
              扣除拿货价后余额
            </div>
          </div>

          <div className="rounded-lg bg-[#2F3E30] p-2.5 text-[#FAF8F4]">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#FAF8F4]/70">
              综合产品毛利率
            </div>
            <div className="mt-1 text-[17px] font-semibold">
              {grossMarginPct.toFixed(1)}%
            </div>
            <div className="text-[10px] text-[#FAF8F4]/75">
              未含 FedEx 头程
            </div>
          </div>
        </div>
      </div>

      {/* 2. FedEx 48" 超长规避 · 自动短梯柱拆分 */}
      <div className="rounded-xl border border-[#2F3E30]/18 bg-[#EBF0EA]/65 p-3 flex items-start gap-2.5">
        <PackageCheck className="w-4 h-4 text-[#2F3E30] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="text-[11.5px] font-semibold text-[#2F3E30]">
            后台自动配齐短梯柱（避开 FedEx 48&quot; 超长附加费）
          </div>
          <p className="text-[11px] text-[#4A5D4B] leading-relaxed">
            {trace.railSplitPlan}。前台隐藏立柱与 SKU 编码，仅计入采购单与前台“已含全部立柱”承诺。
          </p>
        </div>
      </div>

      {/* 3. 核心锁死 SKU 采购明细表 (商品ID 1068369123719 + SKU编码) */}
      <div className="rounded-xl border border-[#181A18]/10 bg-[#FAF8F4] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#181A18]/8 flex items-center justify-between gap-2">
          <div className="text-[12px] font-semibold text-[#181A18]">
            锁死采购清单（按 商品ID 1068369123719 + SKU编码）
          </div>
          <a
            href="https://detail.1688.com/offer/1068369123719.html"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-[#2F3E30] font-medium inline-flex items-center gap-1 hover:underline"
          >
            打开 1688 链接 <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] tabular-nums">
            <thead>
              <tr className="bg-[#F5F2EB] text-[#6E6A63] border-b border-[#181A18]/8">
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">商品ID</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">SKU编码</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">模块名称 / 规格</th>
                <th className="py-2.5 px-2.5 font-medium text-right whitespace-nowrap">数量</th>
                <th className="py-2.5 px-2.5 font-medium text-right whitespace-nowrap">拿货(¥)</th>
                <th className="py-2.5 px-2.5 font-medium text-right whitespace-nowrap">小计(¥)</th>
                <th className="py-2.5 px-2.5 font-medium text-right whitespace-nowrap">零售($)</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">单片毛利</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#181A18]/6">
              {trace.purchaseLines.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-[#6E6A63]">
                    当前画布暂无 1068369123719 墙面模块
                  </td>
                </tr>
              ) : (
                trace.purchaseLines.map((line) => {
                  const unitCostUsd = fxRate > 0 ? line.unitCostCny / fxRate : 0;
                  const unitMarginPct =
                    line.unitRetailUsd > 0
                      ? ((line.unitRetailUsd - unitCostUsd) / line.unitRetailUsd) * 100
                      : null;
                  return (
                    <tr key={`${line.supplierSkuCode}-${line.specLabel}`} className="hover:bg-[#F5F2EB]/60">
                      <td className="py-2.5 px-3 font-mono text-[#6E6A63] whitespace-nowrap">
                        {line.offerId}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#181A18] whitespace-nowrap">
                        {line.supplierSkuCode}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[#181A18]">
                          {line.moduleName}
                          {line.isAutoRail && (
                            <span className="ml-1.5 text-[9.5px] px-1.5 py-0.5 rounded-full bg-[#EBF0EA] text-[#2F3E30] font-medium">
                              自动配齐
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#6E6A63]">{line.specLabel}</div>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold whitespace-nowrap">
                        ×{line.quantity}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">¥{line.unitCostCny}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold whitespace-nowrap">
                        ¥{line.lineCostCny}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">
                        {line.unitRetailUsd > 0 ? `$${line.unitRetailUsd}` : "含立柱包"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#2F3E30]">
                        {unitMarginPct !== null ? `${unitMarginPct.toFixed(1)}%` : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. 异常提醒与安装指引 */}
      {trace.anomalyWarnings.length > 0 && (
        <div className="rounded-xl border border-[#C77D5B]/45 bg-[#FBF4F0] p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9A4E2C]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            件重尺巡检提醒
          </div>
          <ul className="space-y-1 text-[10.5px] text-[#6E4431] leading-relaxed">
            {trace.anomalyWarnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border border-[#181A18]/10 bg-[#FAF8F4] p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#181A18]">
            <BookOpenCheck className="w-3.5 h-3.5 text-[#2F3E30]" />
            本单专属双语装机步骤
          </span>
          <ShieldCheck className="w-3.5 h-3.5 text-[#6E6A63]" />
        </div>
        <div className="space-y-2">
          {trace.installSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-lg bg-[#F5F2EB] p-2.5 border border-[#181A18]/8"
            >
              <div className="text-[10.5px] font-semibold text-[#181A18]">
                0{s.step}. {s.title}
              </div>
              <p className="text-[10.5px] text-[#6E6A63] mt-0.5 leading-relaxed">
                {s.detail}
              </p>
              <div className="text-[9.5px] font-mono text-[#2F3E30] mt-1">
                {s.hardwareNote}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
