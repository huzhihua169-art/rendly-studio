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
  // Format SKU names dynamically to follow the active unit toggle (`in` | `cm`)
  const displayName =
    unit === "in"
      ? line.name
          .replace(/^80×30cm\s+/i, `${formatLength(80, "in", { compact: true })} × ${formatLength(30, "in", { compact: true })} `)
          .replace(/^60×30cm\s+/i, `${formatLength(60, "in", { compact: true })} × ${formatLength(30, "in", { compact: true })} `)
          .replace(/^100×28cm\s+/i, `${formatLength(100, "in", { compact: true })} × ${formatLength(28, "in", { compact: true })} `)
          .replace(/^80×40cm\s+/i, `${formatLength(80, "in", { compact: true })} × ${formatLength(40, "in", { compact: true })} `)
      : line.name;

  return (
    <div
      onClick={onSelect}
      className="py-3 flex items-center gap-3 cursor-pointer hover:bg-[#EAE6DD]/40 -mx-2 px-2 rounded-xl transition-colors"
    >
      <div className="w-12 h-10 rounded-lg border border-[#E2DACB] bg-[#EAE6DD]/45 p-1 flex items-center justify-center shrink-0">
        <ProductIllustration item={item} variant={variant} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-medium text-[#282A27] truncate">
          {displayName}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[#77766F] truncate tabular-nums">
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

      <div className="text-right shrink-0 flex flex-col items-end gap-1" onClick={(e) => e.stopPropagation()}>
        {line.isOwnedPlaceholder ? (
          <span className="text-[11px] font-medium text-[#71816E]">$0</span>
        ) : (
          <span className="text-[13px] font-semibold tabular-nums text-[#282A27]">
            ${line.subtotalUsd.toLocaleString()}
          </span>
        )}

        {!line.isBaseStructure && (
          <div className="inline-flex items-center border border-[#D8D2C7] rounded-full bg-[#EAE6DD]/50">
            <button
              type="button"
              aria-label={`Remove one ${line.name}`}
              onClick={onRemoveOne}
              className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="px-1.5 text-[10px] font-medium tabular-nums text-[#282A27]">
              {line.quantity}
            </span>
            <button
              type="button"
              aria-label={`Add one ${line.name}`}
              onClick={onAddOne}
              className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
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

  // Hide loose hardware / bracket details from buyer-facing summary; show clean kit modules
  const kitModules = bom.phase1Lines.filter(
    (l) => l.skuId !== "RND-PIL-SLIM"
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      data-bom-drawer="true"
      onClick={() => setBomDrawerOpen(false)}
      className="fixed inset-0 z-50 bg-[#1E241F]/22 backdrop-blur-[3px] flex justify-end animate-apple-backdrop"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-none md:max-w-[432px] h-dvh md:h-full bg-[#F6F3EC]/96 backdrop-blur-xl border-0 md:border-l border-[#D8D2C7]/80 shadow-[0_0_50px_rgba(30,36,31,0.14)] rounded-none md:rounded-l-[24px] flex flex-col overflow-hidden animate-apple-drawer"
      >
        {/* Header */}
        <div className="px-5 md:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] md:pt-6 pb-4 border-b border-[#D8D2C7]/75 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#282A27]">
              {t.title}
            </h2>
            <p className="text-[12px] text-[#77766F] mt-1">{t.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-full bg-[#EAE6DD] p-0.5 text-[10.5px] font-medium tabular-nums">
              {(["in", "cm"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`cursor-pointer h-6 px-2 rounded-full transition-colors ${
                    unit === u
                      ? "bg-[#282A27] text-[#F6F3EC]"
                      : "text-[#77766F] hover:text-[#282A27]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setBomDrawerOpen(false)}
              aria-label="Close drawer"
              className="cursor-pointer w-9 h-9 rounded-full bg-[#EAE6DD]/80 hover:bg-[#E4DED2] text-[#77766F] hover:text-[#282A27] inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ios-scroll editorial-scroll px-4 md:px-5 py-4 space-y-3.5">
          {/* Screenshot-ready Dimension Summary Card */}
          <div
            data-dimension-summary="true"
            className="rounded-2xl border border-[#34483A]/30 bg-[#EAE6DD]/75 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#34483A]">
                {t.dimCardTitle}
              </span>
              <span className="rounded-full bg-[#F6F3EC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#282A27]">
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
                  className="rounded-xl bg-[#F6F3EC] border border-[#D8D2C7]/70 px-3 py-2.5 text-center"
                >
                  <div className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#77766F]">
                    {stat.label}
                  </div>
                  <div className="mt-0.5 text-[18px] font-semibold text-[#282A27] leading-tight">
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Customer's existing desk reference note */}
            {hasDesk && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D8D2C7]/80 text-[11.5px] tabular-nums">
                <span className="text-[#5B5A53]">
                  {t.refDeskRow} · {formatLength(deskLength, unit)}
                </span>
                <span className="font-medium text-[#71816E]">
                  {t.notIncluded}
                </span>
              </div>
            )}
          </div>

          {/* Honest Pre-Order Trust & Reassurance Notes */}
          <div
            data-trust-notes="true"
            className="rounded-2xl border border-[#34483A]/22 bg-[#34483A]/7 px-4 py-3 space-y-2 text-[11.5px] leading-snug text-[#282A27]"
          >
            {[
              "Free reservation — $0 charged today",
              "All rails, brackets & mounting hardware included",
              'Final specs, 16" stud compatibility & shipping timeline confirmed prior to payment',
            ].map((note) => (
              <div key={note} className="flex items-start gap-2">
                <span className="mt-0.5 w-4 h-4 rounded-full bg-[#34483A] text-[#F6F3EC] flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                </span>
                <span>{note}</span>
              </div>
            ))}
          </div>

          {/* Clean Wall Kit Summary (loose hardware SKUs intentionally hidden) */}
          <div className="rounded-2xl border border-[#D8D2C7]/80 bg-[#F6F3EC] px-4 py-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#D8D2C7]/65">
              <span className="text-[12px] font-semibold text-[#282A27]">
                {t.kitItemsTitle}
              </span>
              <span className="text-[12px] font-semibold text-[#34483A] tabular-nums">
                ${bom.phase1TotalUsd.toLocaleString()}
              </span>
            </div>

            {kitModules.length === 0 ? (
              <p className="py-3 text-[12px] text-[#77766F]">{t.emptyNote}</p>
            ) : (
              <div className="divide-y divide-[#E2DACB]/80">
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
                      <div className="font-medium text-[#282A27]">
                        {t.railKitName} ({bom.railFrameCount} {t.uprightUnit})
                      </div>
                      <div className="text-[10.5px] text-[#77766F]">
                        {deskFrameVariantId === "brushed_silver"
                          ? "Brushed Silver"
                          : "Matte Black"}{" "}
                        · {formatLength(totalHeightCm, unit)}
                      </div>
                    </div>
                    <span className="font-semibold text-[#282A27]">
                      ${bom.railFrameTotalUsd.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {bom.lifePropLines.length > 0 && (
            <div className="rounded-2xl border border-[#D8D2C7]/70 bg-[#F6F3EC]/70 px-4 py-3">
              <div className="flex items-center justify-between text-[11.5px] font-medium text-[#77766F]">
                <span>{t.freeDecorTitle}</span>
                <span className="text-[#71816E]">$0</span>
              </div>
              <div className="mt-2 divide-y divide-[#E2DACB]/60">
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
        <div className="shrink-0 px-5 md:px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-5 border-t border-[#D8D2C7]/75 bg-[#EAE6DD]/60 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[12px] font-medium text-[#282A27]">
                {t.totalLabel}
              </div>
              <div className="text-[11px] text-[#77766F] tabular-nums mt-0.5">
                {t.installmentPrefix} ${monthlyUsd}
                {t.installmentSuffix}
              </div>
            </div>
            <span className="text-[28px] font-semibold leading-none tabular-nums text-[#282A27]">
              ${bom.phase1TotalUsd.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            data-cta-reserve="true"
            disabled={bom.phase1Lines.length === 0}
            onClick={() => setLeadModalIntent("reserve_first_batch")}
            className="cursor-pointer w-full h-12 px-5 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] disabled:opacity-45 text-[#F6F3EC] text-[13.5px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_8px_22px_rgba(52,72,58,0.26)] transition-all active:scale-[0.985]"
          >
            <Sparkles className="w-4 h-4 text-[#D4C1A5] shrink-0" />
            <span>Reserve First Batch (Free)</span>
          </button>

          <button
            type="button"
            data-cta-email="true"
            disabled={bom.phase1Lines.length === 0}
            onClick={() => setLeadModalIntent("save_email_design")}
            className="cursor-pointer w-full h-10 px-4 rounded-full border border-[#34483A]/35 bg-[#F6F3EC] hover:bg-[#FFFFFF] disabled:opacity-45 text-[12.5px] font-medium text-[#282A27] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5 text-[#34483A]" />
            <span>Save &amp; Email My Design</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBomDrawerOpen(false);
              requestPosterCapture();
            }}
            className="cursor-pointer w-full h-8 text-[11.5px] font-medium text-[#77766F] hover:text-[#282A27] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-3 h-3" />
            <span>{t.sharePosterCta}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
