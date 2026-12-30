"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Factory, RotateCcw, Upload } from "lucide-react";
import { SupplyTracePanel } from "@/components/SupplyTracePanel";
import { computeBomSummary, useDeskStore } from "@/store/useDeskStore";

export default function AdminSupplyPage() {
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);

  const exportConfigJson = useDeskStore((s) => s.exportConfigJson);
  const importConfigJson = useDeskStore((s) => s.importConfigJson);
  const loadDemoPreset = useDeskStore((s) => s.loadDemoPreset);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [pasteJson, setPasteJson] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const bom = useMemo(
    () =>
      computeBomSummary({
        hasDesk,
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
      deskLength,
      deskDepthCm,
      deskTopVariantId,
      deskFrameVariantId,
      wallBays,
      wallModules,
      placedItems,
    ]
  );

  const handleExportJson = () => {
    const raw = exportConfigJson();
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rendly-supply-config-${deskLength}x${deskDepthCm}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("已导出当前配置 JSON 文件");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importConfigJson(text);
    setNotice(ok ? "已导入 JSON 配置并刷新拆单结果" : "JSON 配置格式无效，请检查字段");
    e.target.value = "";
  };

  const handleImportPaste = () => {
    if (!pasteJson.trim()) return;
    const ok = importConfigJson(pasteJson);
    setNotice(ok ? "已解析粘贴的 JSON 并刷新拆单结果" : "JSON 解析失败，请检查格式");
    if (ok) setPasteJson("");
  };

  return (
    <div
      className="min-h-screen bg-[#F5F2EB] text-[#282A27]"
      style={{
        fontFamily:
          'var(--font-poppins), "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      }}
    >
      <header className="border-b border-[#D8D2C7] bg-[#FAF8F4] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D8D2C7] bg-[#F5F2EB]/70 text-[12px] font-medium text-[#282A27] hover:border-[#2F3E30] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回前台 Studio
          </Link>
          <div>
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#77766F] flex items-center gap-1.5">
              <Factory className="w-3 h-3 text-[#2F3E30]" />
              Internal Supply Admin · 仅内部采购与供应链使用
            </div>
            <h1 className="text-[18px] font-semibold text-[#282A27]">
              Rendly 供应链拆单与 1688 采购核价工作台
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12px] tabular-nums">
          <span className="px-2.5 py-1 rounded-[7px] border border-[#D8D2C7] bg-[#F5F2EB]/70 text-[#282A27]">
            {hasDesk ? `${deskLength}×${deskDepthCm}cm` : "无桌墙面"} · {wallBays.map((b) => b.widthCm).join("+") || "0"}cm 轨道
          </span>
          <span className="px-2.5 py-1 rounded-[7px] bg-[#2F3E30] text-[#FAF8F4] font-medium">
            {bom.totalPieces} 件 · 前台参考价 ${bom.totalPriceUsd.toLocaleString()}
          </span>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 左侧：配置 JSON 导入导出与核价摘要 */}
        <section className="lg:col-span-4 space-y-4">
          <div className="rounded-[12px] border border-[#D8D2C7] bg-[#FAF8F4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#282A27]">
                配置方案 JSON 导入 / 导出
              </h2>
              <button
                type="button"
                onClick={() => {
                  loadDemoPreset();
                  setNotice("已恢复默认旗舰方案");
                }}
                className="cursor-pointer inline-flex items-center gap-1 text-[11px] text-[#77766F] hover:text-[#282A27]"
              >
                <RotateCcw className="w-3 h-3" />
                恢复默认方案
              </button>
            </div>

            <p className="text-[11.5px] text-[#77766F] leading-relaxed">
              用于内部采购与工程核价：支持导出当前配置 JSON 存档，或导入买家配置 JSON 以实时生成双厂拆单采购表。
            </p>

            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="cursor-pointer py-2 px-3 rounded-[8px] bg-[#2F3E30] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#233024] inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                导出配置 JSON
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="cursor-pointer py-2 px-3 rounded-[8px] border border-[#D8D2C7] bg-[#F5F2EB]/60 text-[#282A27] text-[12px] font-medium hover:border-[#2F3E30] inline-flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                导入配置 JSON
              </button>
            </div>

            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="supply-json-paste"
                className="block text-[11px] text-[#77766F]"
              >
                或粘贴配置 JSON 文本：
              </label>
              <textarea
                id="supply-json-paste"
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                rows={4}
                placeholder='{"version": 1, "deskLength": 210, ...}'
                className="w-full rounded-[8px] border border-[#D8D2C7] bg-[#F5F2EB]/40 p-2.5 text-[11px] font-mono text-[#282A27] placeholder:text-[#77766F]/70 focus:outline-none focus:border-[#2F3E30]"
              />
              <button
                type="button"
                onClick={handleImportPaste}
                className="cursor-pointer w-full py-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#FAF8F4] text-[11.5px] font-medium text-[#282A27] hover:border-[#2F3E30]"
              >
                解析并加载粘贴的 JSON
              </button>
            </div>

            {notice && (
              <div className="rounded-[7px] bg-[#2F3E30]/10 border border-[#2F3E30]/25 px-3 py-1.5 text-[11.5px] text-[#2F3E30] font-medium">
                {notice}
              </div>
            )}
          </div>

          <div className="rounded-[12px] border border-[#D8D2C7] bg-[#FAF8F4] p-4 space-y-2">
            <h3 className="text-[13px] font-semibold text-[#282A27]">
              当前 BOM 1688 核价明细（内部视图）
            </h3>
            <div className="divide-y divide-[#181A18]/8 text-[11px]">
              {bom.lines.map((line) => (
                <div key={line.key} className="py-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-[#181A18] truncate">
                      {line.name}
                    </div>
                    <div className="text-[10px] text-[#6E6A63] font-mono">
                      {line.isOwnedPlaceholder
                        ? "买家自有设备（不采购）"
                        : line.offerId && line.supplierSkuCode
                          ? `商品ID ${line.offerId} · SKU ${line.supplierSkuCode} · 拿货 ¥${line.unitCostCny ?? "—"}`
                          : line.observedPriceCny
                            ? `${line.skuId} · 参考：${line.observedPriceCny}`
                            : `${line.skuId} · 待核价`}
                    </div>
                  </div>
                  <span className="font-mono text-[#181A18] shrink-0 tabular-nums">
                    ×{line.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 右侧：双厂拆单与安装步骤 */}
        <section className="lg:col-span-8 rounded-[12px] border border-[#D8D2C7] bg-[#FAF8F4] p-4">
          <SupplyTracePanel />
        </section>
      </main>
    </div>
  );
}
