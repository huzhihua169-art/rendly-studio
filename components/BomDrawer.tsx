"use client";

import React from "react";
import { Check, Mail, Minus, Plus, Share2, Sparkles, X } from "lucide-react";
import { catalogItemsBySku, getVariant } from "@/lib/catalog";
import { getCopy } from "@/lib/i18n";
import { formatLength, formatMonthlyUsd } from "@/lib/units";
import {
  computeBomSummary,
  useDeskStore,
  type BomLineItem,
} from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { ProductIllustration } from "@/components/ProductIllustration";

function formatDisplayModuleName(line: BomLineItem, unit: "in" | "cm"): string {
  if (unit === "in") return line.name;
  return line.name
    .replace('24"×8"', "60×20cm")
    .replace('24"×12"', "60×30cm")
    .replace('31"×8"', "80×20cm")
    .replace('31"×12"', "80×30cm")
    .replace('24"×24"', "60×60cm")
    .replace('31"×24"', "80×60cm")
    .replace('24"', "60cm")
    .replace('31"', "80cm");
}

function SummaryItemRow({
  line,
  unit,
  onSelect,
  onRemoveOne,
  onAddOne,
}: {
  line: BomLineItem;
  unit: "in" | "cm";
  onSelect: () => void;
  onRemoveOne: () => void;
  onAddOne: () => void;
}) {
  const item = catalogItemsBySku[line.skuId];
  if (!item) return null;
  const variant = getVariant(item, line.variantId);
  const dims = `${formatLength(line.dimensionsCm.w, unit, { compact: true })} × ${formatLength(line.dimensionsCm.d, unit, { compact: true })}`;
  const displayName = formatDisplayModuleName(line, unit);

  return (
    <div
      onClick={onSelect}
      className="py-3 flex items-center gap-3 cursor-pointer hover:bg-[#EBF0EA]/55 -mx-2 px-2 rounded-xl transition-colors"
    >
      <div className="w-12 h-10 rounded-lg border border-[#181A18]/[0.08] bg-[#F5F2EB] p-1 flex items-center justify-center shrink-0">
        <ProductIllustration item={item} variant={variant} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-medium text-[#181A18] truncate">
          {displayName}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[#6E6A63] truncate tabular-nums">
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
            style={{ backgroundColor: line.colorHex }}
            aria-hidden="true"
          />
          <span className="truncate">{line.variantLabel}</span>
          <span>·</span>
          <span className="shrink-0">{dims}</span>
        </div>
      </div>

      <div
        className="text-right shrink-0 flex flex-col items-end gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        {line.isOwnedPlaceholder ? (
          <span className="text-[11px] font-medium text-[#4A5D4B]">$0</span>
        ) : (
          <span className="text-[13px] font-semibold tabular-nums text-[#181A18]">
            ${line.subtotalUsd.toLocaleString()}
          </span>
        )}

        {!line.isBaseStructure && (
          <div className="inline-flex items-center border border-[#181A18]/[0.1] rounded-full bg-[#F5F2EB]">
            <button
              type="button"
              aria-label={`Remove one ${displayName}`}
              onClick={onRemoveOne}
              className="cursor-pointer p-1 text-[#6E6A63] hover:text-[#181A18]"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="px-1.5 text-[10px] font-medium tabular-nums text-[#181A18]">
              {line.quantity}
            </span>
            <button
              type="button"
              aria-label={`Add one ${displayName}`}
              onClick={onAddOne}
              className="cursor-pointer p-1 text-[#6E6A63] hover:text-[#181A18]"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function BomDrawer() {
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const placedItems = useDeskStore((s) => s.placedItems);

  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const setLeadModalIntent = useDeskStore((s) => s.setLeadModalIntent);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const setUnit = useLocaleStore((s) => s.setUnit);
  const t = getCopy(locale).studio.drawer;

  if (!bomDrawerOpen) return null;

  const bom = computeBomSummary({
    hasDesk,
    deskPhase,
    deskLength,
    deskDepthCm,
    deskTopVariantId,
    deskFrameVariantId,
    wallBays,
    wallModules,
    placedItems,
  });

  // Never expose internal rail SKU codes or loose hardware details on storefront
  const kitModules = bom.phase1Lines.filter(
    (l) =>
      l.skuId !== "RND-PIL-SLIM" &&
      l.skuId !== "RND-RAIL-60" &&
      l.skuId !== "RND-RAIL-90"
  );

  const totalWidthCm = wallBays.reduce((sum, b) => sum + b.widthCm, 0);
  const totalHeightCm =
    wallBays.length > 0
      ? mountMode === "floor_tension"
        ? ceilingHeightCm
        : pillarHeightCm
      : 0;
  const totalDepthCm = 30;
  const monthlyUsd = formatMonthlyUsd(bom.phase1TotalUsd);

  const handleSelectLine = (line: BomLineItem) => {
    if (line.moduleIds && line.moduleIds[0]) {
      setSelectedTarget({ type: "wall_module", moduleId: line.moduleIds[0] });
    } else if (line.instanceIds[0]) {
      setSelectedTarget({ type: "instance", instanceId: line.instanceIds[0] });
    }
    setBomDrawerOpen(false);
  };

  return (
    <>
      {/* Separate backdrop strictly at z-40 (above top islands z-30) */}
      <div
        aria-hidden="true"
        onClick={() => setBomDrawerOpen(false)}
        className="fixed inset-0 z-40 bg-[#181A18]/26 backdrop-blur-[4px] animate-apple-backdrop"
      />

      {/* Drawer panel strictly at z-50 so header & close button are never obscured */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        data-bom-drawer="true"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-none md:max-w-[440px] h-dvh bg-[#FAF8F4]/98 backdrop-blur-2xl border-0 md:border-l border-[#181A18]/[0.08] shadow-[-16px_0_54px_rgba(24,26,24,0.12)] rounded-none md:rounded-l-[28px] flex flex-col overflow-hidden animate-apple-drawer"
      >
        {/* Magazine Header */}
        <div className="px-6 pt-[max(1.35rem,env(safe-area-inset-top))] md:pt-7 pb-4 border-b border-[#181A18]/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#4A5D4B]">
              Configuration Summary
            </p>
            <h2 className="mt-1 text-[24px] font-medium leading-[1.08] tracking-[-0.03em] text-[#181A18]">
              {t.title}
            </h2>
            <p className="text-[12px] text-[#6E6A63] mt-1">{t.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <div className="inline-flex items-center rounded-full bg-[#F5F2EB] border border-[#181A18]/[0.08] p-0.5 text-[10.5px] font-medium tabular-nums">
              {(["in", "cm"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`cursor-pointer h-6 px-2.5 rounded-full transition-colors ${
                    unit === u
                      ? "bg-[#2F3E30] text-[#FAF8F4]"
                      : "text-[#6E6A63] hover:text-[#181A18]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-bom-close="true"
              onClick={() => setBomDrawerOpen(false)}
              aria-label="Close drawer"
              className="cursor-pointer w-9 h-9 rounded-full bg-[#F5F2EB] hover:bg-[#EBF0EA] border border-[#181A18]/[0.08] text-[#181A18] inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ios-scroll editorial-scroll px-5 md:px-6 py-5 space-y-4">
          {/* Screenshot-ready Dimension Summary Card */}
          <div
            data-dimension-summary="true"
            className="rounded-2xl border border-[#181A18]/[0.08] bg-[#F5F2EB] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-medium tracking-[0.18em] uppercase text-[#4A5D4B]">
                {t.dimCardTitle}
              </span>
              <span className="rounded-full bg-[#FAF8F4] border border-[#181A18]/[0.06] px-2.5 py-0.5 text-[10.5px] font-medium text-[#181A18]">
                {mountMode === "floor_tension" ? t.mountTension : t.mountWall}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 tabular-nums">
              {[
                { label: t.widthLabel, val: formatLength(totalWidthCm, unit) },
                { label: t.heightLabel, val: formatLength(totalHeightCm, unit) },
                { label: t.depthLabel, val: formatLength(totalDepthCm, unit) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-[#FAF8F4] border border-[#181A18]/[0.06] px-3 py-2.5 text-center"
                >
                  <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#6E6A63]">
                    {stat.label}
                  </div>
                  <div className="mt-1 text-[18px] font-medium tracking-[-0.02em] text-[#181A18] leading-tight">
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>

            {hasDesk && (
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#181A18]/[0.07] text-[11.5px] tabular-nums">
                <span className="text-[#6E6A63]">
                  {t.refDeskRow} · {formatLength(deskLength, unit)}
                </span>
                <span className="font-medium text-[#4A5D4B]">
                  {t.notIncluded}
                </span>
              </div>
            )}
          </div>

          {/* Honest Pre-Order Trust & Reassurance Notes */}
          <div
            data-trust-notes="true"
            className="rounded-2xl border border-[#2F3E30]/14 bg-[#EBF0EA]/80 px-4 py-3.5 space-y-2 text-[11.5px] leading-snug text-[#181A18]"
          >
            {[
              "Free reservation — $0 charged today",
              "All wall rails, brackets & mounting hardware included",
              'Final specs, 16" stud compatibility & shipping timeline confirmed prior to payment',
            ].map((note) => (
              <div key={note} className="flex items-start gap-2.5">
                <span className="mt-0.5 w-4 h-4 rounded-full bg-[#2F3E30] text-[#FAF8F4] flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                </span>
                <span>{note}</span>
              </div>
            ))}
          </div>

          {/* Clean Wall Kit Summary (internal SKUs & rail codes intentionally hidden) */}
          <div className="rounded-2xl border border-[#181A18]/[0.08] bg-[#FAF8F4] px-4 py-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#181A18]/[0.07]">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#6E6A63]">
                {t.kitItemsTitle}
              </span>
              <span className="text-[12.5px] font-semibold text-[#2F3E30] tabular-nums">
                ${bom.phase1TotalUsd.toLocaleString()}
              </span>
            </div>

            {kitModules.length === 0 ? (
              <p className="py-3 text-[12px] text-[#6E6A63]">{t.emptyNote}</p>
            ) : (
              <div className="divide-y divide-[#181A18]/[0.06]">
                {kitModules.map((line) => (
                  <SummaryItemRow
                    key={line.key}
                    line={line}
                    unit={unit}
                    onSelect={() => handleSelectLine(line)}
                    onRemoveOne={() => {
                      const lastId = line.instanceIds[line.instanceIds.length - 1];
                      if (lastId) removePlacedItem(lastId);
                    }}
                    onAddOne={() => quickAddPlacedItem(line.skuId)}
                  />
                ))}

                {bom.railFrameCount > 0 && (
                  <div className="py-3 flex items-center justify-between gap-2 text-[12px] tabular-nums">
                    <div>
                      <div className="font-medium text-[#181A18]">
                        {t.railKitName} ({bom.railFrameCount} {t.uprightUnit})
                      </div>
                      <div className="text-[10.5px] text-[#6E6A63]">
                        {deskFrameVariantId === "brushed_silver"
                          ? "Brushed Silver"
                          : "Matte Black"}{" "}
                        · {formatLength(totalHeightCm, unit)} · All mounting hardware included
                      </div>
                    </div>
                    <span className="font-semibold text-[#181A18]">
                      ${bom.railFrameTotalUsd.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {bom.lifePropLines.length > 0 && (
            <div className="rounded-2xl border border-[#181A18]/[0.07] bg-[#F5F2EB]/65 px-4 py-3">
              <div className="flex items-center justify-between text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6E6A63]">
                <span>{t.freeDecorTitle}</span>
                <span className="text-[#4A5D4B]">$0</span>
              </div>
              <div className="mt-2 divide-y divide-[#181A18]/[0.05]">
                {bom.lifePropLines.map((line) => (
                  <SummaryItemRow
                    key={line.key}
                    line={line}
                    unit={unit}
                    onSelect={() => handleSelectLine(line)}
                    onRemoveOne={() => {
                      const lastId = line.instanceIds[line.instanceIds.length - 1];
                      if (lastId) removePlacedItem(lastId);
                    }}
                    onAddOne={() => quickAddPlacedItem(line.skuId)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals & Zero-Cost Lead Capture CTAs */}
        <div className="shrink-0 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-6 border-t border-[#181A18]/[0.08] bg-[#F5F2EB]/85 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6E6A63]">
                {t.totalLabel}
              </div>
              <div className="text-[11px] text-[#6E6A63] tabular-nums mt-0.5">
                {t.installmentPrefix} ${monthlyUsd}
                {t.installmentSuffix}
              </div>
            </div>
            <span className="text-[30px] font-medium tracking-[-0.03em] leading-none tabular-nums text-[#181A18]">
              ${bom.phase1TotalUsd.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            data-cta-reserve="true"
            disabled={bom.phase1Lines.length === 0}
            onClick={() => setLeadModalIntent("reserve_first_batch")}
            className="cursor-pointer w-full h-12 px-5 rounded-full bg-[#2F3E30] hover:bg-[#233024] disabled:opacity-45 text-[#FAF8F4] text-[13.5px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_8px_22px_rgba(47,62,48,0.22)] transition-all active:scale-[0.985]"
          >
            <Sparkles className="w-4 h-4 text-[#D4C1A5] shrink-0" />
            <span>Reserve First Batch (Free)</span>
          </button>

          <button
            type="button"
            data-cta-email="true"
            disabled={bom.phase1Lines.length === 0}
            onClick={() => setLeadModalIntent("save_email_design")}
            className="cursor-pointer w-full h-10 px-4 rounded-full border border-[#181A18]/[0.1] bg-[#FAF8F4] hover:bg-[#EBF0EA]/60 disabled:opacity-45 text-[12.5px] font-medium text-[#181A18] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5 text-[#2F3E30]" />
            <span>Save &amp; Email My Design</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBomDrawerOpen(false);
              requestPosterCapture();
            }}
            className="cursor-pointer w-full h-8 text-[11.5px] font-medium text-[#6E6A63] hover:text-[#2F3E30] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-3 h-3" />
            <span>{t.sharePosterCta}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
