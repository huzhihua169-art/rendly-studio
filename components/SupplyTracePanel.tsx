"use client";

import React, { useMemo } from "react";
import { AlertTriangle, BookOpenCheck, ExternalLink, Factory, ShieldCheck } from "lucide-react";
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

  return (
    <div className="space-y-3.5">
      {/* 顶部提效综述卡片 */}
      <div className="rounded-[10px] border border-[#D8D2C7] bg-[#EAE6DD]/70 p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#282A27] flex items-center gap-1.5">
            <Factory className="w-3.5 h-3.5 text-[#34483A]" />
            1688 双厂拆单路由
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-[5px] bg-[#34483A] text-[#F6F3EC] font-mono">
            规则补齐 +{trace.autoAccessoriesCount} 辅料
          </span>
        </div>
        <p className="text-[10.5px] text-[#77766F] leading-relaxed">
          当前配置已拆解为两家 1688 源头厂采购单，程序推算的托片/螺丝数量与跨店接口尚需向供应商复核。
        </p>
      </div>

      {/* 1. 铝创家居（福建泉州）采购单 */}
      <div className="rounded-xl border border-[#E2DACB] bg-[#FBF8F2] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11.5px] font-medium text-[#24211E]">
              铝创家居(泉州)有限公司
            </div>
            <div className="text-[10px] text-[#7A746C]">
              福建泉州 · 负责梯柱 / 桦木海洋板层板 / 托片 / 柜体
            </div>
          </div>
          <a
            href="https://shop01i188810v095.1688.com/"
            target="_blank"
            rel="noreferrer"
            className="text-[10px] text-[#6E4B35] inline-flex items-center gap-0.5 hover:underline"
          >
            店铺 <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>

        <div className="divide-y divide-[#EAE2D3]">
          {trace.luchuangLines.map((line, i) => (
            <div key={i} className="py-2 first:pt-1 last:pb-0 space-y-0.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-medium text-[#24211E]">
                  {line.skuName}
                  {line.isAutoAccessory && (
                    <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-[#EFE7D8] text-[#6E4B35]">
                      自动防呆补齐
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#24211E] shrink-0">
                  ×{line.quantity}
                  {line.unitNote}
                </span>
              </div>
              <div className="text-[10px] text-[#7A746C]">{line.factoryRef}</div>
              <div className="text-[10px] text-[#5B544C]">{line.priceDisplay}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. 极简汇家居（广东佛山）采购单 */}
      {trace.jijianhuiLines.length > 0 && (
        <div className="rounded-xl border border-[#E2DACB] bg-[#FBF8F2] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11.5px] font-medium text-[#24211E]">
                极简汇家居(佛山)有限公司
              </div>
              <div className="text-[10px] text-[#7A746C]">
                广东佛山 · 负责可磁吸拉丝洞洞板 / 管钩 / 专用螺丝
              </div>
            </div>
            <a
              href="https://jijianhui.1688.com/"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-[#6E4B35] inline-flex items-center gap-0.5 hover:underline"
            >
              店铺 <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>

          <div className="divide-y divide-[#EAE2D3]">
            {trace.jijianhuiLines.map((line, i) => (
              <div key={i} className="py-2 first:pt-1 last:pb-0 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[11px] font-medium text-[#24211E]">
                    {line.skuName}
                    {line.isAutoAccessory && (
                      <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-[#EFE7D8] text-[#6E4B35]">
                        自动防呆补齐
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#24211E] shrink-0">
                    ×{line.quantity}
                    {line.unitNote}
                  </span>
                </div>
                <div className="text-[10px] text-[#7A746C]">{line.factoryRef}</div>
                <div className="text-[10px] text-[#5B544C]">{line.priceDisplay}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Rendly 桌面主体/外采 */}
      <div className="rounded-xl border border-[#E2DACB] bg-[#FBF8F2] p-3 space-y-1.5">
        <div className="text-[11px] font-medium text-[#24211E]">
          桌面主机与照明配套（定制/外采）
        </div>
        <div className="divide-y divide-[#EAE2D3]">
          {trace.customLines.map((line, i) => (
            <div key={i} className="py-1.5 first:pt-0.5 last:pb-0">
              <div className="flex justify-between text-[11px] text-[#24211E]">
                <span>{line.skuName}</span>
                <span className="font-mono">
                  ×{line.quantity}
                  {line.unitNote}
                </span>
              </div>
              <div className="text-[10px] text-[#7A746C]">{line.priceDisplay}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. 1688 异常件重尺巡检警告 */}
      {trace.anomalyWarnings.length > 0 && (
        <div className="rounded-xl border border-[#D8B88A] bg-[#F7EFE1] p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E4B35]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            1688 工厂脏数据 AI 自动纠偏拦截
          </div>
          <ul className="space-y-1 text-[10.5px] text-[#5C4630] leading-relaxed">
            {trace.anomalyWarnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 5. 千单千面双语安装指南 */}
      <div className="rounded-xl border border-[#E2DACB] bg-[#FBF8F2] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#24211E]">
            <BookOpenCheck className="w-3.5 h-3.5 text-[#6E4B35]" />
            千单千面 · 本单专属双语装机步骤
          </span>
          <ShieldCheck className="w-3.5 h-3.5 text-[#7A746C]" />
        </div>
        <div className="space-y-2">
          {trace.installSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-lg bg-[#F6F1E7]/75 p-2.5 border border-[#EAE2D3]"
            >
              <div className="text-[10.5px] font-semibold text-[#24211E]">
                0{s.step}. {s.title}
              </div>
              <p className="text-[10.5px] text-[#5B544C] mt-0.5 leading-relaxed">
                {s.detail}
              </p>
              <div className="text-[9.5px] font-mono text-[#6E4B35] mt-1">
                {s.hardwareNote}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
