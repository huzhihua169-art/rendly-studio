"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { formatMonthlyUsd, REFERENCE_DESK_WIDTHS } from "@/lib/units";
import { useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import type { MetalFinishId, RoomSetupId, WoodFinishId } from "@/types/catalog";

const WOOD_ORB_OPTIONS: Array<{
  id: WoodFinishId;
  labelEn: string;
  labelZh: string;
  gradient: string;
}> = [
  {
    id: "walnut",
    labelEn: "Walnut",
    labelZh: "胡桃木",
    gradient:
      "radial-gradient(circle at 32% 28%, #A2734E 0%, #805536 58%, #5B3921 100%)",
  },
  {
    id: "birch",
    labelEn: "Birch",
    labelZh: "桦木",
    gradient:
      "radial-gradient(circle at 32% 28%, #E6D7BE 0%, #D4C1A5 60%, #B8A07E 100%)",
  },
  {
    id: "oak",
    labelEn: "Oak",
    labelZh: "浅橡木",
    gradient:
      "radial-gradient(circle at 32% 28%, #DBBC95 0%, #C7A47C 60%, #A48056 100%)",
  },
];

const METAL_ORB_OPTIONS: Array<{
  id: MetalFinishId;
  labelEn: string;
  labelZh: string;
  hex: string;
}> = [
  { id: "matte_black", labelEn: "Matte Black", labelZh: "哑光黑", hex: "#282A27" },
  { id: "brushed_silver", labelEn: "Brushed Silver", labelZh: "拉丝银", hex: "#C9CDD1" },
];

const ONBOARDING_SETUPS = ROOM_SETUPS.filter((s) => s.id !== "blank_wall");

function SetupThumb({ setupId }: { setupId: RoomSetupId }) {
  const isTension = setupId === "renter_study";
  const hasPeg = setupId === "gaming_audio" || setupId === "creator_pegboard";
  const woodHex =
    setupId === "renter_study"
      ? "#C7A47C"
      : setupId === "creator_pegboard"
        ? "#D4C1A5"
        : "#805536";
  const metalHex =
    setupId === "renter_study" || setupId === "creator_pegboard"
      ? "#B8BDC2"
      : "#282A27";

  return (
    <svg viewBox="0 0 180 86" className="w-full h-full" aria-hidden="true">
      <rect width="180" height="86" fill="#F5F2EB" />
      <rect x="0" y="72" width="180" height="14" fill="#DFD9CE" />
      {[36, 94, 144].map((x) => (
        <rect
          key={x}
          x={x}
          y={isTension ? 0 : 12}
          width="2.5"
          height={isTension ? 72 : 44}
          fill={metalHex}
        />
      ))}
      <rect x="38.5" y="22" width="55.5" height="3.6" rx="0.5" fill={woodHex} />
      <rect x="96.5" y="34" width="47.5" height="3.6" rx="0.5" fill={woodHex} />
      {hasPeg && (
        <rect x="38.5" y="32" width="55.5" height="19" rx="1" fill="#282A27" />
      )}
      <rect
        x="28"
        y="56"
        width="124"
        height="4"
        rx="0.8"
        fill="#FAF8F4"
        stroke="#9A9386"
        strokeWidth="0.8"
        strokeDasharray="3 2"
      />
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
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).studio;

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedSetupId, setSelectedSetupId] =
    useState<RoomSetupId>("minimal_work");
  const [selectedDeskCm, setSelectedDeskCm] = useState<120 | 140 | 160>(140);
  const [selectedWood, setSelectedWood] = useState<WoodFinishId>("walnut");
  const [selectedMetal, setSelectedMetal] =
    useState<MetalFinishId>("matte_black");

  const chosenSetup =
    ONBOARDING_SETUPS.find((s) => s.id === selectedSetupId) ??
    ONBOARDING_SETUPS[0];

  const handleSelectSetup = (setupId: RoomSetupId) => {
    const def = ROOM_SETUPS.find((s) => s.id === setupId) ?? ROOM_SETUPS[0];
    setSelectedSetupId(setupId);
    setSelectedDeskCm(
      def.deskLength === 120 ? 120 : def.deskLength >= 160 ? 160 : 140
    );
    setSelectedWood(def.deskTopVariantId);
    setSelectedMetal(def.deskFrameVariantId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.onboardingTitle}
      data-onboarding-modal="true"
      onClick={(e) => e.stopPropagation()}
      className="ios-scroll fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain touch-pan-y px-3 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 bg-[#F5F2EB]/55 backdrop-blur-md animate-apple-backdrop"
    >
      <div className="my-auto w-full max-w-[680px] shrink-0 rounded-[26px] border border-[#181A18]/[0.08] bg-[#FAF8F4]/96 backdrop-blur-xl shadow-[0_24px_70px_rgba(24,26,24,0.12)] overflow-hidden animate-apple-modal">
        {/* Header */}
        <div className="px-5 sm:px-8 pt-5 sm:pt-6 pb-3.5 sm:pb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-[10.5px] font-medium tracking-[0.12em] uppercase text-[#77766F] tabular-nums">
              <span>
                {t.stepLabel} {step} {t.of} 2
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 apple-ease ${
                    step === 1 ? "w-5 bg-[#2F3E30]" : "w-1.5 bg-[#D8D2C7]"
                  }`}
                />
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 apple-ease ${
                    step === 2 ? "w-5 bg-[#2F3E30]" : "w-1.5 bg-[#D8D2C7]"
                  }`}
                />
              </span>
            </div>
            <h1 className="mt-1 text-[21px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#282A27] leading-tight">
              {t.onboardingTitle}
            </h1>
            <p className="mt-1 text-[12px] sm:text-[13px] text-[#77766F]">
              {step === 1 ? t.onboardingStep1Sub : t.onboardingStep2Sub}
            </p>
          </div>

          <button
            type="button"
            data-onboarding-skip="true"
            onClick={() => setOnboardingOpen(false)}
            aria-label={t.skip}
            className="cursor-pointer shrink-0 h-9 px-3 sm:px-4 rounded-full text-[12px] font-medium text-[#77766F] hover:text-[#282A27] bg-[#F5F2EB]/70 sm:bg-transparent hover:bg-[#E4DED2]/80 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{t.skip}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-4 sm:px-8 pb-5 sm:pb-7">
          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {ONBOARDING_SETUPS.map((setup) => {
                  const isSelected = setup.id === selectedSetupId;
                  const mo = formatMonthlyUsd(setup.referencePriceUsd);
                  return (
                    <button
                      key={setup.id}
                      type="button"
                      data-onboarding-space={setup.id}
                      onClick={() => handleSelectSetup(setup.id)}
                      className={`group cursor-pointer rounded-2xl border overflow-hidden text-left bg-[#FAF8F4] transition-all duration-200 apple-ease active:scale-[0.985] ${
                        isSelected
                          ? "border-[#2F3E30] ring-2 ring-[#2F3E30]/18 shadow-[0_10px_28px_rgba(30,36,31,0.09)]"
                          : "border-[#D8D2C7]/85 hover:border-[#4A5D4B]"
                      }`}
                    >
                      <div className="relative h-[68px] sm:h-[94px] w-full overflow-hidden border-b border-[#D8D2C7]/70">
                        <SetupThumb setupId={setup.id} />
                        {setup.id === "minimal_work" && (
                          <span
                            className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#C77D5B] ring-2 ring-[#FAF8F4]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="px-3 py-2.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="min-w-0 text-[12px] sm:text-[13.5px] font-semibold text-[#282A27] truncate">
                            {setup.name}
                          </div>
                          <span className="shrink-0 text-[11px] sm:text-[12px] font-semibold text-[#2F3E30] tabular-nums">
                            ${setup.referencePriceUsd}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] sm:text-[11px] text-[#77766F] tabular-nums truncate">
                          {setup.styleTag} · ${mo}/mo
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* $0 Reference Desk Width Selector */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[12px] font-medium text-[#282A27]">
                  <span>{t.deskWidthLabel}</span>
                  <span className="text-[11px] text-[#4A5D4B] font-medium">
                    $0
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {REFERENCE_DESK_WIDTHS.map((opt) => {
                    const active = selectedDeskCm === opt.cm;
                    return (
                      <button
                        key={opt.cm}
                        type="button"
                        data-onboarding-desk-width={opt.cm}
                        onClick={() => setSelectedDeskCm(opt.cm)}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center transition-all tabular-nums ${
                          active
                            ? "bg-[#2F3E30] text-[#FAF8F4] border-[#2F3E30]"
                            : "bg-[#F5F2EB]/55 text-[#282A27] border-[#D8D2C7] hover:border-[#4A5D4B]"
                        }`}
                      >
                        <div className="text-[14px] font-semibold">
                          {unit === "in" ? opt.labelIn : opt.labelCm}
                        </div>
                        <div
                          className={`text-[10.5px] ${
                            active ? "text-[#FAF8F4]/80" : "text-[#77766F]"
                          }`}
                        >
                          {locale === "zh" ? opt.tagZh : opt.tagEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  data-onboarding-next="true"
                  onClick={() => setStep(2)}
                  className="cursor-pointer h-11 px-6 rounded-full bg-[#2F3E30] hover:bg-[#233024] text-[#FAF8F4] text-[13.5px] font-medium inline-flex items-center gap-2 transition-all active:scale-[0.98]"
                >
                  <span>{chosenSetup.name} · Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 pt-1">
              {/* Wood Tone Orbs */}
              <div className="space-y-2.5">
                <div className="text-[12px] font-medium text-[#282A27]">
                  {t.woodToneLabel}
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
                        className={`cursor-pointer rounded-2xl border py-3.5 px-3 flex flex-col items-center gap-2 transition-all active:scale-[0.98] ${
                          active
                            ? "border-[#2F3E30] bg-[#F5F2EB]/80"
                            : "border-[#D8D2C7]/85 bg-[#FAF8F4] hover:border-[#4A5D4B]"
                        }`}
                      >
                        <span
                          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-md flex items-center justify-center transition-transform ${
                            active
                              ? "ring-2 ring-offset-2 ring-offset-[#FAF8F4] ring-[#2F3E30] scale-105"
                              : ""
                          }`}
                          style={{ background: orb.gradient }}
                        >
                          {active && (
                            <Check className="w-4 h-4 text-[#FAF8F4] drop-shadow" />
                          )}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#282A27]">
                          {locale === "zh" ? orb.labelZh : orb.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Metal Rail Finish */}
              <div className="space-y-2.5">
                <div className="text-[12px] font-medium text-[#282A27]">
                  {t.metalToneLabel}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {METAL_ORB_OPTIONS.map((orb) => {
                    const active = selectedMetal === orb.id;
                    return (
                      <button
                        key={orb.id}
                        type="button"
                        data-onboarding-metal={orb.id}
                        onClick={() => setSelectedMetal(orb.id)}
                        className={`cursor-pointer rounded-2xl border px-4 py-3 flex items-center gap-3 transition-all active:scale-[0.98] ${
                          active
                            ? "border-[#2F3E30] bg-[#F5F2EB]/80"
                            : "border-[#D8D2C7]/85 bg-[#FAF8F4] hover:border-[#4A5D4B]"
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full border border-black/15 shrink-0 flex items-center justify-center ${
                            active ? "ring-2 ring-offset-2 ring-[#2F3E30]" : ""
                          }`}
                          style={{ backgroundColor: orb.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-3.5 h-3.5 ${
                                orb.id === "brushed_silver"
                                  ? "text-[#282A27]"
                                  : "text-[#FAF8F4]"
                              }`}
                            />
                          )}
                        </span>
                        <span className="text-[13px] font-semibold text-[#282A27]">
                          {locale === "zh" ? orb.labelZh : orb.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="cursor-pointer h-11 px-5 rounded-full border border-[#D8D2C7] bg-[#F5F2EB]/55 hover:bg-[#E4DED2] text-[13px] font-medium text-[#282A27] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.back}</span>
                </button>

                <button
                  type="button"
                  data-onboarding-start="true"
                  onClick={() =>
                    applyOnboardingChoice(
                      selectedSetupId,
                      selectedDeskCm,
                      selectedWood,
                      selectedMetal
                    )
                  }
                  className="cursor-pointer h-11 px-6 rounded-full bg-[#2F3E30] hover:bg-[#233024] text-[#FAF8F4] text-[13.5px] font-medium inline-flex items-center gap-2 whitespace-nowrap shadow-[0_8px_22px_rgba(52,72,58,0.28)] transition-all active:scale-[0.98]"
                >
                  <span>{t.startBuilding}</span>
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
