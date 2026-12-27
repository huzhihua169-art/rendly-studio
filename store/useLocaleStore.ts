"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type AppLocale = "en" | "zh";
export type MeasurementUnit = "in" | "cm";

interface LocaleState {
  locale: AppLocale;
  unit: MeasurementUnit;
  /** Change language and automatically align default unit (en -> in, zh -> cm) */
  setLocale: (locale: AppLocale) => void;
  /** Manually override unit without switching language (for UK/CA/AU/EU English users) */
  setUnit: (unit: MeasurementUnit) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: "en",
      unit: "in",
      setLocale: (locale) =>
        set({
          locale,
          unit: locale === "zh" ? "cm" : "in",
        }),
      setUnit: (unit) => set({ unit }),
    }),
    {
      name: "rendly-locale-v1",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
