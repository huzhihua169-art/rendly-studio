"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";
import type { RoomSetupId, WoodFinishId } from "@/types/catalog";

const WALL_WIDTH_OPTIONS: Array<{
  cm: number;
  title: string;
  subtitle: string;
}> = [
  { cm: 160, title: "Small", subtitle: "~160cm" },
  { cm: 240, title: "Medium", subtitle: "~240cm" },
  { cm: 300, title: "Large", subtitle: "~300cm" },
];

const WOOD_ORB_OPTIONS: Array<{
  id: WoodFinishId;
  label: string;
  note: string;
  gradient: string;
}> = [
  {
    id: "walnut",
    label: "Walnut",
    note: "Rich warm brown",
    gradient:
      "radial-gradient(circle at 32% 28%, #A2734E 0%, #805536 58%, #5B3921 100%)",
  },
  {
    id: "birch",
    label: "Birch",
    note: "Light architectural",
    gradient:
      "radial-gradient(circle at 32% 28%, #E6D7BE 0%, #D4C1A5 60%, #B8A07E 100%)",
  },
  {
    id: "oak",
    label: "Oak",
    note: "Soft natural honey",
    gradient:
      "radial-gradient(circle at 32% 28%, #DBBC95 0%, #C7A47C 60%, #A48056 100%)",
  },
];

function SpacePreviewThumb({ setupId }: { setupId: RoomSetupId }) {
  if (setupId === "gaming_work") {
    return (
      <svg viewBox="0 0 180 96" className="w-full h-full" aria-hidden="true">
        <rect width="180" height="96" fill="#EAE6DD" />
        <rect x="0" y="80" width="180" height="16" fill="#DFD9CE" />
        {/* Two slotted tracks */}
        <rect x="44" y="12" width="2.5" height="68" fill="#282A27" />
        <rect x="92" y="12" width="2.5" height="68" fill="#282A27" />
        <rect x="130" y="12" width="2.5" height="68" fill="#282A27" />
        {/* Pegboard & shelves */}
        <rect x="47" y="29" width="44" height="18" rx="1.5" fill="#282A27" />
        <rect x="47" y="18" width="44" height="3.5" rx="0.5" fill="#805536" />
        <rect x="95" y="34" width="34" height="3.5" rx="0.5" fill="#805536" />
        {/* Desk + monitor + plant */}
        <rect x="30" y="57" width="120" height="4" rx="1" fill="#805536" />
        <rect x="36" y="61" width="3" height="19" fill="#282A27" />
        <rect x="141" y="61" width="3" height="19" fill="#282A27" />
        <rect x="68" y="42" width="28" height="13" rx="1.5" fill="#282A27" />
        <rect x="128" y="46" width="6" height="11" rx="1" fill="#F3EFE6" />
        <circle cx="112" cy="27" r="4" fill="#6E7F5D" />
        <rect x="109" y="30" width="6" height="4" rx="0.8" fill="#B67B5B" />
      </svg>
    );
  }
  if (setupId === "living_media") {
    return (
      <svg viewBox="0 0 180 96" className="w-full h-full" aria-hidden="true">
        <rect width="180" height="96" fill="#EBE4D8" />
        <rect x="0" y="80" width="180" height="16" fill="#D9CBB8" />
        {/* Three 80cm bays */}
        {[24, 68, 112, 156].map((x) => (
          <rect key={x} x={x} y="10" width="2.5" height="70" fill="#282A27" />
        ))}
        {/* Three low drawer cabinets */}
        <rect x="27" y="58" width="40" height="14" rx="1" fill="#805536" />
        <rect x="71" y="58" width="40" height="14" rx="1" fill="#805536" />
        <rect x="115" y="58" width="40" height="14" rx="1" fill="#805536" />
        {/* Upper glass cabinet + birch shelves */}
        <rect x="71" y="25" width="40" height="18" rx="1" fill="#D4C1A5" />
        <rect x="74" y="28" width="34" height="12" rx="0.5" fill="#E8E4DC" fillOpacity="0.65" />
        <rect x="27" y="22" width="40" height="3" rx="0.5" fill="#D4C1A5" />
        <rect x="27" y="40" width="40" height="3" rx="0.5" fill="#D4C1A5" />
        <rect x="115" y="22" width="40" height="3" rx="0.5" fill="#D4C1A5" />
        <rect x="115" y="40" width="40" height="3" rx="0.5" fill="#D4C1A5" />
        {/* Turntable & speaker */}
        <rect x="35" y="53" width="18" height="5" rx="0.5" fill="#3B2B20" />
        <rect x="128" y="50" width="14" height="8" rx="1" fill="#EAE2D3" />
      </svg>
    );
  }
  if (setupId === "compact_studio") {
    return (
      <svg viewBox="0 0 180 96" className="w-full h-full" aria-hidden="true">
        <rect width="180" height="96" fill="#EAE6DD" />
        <rect x="0" y="80" width="180" height="16" fill="#DFD9CE" />
        {/* Tension poles floor to ceiling */}
        {[48, 90, 132].map((x) => (
          <rect key={x} x={x} y="0" width="2.2" height="80" fill="#B6BBC0" />
        ))}
        {/* Oak shelves */}
        <rect x="51" y="36" width="38" height="3.2" rx="0.5" fill="#C7A47C" />
        <rect x="93" y="36" width="38" height="3.2" rx="0.5" fill="#C7A47C" />
        <rect x="93" y="20" width="38" height="3.2" rx="0.5" fill="#C7A47C" />
        {/* Compact desk */}
        <rect x="44" y="57" width="92" height="4" rx="1" fill="#C7A47C" />
        <rect x="49" y="61" width="2.6" height="19" fill="#B6BBC0" />
        <rect x="128.4" y="61" width="2.6" height="19" fill="#B6BBC0" />
        <rect x="74" y="42" width="24" height="13" rx="1.2" fill="#282A27" />
        <circle cx="113" cy="29" r="3.5" fill="#6E7F5D" />
        <rect x="110.5" y="32" width="5" height="4" rx="0.6" fill="#B67B5B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 96" className="w-full h-full" aria-hidden="true">
      <rect width="180" height="96" fill="#EAE6DD" />
      <rect x="0" y="80" width="180" height="16" fill="#DFD9CE" />
      <rect
        x="34"
        y="16"
        width="112"
        height="64"
        fill="none"
        stroke="#BDB5A5"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <text
        x="90"
        y="50"
        textAnchor="middle"
        fill="#77766F"
        fontSize="10"
        fontWeight="500"
        fontFamily="var(--font-poppins), sans-serif"
      >
        Start from scratch
      </text>
    </svg>
  );
}

export function OnboardingModal() {
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);
  if (!onboardingOpen) return null;
  return <OnboardingModalBody />;
}

function OnboardingModalBody() {
  const setOnboardingOpen = useDeskStore((s) => s.setOnboardingOpen);
  const applyOnboardingChoice = useDeskStore((s) => s.applyOnboardingChoice);

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedSetupId, setSelectedSetupId] =
    useState<RoomSetupId>("gaming_work");
  const [selectedWidthCm, setSelectedWidthCm] = useState<number>(240);
  const [selectedWood, setSelectedWood] = useState<WoodFinishId>("walnut");

  const chosenSetup =
    ROOM_SETUPS.find((s) => s.id === selectedSetupId) ?? ROOM_SETUPS[0];

  const handleChooseSpace = (setupId: RoomSetupId) => {
    const def = ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
    setSelectedSetupId(setupId);
    setSelectedWidthCm(
      def.wallWidthCm <= 180 ? 160 : def.wallWidthCm >= 280 ? 300 : 240
    );
    setSelectedWood(def.deskTopVariantId);
    setStep(2);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose your starting space"
      data-onboarding-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#EAE6DD]/42 backdrop-blur-md animate-apple-backdrop"
    >
      <div className="w-full max-w-[680px] rounded-[24px] border border-[#D8D2C7]/85 bg-[#F6F3EC]/94 backdrop-blur-xl shadow-[0_24px_70px_rgba(30,36,31,0.16)] overflow-hidden animate-apple-modal">
        {/* Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[#77766F]">
              <span>Step {step} of 2</span>
              <span className="inline-flex items-center gap-1">
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 apple-ease ${
                    step === 1 ? "w-5 bg-[#34483A]" : "w-1.5 bg-[#D8D2C7]"
                  }`}
                />
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 apple-ease ${
                    step === 2 ? "w-5 bg-[#34483A]" : "w-1.5 bg-[#D8D2C7]"
                  }`}
                />
              </span>
            </div>
            <h1 className="mt-1.5 text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#282A27] leading-tight">
              {step === 1 ? "Choose Your Space" : "Quick Fit"}
            </h1>
            <p className="mt-1 text-[13px] text-[#77766F]">
              {step === 1
                ? "Pick a curated modular starting point — you can customize every piece in 3D."
                : `Tailor ${chosenSetup.name} to your wall width and favorite timber finish.`}
            </p>
          </div>

          <button
            type="button"
            data-onboarding-skip="true"
            onClick={() => setOnboardingOpen(false)}
            className="cursor-pointer shrink-0 h-9 px-4 rounded-full text-[12px] font-medium text-[#77766F] hover:text-[#282A27] hover:bg-[#E4DED2]/80 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>Skip</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 sm:px-8 pb-7">
          {step === 1 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ROOM_SETUPS.map((setup) => {
                const isSelected = setup.id === selectedSetupId;
                return (
                  <button
                    key={setup.id}
                    type="button"
                    data-onboarding-space={setup.id}
                    onClick={() => handleChooseSpace(setup.id)}
                    className={`group cursor-pointer rounded-2xl border overflow-hidden text-left bg-[#F6F3EC] transition-all duration-200 apple-ease active:scale-[0.985] ${
                      isSelected
                        ? "border-[#34483A] ring-2 ring-[#34483A]/18 shadow-[0_10px_28px_rgba(30,36,31,0.09)]"
                        : "border-[#D8D2C7]/85 hover:border-[#71816E] hover:shadow-[0_10px_28px_rgba(30,36,31,0.08)]"
                    }`}
                  >
                    <div className="relative h-[108px] w-full overflow-hidden border-b border-[#D8D2C7]/70">
                      <div className="w-full h-full transition-transform duration-300 apple-ease group-hover:scale-[1.03]">
                        <SpacePreviewThumb setupId={setup.id} />
                      </div>
                      {setup.id === "gaming_work" && (
                        <span
                          className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#C77D5B] ring-2 ring-[#F6F3EC]"
                          title="Creator Pick"
                        />
                      )}
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#282A27] truncate">
                          {setup.name}
                        </div>
                        <div className="text-[11.5px] text-[#77766F] truncate mt-0.5">
                          {setup.styleTag}
                        </div>
                      </div>
                      <span className="shrink-0 text-[12px] font-semibold text-[#34483A] tabular-nums">
                        {setup.referencePriceUsd > 0
                          ? `$${setup.referencePriceUsd.toLocaleString()}`
                          : "Free"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6 pt-1">
              {/* Wall width 3 presets */}
              <div className="space-y-2.5">
                <div className="text-[12px] font-medium text-[#282A27]">
                  Wall Width
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {WALL_WIDTH_OPTIONS.map((opt) => {
                    const active = selectedWidthCm === opt.cm;
                    return (
                      <button
                        key={opt.cm}
                        type="button"
                        data-onboarding-width={opt.cm}
                        onClick={() => setSelectedWidthCm(opt.cm)}
                        className={`cursor-pointer rounded-2xl border px-4 py-4 text-center transition-all duration-200 apple-ease active:scale-[0.98] ${
                          active
                            ? "bg-[#34483A] text-[#F6F3EC] border-[#34483A] shadow-[0_8px_22px_rgba(52,72,58,0.2)]"
                            : "bg-[#EAE6DD]/55 text-[#282A27] border-[#D8D2C7] hover:border-[#71816E]"
                        }`}
                      >
                        <div className="text-[14px] font-semibold">
                          {opt.title}
                        </div>
                        <div
                          className={`text-[12px] mt-0.5 tabular-nums ${
                            active ? "text-[#F6F3EC]/80" : "text-[#77766F]"
                          }`}
                        >
                          {opt.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3 large tactile wood orbs */}
              <div className="space-y-3">
                <div className="text-[12px] font-medium text-[#282A27]">
                  Primary Wood Tone
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {WOOD_ORB_OPTIONS.map((orb) => {
                    const active = selectedWood === orb.id;
                    return (
                      <button
                        key={orb.id}
                        type="button"
                        data-onboarding-wood={orb.id}
                        onClick={() => setSelectedWood(orb.id)}
                        className={`cursor-pointer rounded-2xl border py-4 px-3 flex flex-col items-center gap-2.5 transition-all duration-200 apple-ease active:scale-[0.98] ${
                          active
                            ? "border-[#34483A] bg-[#EAE6DD]/80 shadow-xs"
                            : "border-[#D8D2C7]/85 bg-[#F6F3EC] hover:border-[#71816E]"
                        }`}
                      >
                        <span
                          className={`relative w-14 h-14 rounded-full shadow-[inset_0_2px_6px_rgba(255,255,255,0.28),0_6px_16px_rgba(40,42,39,0.18)] flex items-center justify-center transition-transform duration-200 apple-ease ${
                            active
                              ? "ring-2 ring-offset-2 ring-offset-[#F6F3EC] ring-[#34483A] scale-105"
                              : ""
                          }`}
                          style={{ background: orb.gradient }}
                        >
                          {active && (
                            <Check className="w-5 h-5 text-[#F6F3EC] drop-shadow" />
                          )}
                        </span>
                        <div className="text-center">
                          <div className="text-[13px] font-semibold text-[#282A27]">
                            {orb.label}
                          </div>
                          <div className="text-[10.5px] text-[#77766F]">
                            {orb.note}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer buttons */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="cursor-pointer h-11 px-5 rounded-full border border-[#D8D2C7] bg-[#EAE6DD]/55 hover:bg-[#E4DED2] text-[13px] font-medium text-[#282A27] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  data-onboarding-start="true"
                  onClick={() =>
                    applyOnboardingChoice(
                      selectedSetupId,
                      selectedWidthCm,
                      selectedWood
                    )
                  }
                  className="cursor-pointer h-11 px-6 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] text-[#F6F3EC] text-[13.5px] font-medium inline-flex items-center gap-2 whitespace-nowrap shadow-[0_8px_22px_rgba(52,72,58,0.28)] transition-all duration-200 apple-ease active:scale-[0.98]"
                >
                  <span>Start Building</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
