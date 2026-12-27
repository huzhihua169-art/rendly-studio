"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  X,
} from "lucide-react";
import { catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  computeBomSummary,
  useDeskStore,
  type BomLineItem,
} from "@/store/useDeskStore";
import { ProductIllustration } from "@/components/ProductIllustration";

function BomGroupList({
  title,
  badge,
  lines,
  defaultExpanded = true,
  emptyLabel,
  onSelectLine,
  onMovePhase,
  onRemoveLast,
  onAddOne,
}: {
  title: string;
  badge: string;
  lines: BomLineItem[];
  defaultExpanded?: boolean;
  emptyLabel?: string;
  onSelectLine: (line: BomLineItem) => void;
  onMovePhase?: (line: BomLineItem, targetPhase: "phase_1" | "phase_2") => void;
  onRemoveLast: (line: BomLineItem) => void;
  onAddOne: (skuId: string) => void;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  if (lines.length === 0 && !emptyLabel) return null;

  return (
    <div className="rounded-2xl border border-[#D8D2C7]/80 bg-[#F6F3EC] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="cursor-pointer w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#EAE6DD]/45 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[12px] font-semibold text-[#282A27] truncate">
            {title}
          </span>
          <span className="text-[11px] text-[#77766F] tabular-nums shrink-0">
            ({lines.length})
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11.5px] font-medium text-[#34483A] tabular-nums">
            {badge}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#77766F]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#77766F]" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-2 border-t border-[#D8D2C7]/65">
          {lines.length === 0 && emptyLabel ? (
            <div className="py-3 text-[11.5px] text-[#77766F]">
              {emptyLabel}
            </div>
          ) : (
            <div className="divide-y divide-[#E2DACB]/80">
              {lines.map((line) => {
                const item = catalogItemsBySku[line.skuId];
                if (!item) return null;
                const variant = getVariant(item, line.variantId);
                const canTogglePhase =
                  !line.isOwnedPlaceholder &&
                  onMovePhase &&
                  ((line.moduleIds && line.moduleIds.length > 0) ||
                    line.instanceIds.length > 0 ||
                    item.category === "desk_top" ||
                    item.category === "desk_frame");

                return (
                  <div
                    key={line.key}
                    onClick={() => onSelectLine(line)}
                    className="py-3 flex items-start gap-3 cursor-pointer hover:bg-[#EAE6DD]/35 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="w-12 h-10 rounded-lg border border-[#E2DACB] bg-[#EAE6DD]/40 p-1 flex items-center justify-center shrink-0">
                      <ProductIllustration item={item} variant={variant} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[#282A27] truncate">
                            {line.name}
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-[#77766F] flex items-center gap-1.5 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                              style={{ backgroundColor: line.colorHex }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{line.variantLabel}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {line.isOwnedPlaceholder ? (
                            <span className="text-[11px] font-medium text-[#71816E]">
                              Free
                            </span>
                          ) : (
                            <>
                              <div className="text-[13px] font-semibold tabular-nums text-[#282A27]">
                                ${line.subtotalUsd.toLocaleString()}
                              </div>
                              <div className="text-[10px] text-[#77766F] tabular-nums">
                                ${line.unitPriceUsd} × {line.quantity}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <div
                        className="mt-2 flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {canTogglePhase ? (
                          <button
                            type="button"
                            onClick={() =>
                              onMovePhase?.(
                                line,
                                line.buyPhase === "phase_2"
                                  ? "phase_1"
                                  : "phase_2"
                              )
                            }
                            className="cursor-pointer h-6 px-2.5 rounded-full bg-[#EAE6DD]/80 hover:bg-[#E4DED2] text-[10px] font-medium text-[#34483A] whitespace-nowrap transition-colors"
                          >
                            {line.buyPhase === "phase_2"
                              ? "Move to Cart"
                              : "Save for Later"}
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#77766F] tabular-nums">
                            {line.dimensionsCm.w}×{line.dimensionsCm.d}×
                            {line.dimensionsCm.h}cm
                          </span>
                        )}

                        {!line.isBaseStructure && (
                          <div className="inline-flex items-center border border-[#D8D2C7] rounded-full bg-[#EAE6DD]/50">
                            <button
                              type="button"
                              aria-label={`Remove one ${line.name}`}
                              onClick={() => onRemoveLast(line)}
                              className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-1.5 text-[10.5px] font-medium tabular-nums text-[#282A27]">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add one ${line.name}`}
                              onClick={() => onAddOne(line.skuId)}
                              className="cursor-pointer p-1 text-[#77766F] hover:text-[#282A27]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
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
  const placedItems = useDeskStore((s) => s.placedItems);

  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);
  const requestPosterCapture = useDeskStore((s) => s.requestPosterCapture);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const setWallModulePhase = useDeskStore((s) => s.setWallModulePhase);
  const setPlacedItemPhase = useDeskStore((s) => s.setPlacedItemPhase);
  const setDeskPhase = useDeskStore((s) => s.setDeskPhase);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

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

  const handleSelectLine = (line: BomLineItem) => {
    if (line.moduleIds && line.moduleIds[0]) {
      setSelectedTarget({ type: "wall_module", moduleId: line.moduleIds[0] });
    } else if (line.isBaseStructure) {
      const cat = catalogItemsBySku[line.skuId];
      if (cat?.category === "pillar") return;
      setSelectedTarget({
        type: cat?.category === "desk_top" ? "desk_top" : "desk_frame",
      });
    } else if (line.instanceIds[0]) {
      setSelectedTarget({ type: "instance", instanceId: line.instanceIds[0] });
    }
    setBomDrawerOpen(false);
  };

  const handleMovePhase = (
    line: BomLineItem,
    targetPhase: "phase_1" | "phase_2"
  ) => {
    const item = catalogItemsBySku[line.skuId];
    if (line.moduleIds && line.moduleIds.length > 0) {
      setWallModulePhase(line.moduleIds, targetPhase);
    } else if (
      item &&
      (item.category === "desk_top" || item.category === "desk_frame")
    ) {
      setDeskPhase(targetPhase);
    } else if (line.instanceIds.length > 0) {
      setPlacedItemPhase(line.instanceIds, targetPhase);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Review and Buy Drawer"
      data-bom-drawer="true"
      onClick={() => setBomDrawerOpen(false)}
      className="fixed inset-0 z-50 bg-[#1E241F]/22 backdrop-blur-[3px] flex justify-end animate-apple-backdrop"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-none md:max-w-[420px] h-dvh md:h-full bg-[#F6F3EC]/95 backdrop-blur-xl border-0 md:border-l border-[#D8D2C7]/80 shadow-[0_0_50px_rgba(30,36,31,0.14)] rounded-none md:rounded-l-[24px] flex flex-col overflow-hidden animate-apple-drawer"
      >
        {/* Header */}
        <div className="px-5 md:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] md:pt-6 pb-4 border-b border-[#D8D2C7]/75 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#282A27]">
              Review &amp; Buy
            </h2>
            <p className="text-[12px] text-[#77766F] mt-1 tabular-nums">
              {bom.cartQuantity} {bom.cartQuantity === 1 ? "item" : "items"} in
              your kit
              {bom.phase2Lines.length > 0
                ? ` · ${bom.phase2Lines.length} saved for later`
                : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBomDrawerOpen(false)}
            aria-label="Close Review & Buy drawer"
            className="cursor-pointer w-10 h-10 md:w-9 md:h-9 rounded-full bg-[#EAE6DD]/80 hover:bg-[#E4DED2] text-[#77766F] hover:text-[#282A27] inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ios-scroll editorial-scroll px-4 md:px-5 py-4 space-y-3">
          {/* Hardware Included Guarantee */}
          <div className="rounded-2xl border border-[#34483A]/25 bg-[#34483A]/8 px-4 py-3 flex items-center gap-2.5 text-[12px] font-medium text-[#34483A]">
            <span className="w-5 h-5 rounded-full bg-[#34483A] text-[#F6F3EC] flex items-center justify-center shrink-0">
              <Check className="w-3 h-3" aria-hidden="true" />
            </span>
            <span>All pillars, frames &amp; mounting hardware included</span>
          </div>

          <BomGroupList
            title="Buy Now"
            badge={`$${bom.phase1TotalUsd.toLocaleString()}`}
            lines={bom.phase1Lines}
            defaultExpanded
            emptyLabel="Add furniture or a desk to start your kit."
            onSelectLine={handleSelectLine}
            onMovePhase={handleMovePhase}
            onRemoveLast={(line) => {
              const lastId = line.instanceIds[line.instanceIds.length - 1];
              if (lastId) removePlacedItem(lastId);
            }}
            onAddOne={(skuId) => quickAddPlacedItem(skuId)}
          />

          <BomGroupList
            title="Saved for Later"
            badge={`$${bom.phase2TotalUsd.toLocaleString()}`}
            lines={bom.phase2Lines}
            defaultExpanded
            onSelectLine={handleSelectLine}
            onMovePhase={handleMovePhase}
            onRemoveLast={(line) => {
              const lastId = line.instanceIds[line.instanceIds.length - 1];
              if (lastId) removePlacedItem(lastId);
            }}
            onAddOne={(skuId) => quickAddPlacedItem(skuId)}
          />

          {bom.lifePropLines.length > 0 && (
            <BomGroupList
              title="Decor · Free"
              badge="$0 Reference"
              lines={bom.lifePropLines}
              defaultExpanded={false}
              onSelectLine={handleSelectLine}
              onRemoveLast={(line) => {
                const lastId = line.instanceIds[line.instanceIds.length - 1];
                if (lastId) removePlacedItem(lastId);
              }}
              onAddOne={(skuId) => quickAddPlacedItem(skuId)}
            />
          )}
        </div>

        {/* Footer Totals & Shopify Checkout */}
        <div className="shrink-0 px-5 md:px-6 pt-4 md:pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-5 border-t border-[#D8D2C7]/75 bg-[#EAE6DD]/55 space-y-2.5 md:space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[12px] font-medium text-[#282A27]">
                Subtotal (USD)
              </div>
              <div className="text-[11px] text-[#77766F] tabular-nums mt-0.5">
                Or 4 interest-free payments of $
                {Math.max(0, Math.ceil(bom.phase1TotalUsd / 4)).toLocaleString()}
              </div>
              {bom.phase2TotalUsd > 0 && (
                <div className="mt-1 text-[10.5px] text-[#71816E] tabular-nums inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  <span>
                    +${bom.phase2TotalUsd.toLocaleString()} saved for later
                  </span>
                </div>
              )}
            </div>
            <span className="text-[28px] font-semibold leading-none tabular-nums text-[#282A27]">
              ${bom.phase1TotalUsd.toLocaleString()}
            </span>
          </div>

          <a
            href={bom.shopifyCartUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-shopify-cart-link="true"
            aria-disabled={bom.phase1Lines.length === 0}
            className={`w-full h-12 px-5 rounded-full text-[13.5px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 apple-ease active:scale-[0.985] ${
              bom.phase1Lines.length === 0
                ? "bg-[#77766F]/40 text-[#F6F3EC] pointer-events-none"
                : "bg-[#34483A] text-[#F6F3EC] hover:bg-[#2A3B2F] shadow-[0_8px_22px_rgba(52,72,58,0.26)]"
            }`}
          >
            <ShoppingBag
              className="w-4 h-4 text-[#D4C1A5] shrink-0"
              aria-hidden="true"
            />
            <span>Add to Cart · ${bom.phase1TotalUsd.toLocaleString()}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </a>

          <button
            type="button"
            onClick={() => {
              setBomDrawerOpen(false);
              requestPosterCapture();
            }}
            className="cursor-pointer w-full h-10 px-4 rounded-full border border-[#D8D2C7] bg-[#F6F3EC]/85 hover:bg-[#F6F3EC] text-[12px] font-medium text-[#282A27] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 text-[#34483A]" />
            <span>Save &amp; Share Setup</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
