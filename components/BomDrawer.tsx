"use client";

import React from "react";
import {
  Check,
  ExternalLink,
  Layers,
  Minus,
  Plus,
  ReceiptText,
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
  emptyLabel,
  onSelectLine,
  onMovePhase,
  onRemoveLast,
  onAddOne,
}: {
  title: string;
  badge: string;
  lines: BomLineItem[];
  emptyLabel?: string;
  onSelectLine: (line: BomLineItem) => void;
  onMovePhase?: (line: BomLineItem, targetPhase: "phase_1" | "phase_2") => void;
  onRemoveLast: (line: BomLineItem) => void;
  onAddOne: (skuId: string) => void;
}) {
  if (lines.length === 0 && !emptyLabel) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between pt-2 pb-1 border-b border-[#D8D2C7]">
        <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#282A27]">
          {title}
        </span>
        <span className="text-[10.5px] text-[#77766F] tabular-nums">
          {badge}
        </span>
      </div>

      {lines.length === 0 && emptyLabel ? (
        <div className="py-3 text-[11.5px] text-[#77766F]">{emptyLabel}</div>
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
                className="py-3 flex items-start gap-3 cursor-pointer hover:bg-[#F6F1E7]/50 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="w-12 h-10 rounded-md border border-[#E2DACB] bg-[#F6F1E7] p-1 flex items-center justify-center shrink-0">
                  <ProductIllustration item={item} variant={variant} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {(line.buyPhase === "phase_2" || line.isOwnedPlaceholder) && (
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {line.buyPhase === "phase_2" && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#71816E]/18 text-[#34483A] font-medium">
                              Saved for Later
                            </span>
                          )}
                          {line.isOwnedPlaceholder && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#E4DED2] text-[#71816E] font-medium">
                              Free Prop
                            </span>
                          )}
                        </div>
                      )}
                      <div className="text-[12.5px] font-medium text-[#24211E] truncate">
                        {line.name}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {line.isOwnedPlaceholder ? (
                        <span className="text-[11px] font-medium text-[#71816E]">
                          $0 · Free
                        </span>
                      ) : (
                        <>
                          <div className="text-[13px] font-medium tabular-nums text-[#24211E]">
                            ${line.subtotalUsd.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-[#7A746C] tabular-nums">
                            ${line.unitPriceUsd} × {line.quantity}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="text-[10.5px] text-[#7A746C] flex items-center gap-1.5 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: line.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{line.variantLabel}</span>
                      <span>·</span>
                      <span className="tabular-nums shrink-0">
                        {line.dimensionsCm.w}×{line.dimensionsCm.d}×
                        {line.dimensionsCm.h}cm
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canTogglePhase && (
                        <button
                          type="button"
                          onClick={() =>
                            onMovePhase?.(
                              line,
                              line.buyPhase === "phase_2" ? "phase_1" : "phase_2"
                            )
                          }
                          className="cursor-pointer px-2 py-0.5 rounded-[5px] border border-[#D8CEBE] bg-[#F6F1E7] text-[9.5px] text-[#34483A] hover:border-[#34483A]"
                        >
                          {line.buyPhase === "phase_2"
                            ? "Move to Cart"
                            : "Save for Later"}
                        </button>
                      )}

                      {!line.isBaseStructure && (
                        <div className="inline-flex items-center border border-[#D8CEBE] rounded-full bg-[#F6F1E7]">
                          <button
                            type="button"
                            aria-label={`Remove one ${line.name}`}
                            onClick={() => onRemoveLast(line)}
                            className="cursor-pointer p-1 text-[#7A746C] hover:text-[#24211E]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-1.5 text-[10.5px] font-medium tabular-nums text-[#24211E]">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one ${line.name}`}
                            onClick={() => onAddOne(line.skuId)}
                            className="cursor-pointer p-1 text-[#7A746C] hover:text-[#24211E]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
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
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const quickAddPlacedItem = useDeskStore((s) => s.quickAddPlacedItem);
  const removePlacedItem = useDeskStore((s) => s.removePlacedItem);
  const setWallModulePhase = useDeskStore((s) => s.setWallModulePhase);
  const setPlacedItemPhase = useDeskStore((s) => s.setPlacedItemPhase);
  const setDeskPhase = useDeskStore((s) => s.setDeskPhase);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setActiveStep = useDeskStore((s) => s.setActiveStep);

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
      if (cat?.category === "pillar") {
        // Uprights are system-managed; jump to Mounting options in Customize step
        setBomDrawerOpen(false);
        setActiveStep(2);
        return;
      }
      setSelectedTarget({
        type: cat?.category === "desk_top" ? "desk_top" : "desk_frame",
      });
    } else if (line.instanceIds[0]) {
      setSelectedTarget({ type: "instance", instanceId: line.instanceIds[0] });
    }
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
      aria-label="Your Shopping Cart Drawer"
      onClick={() => setBomDrawerOpen(false)}
      className="fixed inset-0 z-50 bg-[#24211E]/25 backdrop-blur-[2px] flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[410px] h-full bg-[#F6F3EC] border-l border-[#D8D2C7] shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#D8D2C7] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#77766F]">
              <ReceiptText className="w-3 h-3" aria-hidden="true" />
              Setup Summary &amp; Cart
            </div>
            <h2 className="font-editorial text-[20px] font-semibold leading-tight text-[#282A27] mt-1">
              Your Cart
            </h2>
            <p className="text-[11.5px] text-[#77766F] mt-0.5 tabular-nums">
              {bom.cartQuantity} buy-now{" "}
              {bom.cartQuantity === 1 ? "item" : "items"}
              {bom.phase2Lines.length > 0
                ? ` · ${bom.phase2Lines.length} saved for later`
                : ""}
              {bom.lifePropLines.length > 0
                ? ` · ${bom.lifePropLines.length} free decor props`
                : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBomDrawerOpen(false)}
            aria-label="Close Cart Drawer"
            className="cursor-pointer p-1.5 rounded-[7px] border border-[#D8D2C7] bg-[#EAE6DD] text-[#77766F] hover:text-[#282A27]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Cart Lines */}
        <div className="flex-1 overflow-y-auto editorial-scroll px-6 py-3 space-y-4">
          <BomGroupList
            title="Buy Now"
            badge={`$${bom.phase1TotalUsd.toLocaleString()} USD`}
            lines={bom.phase1Lines}
            emptyLabel="Your Buy Now list is currently empty."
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
            badge={`$${bom.phase2TotalUsd.toLocaleString()} USD`}
            lines={bom.phase2Lines}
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
              title="Decor · Free (Owned)"
              badge="Included at $0"
              lines={bom.lifePropLines}
              onSelectLine={handleSelectLine}
              onRemoveLast={(line) => {
                const lastId = line.instanceIds[line.instanceIds.length - 1];
                if (lastId) removePlacedItem(lastId);
              }}
              onAddOne={(skuId) => quickAddPlacedItem(skuId)}
            />
          )}
        </div>

        {/* Totals + Shopify Cart Permalink Checkout + Save & Share */}
        <div className="px-6 py-4 border-t border-[#D8D2C7] bg-[#EAE6DD]/75 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#34483A]">
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All pillars, frames &amp; mounting hardware included</span>
          </div>
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[11px] font-medium text-[#282A27]">
                Cart Subtotal (USD)
              </div>
              {bom.phase2TotalUsd > 0 && (
                <div className="text-[10px] text-[#71816E] tabular-nums inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  <span>
                    +${bom.phase2TotalUsd.toLocaleString()} saved for later (Full
                    build ${bom.totalPriceUsd.toLocaleString()})
                  </span>
                </div>
              )}
            </div>
            <span className="font-editorial text-[24px] font-semibold leading-none tabular-nums text-[#282A27]">
              ${bom.phase1TotalUsd.toLocaleString()}
            </span>
          </div>

          <a
            href={bom.shopifyCartUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-shopify-cart-link="true"
            aria-disabled={bom.phase1Lines.length === 0}
            className={`w-full py-2.5 px-4 rounded-[8px] text-[12.5px] font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              bom.phase1Lines.length === 0
                ? "bg-[#77766F]/40 text-[#F6F3EC] pointer-events-none"
                : "bg-[#34483A] text-[#F6F3EC] hover:bg-[#2A3B2F] shadow-xs"
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-[#D4C1A5]" aria-hidden="true" />
            <span>
              Add to Cart · ${bom.phase1TotalUsd.toLocaleString()}
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          </a>

          <div className="flex items-center justify-between gap-2 text-[10px] text-[#77766F]">
            <span className="tabular-nums">
              Or 4 interest-free payments of $
              {Math.max(0, Math.ceil(bom.phase1TotalUsd / 4)).toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => {
                setBomDrawerOpen(false);
                setPosterModalOpen(true);
              }}
              className="cursor-pointer inline-flex items-center gap-1 text-[#34483A] font-medium hover:underline"
            >
              <Share2 className="w-3 h-3" />
              <span>Save &amp; Share Setup</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
