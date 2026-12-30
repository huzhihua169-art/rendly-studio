"use client";

import React, { useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Check, Copy, Download, Link2, Mail, X } from "lucide-react";
import {
  catalogData,
  catalogItemsBySku,
  getRoomPreset,
  getVariant,
} from "@/lib/catalog";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { submitLead } from "@/lib/leads";
import { formatLength } from "@/lib/units";
import { computeBomSummary, useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { ProductIllustration } from "@/components/ProductIllustration";

function PosterArrow() {
  return (
    <svg
      width="44"
      height="16"
      viewBox="0 0 44 16"
      className="text-[#5C5348] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M 8 1 C 18 3, 25 8, 28 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M 24 11.5 L 28.3 14.8 L 30.6 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PosterModal() {
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const placedItems = useDeskStore((s) => s.placedItems);
  const posterSnapshotDataUrl = useDeskStore((s) => s.posterSnapshotDataUrl);
  const leadEmail = useDeskStore((s) => s.leadEmail);
  const unit = useLocaleStore((s) => s.unit);

  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const getShareConfigToken = useDeskStore((s) => s.getShareConfigToken);
  const setLeadEmail = useDeskStore((s) => s.setLeadEmail);

  const posterRef = useRef<HTMLDivElement>(null);
  const [exportStatus, setExportStatus] = useState<
    "idle" | "exporting" | "done" | "error"
  >("idle");
  const [copiedLink, setCopiedLink] = useState(false);
  const [emailInput, setEmailInput] = useState(leadEmail);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  const shareUrl = useMemo(() => {
    if (!posterModalOpen) return "";
    const token = getShareConfigToken();
    if (typeof window === "undefined") return `/studio?cfg=${token}`;
    return `${window.location.origin}/studio?cfg=${token}`;
  }, [posterModalOpen, getShareConfigToken]);

  if (!posterModalOpen) return null;

  const setupMeta =
    ROOM_SETUPS.find((s) => s.id === roomSetupId) ?? ROOM_SETUPS[0];
  const preset = getRoomPreset(roomPresetId);
  const wallHex = customWallHex ?? preset.wallHex;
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

  const handleCopyShareLink = async () => {
    const token = getShareConfigToken();
    const nextUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}?cfg=${token}`
        : `?cfg=${token}`;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `?cfg=${token}`);
    }
    try {
      await navigator.clipboard.writeText(nextUrl);
    } catch {
      // Clipboard fallback in non-HTTPS contexts still updates URL bar
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    const result = await submitLead({
      email: trimmed,
      source: "studio",
      intent: "save_email_design",
      configUrl: shareUrl,
      estimatedTotal: bom.phase1TotalUsd,
      unit,
      presetId: roomSetupId,
    });
    if (!result.ok) {
      setEmailNotice(result.error ?? "Enter a valid email address first.");
      return;
    }
    setLeadEmail(trimmed);
    setEmailNotice("Saved with your permanent layout link.");
  };

  const handleDownloadPng = async () => {
    if (!posterRef.current) return;
    try {
      setExportStatus("exporting");
      if (typeof document !== "undefined" && "fonts" in document) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 80));

      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#F5F2EB",
      });

      const link = document.createElement("a");
      link.download = `rendly-${roomSetupId}-${wallWidthCm}cm.png`;
      link.href = dataUrl;
      link.click();

      setExportStatus("done");
      setTimeout(() => setExportStatus("idle"), 2400);
    } catch {
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 2800);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save and Share Setup"
      onClick={() => setPosterModalOpen(false)}
      className="ios-scroll fixed inset-0 z-50 bg-[#24211E]/45 backdrop-blur-sm flex items-start sm:items-center justify-center overflow-y-auto overscroll-contain touch-pan-y p-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-[880px] max-h-[92dvh] rounded-[12px] border border-[#D8D2C7] bg-[#FAF8F4] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Toolbar */}
        <div className="px-6 py-3.5 border-b border-[#D8D2C7] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold leading-tight text-[#282A27]">
              Save &amp; Share Setup
            </h2>
            <p className="text-[11.5px] text-[#77766F]">
              Copy a permanent layout URL, save your wishlist, or export your studio moodboard.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              data-copy-share-link="true"
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D8D2C7] bg-[#F5F2EB] text-[#282A27] text-[12px] font-medium hover:border-[#2F3E30] transition-colors"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-[#2F3E30]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLink ? "Share Link Copied" : "Copy Share Link"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exportStatus === "exporting"}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#2F3E30] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#233024] disabled:opacity-60 transition-colors"
            >
              {exportStatus === "done" ? (
                <Check className="w-3.5 h-3.5 text-[#D4C1A5]" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {exportStatus === "exporting"
                ? "Rendering Hi-Res PNG…"
                : exportStatus === "done"
                  ? "PNG Downloaded"
                  : exportStatus === "error"
                    ? "Export failed — retry"
                    : "Download PNG"}
            </button>

            <button
              type="button"
              onClick={() => setPosterModalOpen(false)}
              aria-label="Close save and share dialog"
              className="cursor-pointer p-2 rounded-[8px] border border-[#D8D2C7] bg-[#F5F2EB] text-[#77766F] hover:text-[#282A27]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Share URL & Lead Capture Row */}
        <div className="px-6 py-3 border-b border-[#D8D2C7] bg-[#F5F2EB]/45 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-[8px] border border-[#D8D2C7] bg-[#FAF8F4] px-2.5 py-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#2F3E30] shrink-0" />
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Shareable configuration URL"
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-[#282A27] focus:outline-none"
            />
          </div>

          <form onSubmit={handleLeadSubmit} className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-1.5 rounded-[8px] border border-[#D8D2C7] bg-[#FAF8F4] px-2.5 py-1.5">
              <Mail className="w-3.5 h-3.5 text-[#77766F] shrink-0" />
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Email your room setup & shopping list..."
                className="flex-1 min-w-0 bg-transparent text-[11.5px] text-[#282A27] placeholder:text-[#77766F] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="cursor-pointer shrink-0 px-3 py-1.5 rounded-[8px] bg-[#282A27] text-[#FAF8F4] text-[11px] font-medium hover:bg-[#2F3E30] transition-colors"
            >
              Save Setup
            </button>
          </form>
          {emailNotice && (
            <div className="md:col-span-2 text-[10.5px] text-[#2F3E30]">
              {emailNotice}
            </div>
          )}
        </div>

        {/* Scrollable Sheet Preview */}
        <div className="flex-1 overflow-y-auto editorial-scroll p-5 bg-[#EAE3D5]/70">
          <div
            ref={posterRef}
            className="w-[760px] max-w-full mx-auto rounded-xl border border-[#DFD7C8] paper-grain p-7 text-[#24211E]"
          >
            {/* Sheet Header */}
            <div className="pb-4 border-b border-[#E2DACB] flex items-end justify-between gap-4">
              <div>
                <div className="text-[10px] tracking-[0.22em] uppercase text-[#7A746C]">
                  Rendly Studio Archive · {setupMeta.name}
                </div>
                <h3 className="font-editorial text-[28px] leading-tight mt-1">
                  Modular Space Moodboard
                </h3>
              </div>

              <div className="text-right">
                <div className="font-handwriting text-[20px] leading-none text-[#6E4B35] tabular-nums">
                  {formatLength(wallWidthCm, unit, { compact: true })}×{formatLength(ceilingHeightCm, unit, { compact: true })} Wall
                </div>
                <div className="mt-1 text-[10.5px] tracking-[0.12em] uppercase text-[#7A746C] tabular-nums">
                  {hasDesk ? `$0 REF DESK ${formatLength(deskLength, unit, { compact: true })} · ` : "WALL SYSTEM · "}
                  ${bom.phase1TotalUsd.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Material & Room Swatches */}
            <div className="py-4 border-b border-[#E2DACB] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
                  Material &amp; Room Swatches
                </span>
                <div className="flex items-center gap-1.5">
                  {catalogData.roomSpec.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full border border-[#DFD6C7] bg-[#FBF8F2] text-[9.5px] text-[#5B544C]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  {
                    label: customWallHex ? "Wall · Photo Sample" : `Wall · ${preset.name}`,
                    hex: wallHex,
                  },
                  { label: "Floor Reference", hex: preset.floorHex },
                  {
                    label:
                      deskTopVariantId === "walnut"
                        ? "Wood · American Walnut"
                        : deskTopVariantId === "birch"
                          ? "Wood · Birch Marine Ply"
                          : "Wood · Nordic Light Oak",
                    hex:
                      deskTopVariantId === "walnut"
                        ? "#805536"
                        : deskTopVariantId === "birch"
                          ? "#D4C1A5"
                          : "#C7A47C",
                  },
                  {
                    label:
                      deskFrameVariantId === "matte_black"
                        ? "Metal · Matte Black"
                        : "Metal · Brushed Silver",
                    hex:
                      deskFrameVariantId === "matte_black"
                        ? "#1F1F1F"
                        : "#C9CDD1",
                  },
                ].map((sw) => (
                  <div
                    key={sw.label}
                    className="rounded-lg border border-[#E2DACB] bg-[#FBF8F2] p-2"
                  >
                    <div
                      className="h-9 rounded border border-black/10"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span className="text-[10.5px] font-medium truncate">
                        {sw.label}
                      </span>
                      <span className="font-mono text-[9px] text-[#7A746C] uppercase shrink-0">
                        {sw.hex}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3D Studio Snapshot */}
            {posterSnapshotDataUrl && (
              <div className="pt-4">
                <div className="rounded-lg overflow-hidden border border-[#DFD7C8] bg-[#EFE9DE] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterSnapshotDataUrl}
                    alt="Rendly 3D studio configuration preview"
                    className="w-full h-[260px] object-cover"
                  />
                  <div className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded-full bg-[#24211E]/75 text-[#FBF8F2] text-[10px] tracking-[0.12em] uppercase">
                    Live 3D Render ·{" "}
                    {hasDesk ? `${deskLength}cm Desk + ` : ""}
                    {wallBays.map((b) => `${b.widthCm}cm`).join(" + ") || "Custom Wall"}
                  </div>
                </div>
              </div>
            )}

            {/* Component Spec Collage */}
            <div className="py-5">
              <div className="rounded-lg border border-[#E6DFD1] bg-[#FBF8F2]/80 p-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-6">
                  {bom.lines.map((line, index) => {
                    const item = catalogItemsBySku[line.skuId];
                    if (!item) return null;
                    const variant = getVariant(item, line.variantId);
                    return (
                      <div
                        key={line.key}
                        className="flex flex-col items-center text-center"
                      >
                        <span className="font-handwriting text-[15.5px] leading-none text-[#3C352E]">
                          {item.editorialLabel}
                        </span>
                        <PosterArrow />

                        <div className="relative w-full h-24 flex items-center justify-center px-3 my-1">
                          <div
                            className={`w-32 h-20 flex items-center justify-center ${
                              line.buyPhase === "phase_2" ? "opacity-55" : ""
                            }`}
                          >
                            <ProductIllustration
                              item={item}
                              variant={variant}
                              showDimensionRuler={item.category === "desk_top"}
                            />
                          </div>
                          <span className="absolute top-0 left-1 font-mono text-[9px] px-1 py-0.5 rounded bg-[#F6F1E7] border border-[#DFD6C7] text-[#5E564C]">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          {line.quantity > 1 && (
                            <span className="absolute top-0 right-1 font-mono text-[9px] px-1.5 py-0.5 rounded bg-[#24211E] text-[#FBF8F2]">
                              ×{line.quantity}
                            </span>
                          )}
                          {line.buyPhase === "phase_2" && (
                            <span className="absolute bottom-0 left-1 text-[8.5px] px-1.5 py-0.5 rounded bg-[#4A5D4B]/20 text-[#2F3E30]">
                              Saved for Later
                            </span>
                          )}
                          {line.isOwnedPlaceholder && (
                            <span className="absolute bottom-0 right-1 text-[9px] px-1.5 py-0.5 rounded bg-[#EAE2D3] text-[#4A5D4B]">
                              Free Prop
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-medium text-[#24211E]">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-[#7A746C] mt-0.5 tabular-nums">
                          {line.variantLabel} ·{" "}
                          {line.isOwnedPlaceholder
                            ? "$0 Free"
                            : `$${line.subtotalUsd}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Summary */}
            <div className="pt-3.5 border-t border-[#E2DACB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A746C]">
              <span>
                Rendly Studio — Modular Space Sandbox · Design → Build → Buy
              </span>
              <span className="font-editorial text-[16px] text-[#24211E] tabular-nums">
                Buy Now: ${bom.phase1TotalUsd.toLocaleString()} USD
                {bom.phase2TotalUsd > 0
                  ? ` · Saved for Later: $${bom.phase2TotalUsd.toLocaleString()}`
                  : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
