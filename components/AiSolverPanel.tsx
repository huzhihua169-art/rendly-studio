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
      <div className="rounded-[10px] border border-[#D8D2C7] bg-[#EAE6DD]/65 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#282A27]">
            <Sparkles className="w-3.5 h-3.5 text-[#34483A]" />
            Space Layout Solver
          </div>
          <span className="font-mono text-[10px] text-[#77766F]">
            Modular Presets
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] mb-1.5">
            <span className="text-[#77766F]">Available Wall Width</span>
            <span className="font-mono font-medium text-[#282A27] tabular-nums">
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
            className="w-full accent-[#34483A] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-[#77766F] font-mono">
            <span>120cm Compact</span>
            <span>190cm</span>
            <span>260cm Dual Wall</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-[#77766F]">Setup Focus</div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "minimal_study" as const, label: "Minimal Study" },
              { id: "dual_creator" as const, label: "Dual Creator" },
              { id: "rental_no_drill" as const, label: "No-Drill Rental" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenario(item.id)}
                className={`cursor-pointer py-1.5 px-2 rounded-[7px] text-[11px] border transition-colors ${
                  scenario === item.id
                    ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A] font-medium"
                    : "bg-[#F6F3EC] text-[#77766F] border-[#D8D2C7] hover:border-[#71816E]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#F6F3EC] text-[11px] text-[#282A27] hover:border-[#34483A]">
            <ImagePlus className="w-3.5 h-3.5 text-[#34483A]" />
            {customRoomImageUrl ? "Replace Room Photo" : "Sample Room Photo"}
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
              className="cursor-pointer text-[10.5px] text-[#77766F] underline hover:text-[#282A27]"
            >
              Reset Studio Wall
            </button>
          )}
        </div>
      </div>

      {/* Parametric Setup Recommendations */}
      <div className="space-y-2.5">
        {recommendations.map((opt) => (
          <div
            key={opt.id}
            className="rounded-[10px] border border-[#D8D2C7] bg-[#F6F3EC] p-3.5 space-y-2.5 hover:border-[#71816E] transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block text-[9.5px] px-2 py-0.5 rounded-[5px] bg-[#E4DED2] text-[#34483A] font-medium">
                  {opt.badge}
                </span>
                <h4 className="text-[12.5px] font-semibold text-[#282A27] mt-1">
                  {opt.title}
                </h4>
                <p className="text-[11px] text-[#77766F] mt-0.5">
                  {opt.subtitle}
                </p>
              </div>
            </div>

            <ul className="space-y-1 text-[10.5px] text-[#282A27]/80 leading-relaxed bg-[#EAE6DD]/60 rounded-[7px] p-2.5">
              {opt.reasoningSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-[#34483A] shrink-0 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => applyAiRecommendation(opt)}
              className="cursor-pointer w-full py-2 rounded-[8px] bg-[#34483A] text-[#F6F3EC] text-[11.5px] font-medium hover:bg-[#2A3B2F] transition-colors"
            >
              Apply to Studio
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
