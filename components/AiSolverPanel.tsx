"use client";

import React, { useMemo, useState } from "react";
import { Check, ImagePlus, Sparkles } from "lucide-react";
import { processRoomPhoto } from "@/lib/catalog";
import { solveAiRoomRecommendations } from "@/lib/supply-chain";
import { useDeskStore } from "@/store/useDeskStore";

export function AiSolverPanel() {
  const [wallWidthCm, setWallWidthCm] = useState(210);
  const [scenario, setScenario] = useState<
    "minimal_study" | "dual_creator" | "rental_no_drill"
  >("minimal_study");
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const applyAiRecommendation = useDeskStore((s) => s.applyAiRecommendation);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);
  const clearCustomRoomPhoto = useDeskStore((s) => s.clearCustomRoomPhoto);

  const recommendations = useMemo(
    () => solveAiRoomRecommendations(wallWidthCm, scenario),
    [wallWidthCm, scenario]
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const processed = await processRoomPhoto(file);
    setCustomRoomPhoto(processed.dataUrl, processed.sampledHex, processed.isDark);
    e.target.value = "";
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E2DACB] bg-[#F6F1E7]/75 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#24211E]">
            <Sparkles className="w-3.5 h-3.5 text-[#6E4B35]" />
            AI 物理尺寸求解器
          </div>
          <span className="font-mono text-[10px] text-[#7A746C]">
            仅调用真实 1688 模组
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] mb-1.5">
            <span className="text-[#5B544C]">可用墙面 / 桌搭净宽</span>
            <span className="font-mono font-medium text-[#24211E] tabular-nums">
              {wallWidthCm} cm
            </span>
          </div>
          <input
            type="range"
            min={120}
            max={260}
            step={10}
            value={wallWidthCm}
            onChange={(e) => setWallWidthCm(Number(e.target.value))}
            className="w-full accent-[#6E4B35] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[#7A746C] font-mono">
            <span>120cm 小户型</span>
            <span>190cm</span>
            <span>260cm 双人墙</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-[#7A746C]">使用场景偏好</div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "minimal_study" as const, label: "极简书房" },
              { id: "dual_creator" as const, label: "双屏创作" },
              { id: "rental_no_drill" as const, label: "租房免打孔" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenario(item.id)}
                className={`cursor-pointer py-1.5 px-2 rounded-lg text-[11px] border transition-colors ${
                  scenario === item.id
                    ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E] font-medium"
                    : "bg-[#FBF8F2] text-[#5B544C] border-[#DFD7C8] hover:border-[#C7A47C]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D8CEBE] bg-[#FBF8F2] text-[11px] text-[#24211E] hover:border-[#6E4B35]">
            <ImagePlus className="w-3.5 h-3.5 text-[#6E4B35]" />
            {customRoomImageUrl ? "更换房间实景照" : "上传房间照片融合背景"}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
          {customRoomImageUrl && (
            <button
              type="button"
              onClick={clearCustomRoomPhoto}
              className="cursor-pointer text-[10.5px] text-[#7A746C] underline hover:text-[#24211E]"
            >
              恢复棚拍墙
            </button>
          )}
        </div>
      </div>

      {/* 3套求解出的真实SKU组合方案 */}
      <div className="space-y-2.5">
        {recommendations.map((opt) => (
          <div
            key={opt.id}
            className="rounded-xl border border-[#DFD7C8] bg-[#FBF8F2] p-3.5 space-y-2.5 hover:border-[#C7A47C] transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block text-[9.5px] px-2 py-0.5 rounded-full bg-[#EFE7D8] text-[#6E4B35] font-medium">
                  {opt.badge}
                </span>
                <h4 className="text-[13px] font-medium text-[#24211E] mt-1">
                  {opt.title}
                </h4>
                <p className="text-[11px] text-[#7A746C] mt-0.5">
                  {opt.subtitle}
                </p>
              </div>
            </div>

            <ul className="space-y-1 text-[10.5px] text-[#5B544C] leading-relaxed bg-[#F6F1E7]/70 rounded-lg p-2.5">
              {opt.reasoningSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-[#6E4B35] shrink-0 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => applyAiRecommendation(opt)}
              className="cursor-pointer w-full py-2 rounded-full bg-[#24211E] text-[#FBF8F2] text-[11.5px] font-medium hover:bg-[#3A342F] transition-colors"
            >
              一键生成此 3D 方案并校核 BOM
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
