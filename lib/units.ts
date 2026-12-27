import type { MeasurementUnit } from "@/store/useLocaleStore";

const CM_PER_INCH = 2.54;
const LBS_PER_KG = 2.20462;

/** Convert cm to rounded inches. Uses exact common furniture conventions for desk widths. */
export function cmToInches(cm: number, decimals: 0 | 1 = 0): number {
  const raw = cm / CM_PER_INCH;
  if (decimals === 1) {
    return Math.round(raw * 10) / 10;
  }
  return Math.round(raw);
}

/** Format a single length value following the active unit (`in` or `cm`). */
export function formatLength(
  cm: number,
  unit: MeasurementUnit,
  opts?: { compact?: boolean; decimals?: 0 | 1 }
): string {
  if (unit === "cm") {
    return opts?.compact ? `${Math.round(cm)}cm` : `${Math.round(cm)} cm`;
  }
  const inches = cmToInches(cm, opts?.decimals ?? 0);
  return opts?.compact ? `${inches}"` : `${inches}"`;
}

/** Format W × H × D (or W × H) architectural dimensions. */
export function formatDimensions(
  wCm: number,
  hCm: number,
  dCm: number | undefined,
  unit: MeasurementUnit
): string {
  const w = formatLength(wCm, unit, { compact: true });
  const h = formatLength(hCm, unit, { compact: true });
  if (dCm === undefined) {
    return `${w} W × ${h} H`;
  }
  const d = formatLength(dCm, unit, { compact: true });
  return `${w} × ${h} × ${d}`;
}

/** Format load capacity weight following the active unit (`lbs` for `in`, `kg` for `cm`). */
export function formatWeight(kg: number, unit: MeasurementUnit): string {
  if (unit === "cm") {
    return `${Math.round(kg)} kg`;
  }
  const lbs = Math.round((kg * LBS_PER_KG) / 5) * 5;
  return `${lbs} lbs`;
}

/** Estimated monthly installment over 12 months (rounded up softly to nearest whole dollar). */
export function formatMonthlyUsd(totalUsd: number): number {
  if (totalUsd <= 0) return 0;
  return Math.max(1, Math.round(totalUsd / 12));
}

/** Friendly label for the 3 standard customer-owned Reference Desk widths. */
export const REFERENCE_DESK_WIDTHS = [
  { cm: 120 as const, labelIn: '47"', labelCm: "120 cm", tagEn: "Compact", tagZh: "紧凑书桌" },
  { cm: 140 as const, labelIn: '55"', labelCm: "140 cm", tagEn: "Standard", tagZh: "标准书桌" },
  { cm: 160 as const, labelIn: '63"', labelCm: "160 cm", tagEn: "Wide", tagZh: "宽幅书桌" },
] as const;

export function formatReferenceDeskWidth(
  cm: number,
  unit: MeasurementUnit
): string {
  if (unit === "in") {
    return `${cmToInches(cm)}"`;
  }
  return `${Math.round(cm)} cm`;
}
