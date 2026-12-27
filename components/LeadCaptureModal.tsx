"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, Link2, Mail, X } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { formatLength, formatMonthlyUsd } from "@/lib/units";
import { computeBomSummary, useDeskStore } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";

export function LeadCaptureModal() {
  const intent = useDeskStore((s) => s.leadModalIntent);
  const setLeadModalIntent = useDeskStore((s) => s.setLeadModalIntent);
  const leadEmail = useDeskStore((s) => s.leadEmail);
  const setLeadEmail = useDeskStore((s) => s.setLeadEmail);
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const placedItems = useDeskStore((s) => s.placedItems);
  const getShareConfigToken = useDeskStore((s) => s.getShareConfigToken);

  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).studio.leadModal;

  const [emailInput, setEmailInput] = useState(leadEmail);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    if (!intent) return "";
    const token = getShareConfigToken();
    if (typeof window === "undefined") return `/studio?cfg=${token}`;
    return `${window.location.origin}/studio?cfg=${token}`;
  }, [intent, getShareConfigToken]);

  if (!intent) return null;

  const isReserve = intent === "reserve_first_batch";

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

  const totalWidthCm = Math.max(
    wallBays.reduce((sum, b) => sum + b.widthCm, 0),
    0
  );
  const totalHeightCm =
    wallBays.length > 0
      ? mountMode === "floor_tension"
        ? ceilingHeightCm
        : pillarHeightCm
      : 0;
  const totalDepthCm = 30;
  const dimensionsLabel = `${formatLength(totalWidthCm, unit, { compact: true })} W × ${formatLength(totalHeightCm, unit, { compact: true })} H × ${formatLength(totalDepthCm, unit, { compact: true })} D`;
  const monthlyUsd = formatMonthlyUsd(bom.phase1TotalUsd);

  const closeModal = () => {
    setStatus("idle");
    setErrorMsg(null);
    setCopied(false);
    setLeadModalIntent(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setStatus("error");
      setErrorMsg(t.invalidEmail);
      return;
    }

    setStatus("submitting");
    setErrorMsg(null);
    setLeadEmail(trimmed);

    const payload = {
      email: trimmed,
      intent,
      presetId: roomSetupId,
      totalUsd: bom.phase1TotalUsd,
      monthlyUsd,
      dimensionsLabel,
      unit,
      locale,
      cfgUrl: shareUrl,
      shopifyCartUrl: bom.shopifyCartUrl,
      savedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
    } catch {
      // Fallback: still record locally so user never loses their saved layout link
    }

    try {
      const prev = JSON.parse(localStorage.getItem("rendly-leads-v1") || "[]");
      prev.push(payload);
      localStorage.setItem("rendly-leads-v1", JSON.stringify(prev));
    } catch {
      // ignore storage quota errors
    }

    if (typeof window !== "undefined") {
      const token = getShareConfigToken();
      window.history.replaceState(null, "", `/studio?cfg=${token}`);
    }
    setStatus("success");
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore clipboard errors in restricted browsers
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isReserve ? t.reserveTitle : t.emailTitle}
      data-lead-modal={intent}
      onClick={closeModal}
      className="fixed inset-0 z-[60] bg-[#1E241F]/35 backdrop-blur-sm flex items-center justify-center p-4 animate-apple-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-[24px] border border-[#D8D2C7] bg-[#F6F3EC] p-6 md:p-7 shadow-[0_24px_60px_rgba(30,36,31,0.22)] animate-apple-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-[#282A27]">
              {status === "success"
                ? isReserve
                  ? t.successReserveTitle
                  : t.successEmailTitle
                : isReserve
                  ? t.reserveTitle
                  : t.emailTitle}
            </h2>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-[#5B5A53]">
              {status === "success"
                ? t.successBody
                : isReserve
                  ? t.reserveSub
                  : t.emailSub}
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close"
            className="cursor-pointer w-8 h-8 rounded-full bg-[#EAE6DD] hover:bg-[#E4DED2] text-[#77766F] hover:text-[#282A27] inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary pill */}
        <div className="mt-4 rounded-2xl border border-[#D8D2C7]/80 bg-[#EAE6DD]/60 px-4 py-3 flex items-center justify-between gap-2 text-[12px] tabular-nums">
          <span className="text-[#5B5A53] truncate">{dimensionsLabel}</span>
          <span className="font-semibold text-[#34483A] shrink-0">
            ${bom.phase1TotalUsd.toLocaleString()} · ${monthlyUsd}/mo
          </span>
        </div>

        {status === "success" ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 rounded-full border border-[#D8D2C7] bg-[#EAE6DD]/45 px-3.5 py-2">
              <Link2 className="w-3.5 h-3.5 text-[#34483A] shrink-0" />
              <input
                type="text"
                readOnly
                value={shareUrl}
                onClick={(e) => (e.target as HTMLInputElement).select()}
                aria-label="Permanent 3D configuration link"
                className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-[#282A27] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="cursor-pointer inline-flex items-center gap-1 rounded-full bg-[#F6F3EC] border border-[#D8D2C7] px-2.5 py-1 text-[11px] font-medium text-[#282A27] hover:border-[#34483A]"
              >
                {copied ? <Check className="w-3 h-3 text-[#34483A]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? t.copied : t.copyLink}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="cursor-pointer w-full h-11 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] text-[#F6F3EC] text-[13.5px] font-medium transition-colors"
            >
              {t.done}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label
                htmlFor="rendly-lead-email"
                className="block text-[11.5px] font-medium text-[#282A27] mb-1.5"
              >
                {t.emailLabel}
              </label>
              <div className="flex items-center gap-2 h-11 rounded-full border border-[#D8D2C7] bg-[#FFFFFF]/70 px-4 focus-within:border-[#34483A]">
                <Mail className="w-4 h-4 text-[#77766F] shrink-0" />
                <input
                  id="rendly-lead-email"
                  type="email"
                  autoFocus
                  required
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (status === "error") setStatus("idle");
                  }}
                  placeholder={t.emailPlaceholder}
                  className="flex-1 bg-transparent text-[13.5px] text-[#282A27] placeholder:text-[#77766F] focus:outline-none"
                />
              </div>
              {status === "error" && errorMsg && (
                <p className="mt-1.5 text-[11.5px] text-[#A43B2C]">{errorMsg}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={status === "submitting"}
              data-lead-submit="true"
              className="cursor-pointer w-full h-11 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] disabled:opacity-60 text-[#F6F3EC] text-[13.5px] font-medium shadow-[0_8px_20px_rgba(52,72,58,0.22)] transition-all active:scale-[0.985]"
            >
              {status === "submitting"
                ? t.submitting
                : isReserve
                  ? t.submitReserve
                  : t.submitEmail}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
