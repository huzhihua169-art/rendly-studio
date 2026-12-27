"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";
import { getCopy } from "@/lib/i18n";
import { useLocaleStore } from "@/store/useLocaleStore";

export function MarketingFooter() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).footer;
  const nav = getCopy(locale).nav;

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setStatus("error");
      setMsg(t.invalidEmail);
      return;
    }
    setStatus("submitting");
    setMsg(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          intent: "footer_newsletter",
          unit,
          locale,
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      const prev = JSON.parse(localStorage.getItem("rendly-leads-v1") || "[]");
      prev.push({ email: trimmed, intent: "footer_newsletter", savedAt: new Date().toISOString() });
      localStorage.setItem("rendly-leads-v1", JSON.stringify(prev));
      setStatus("done");
      setMsg(t.subscribed);
      setEmail("");
    } catch {
      const prev = JSON.parse(localStorage.getItem("rendly-leads-v1") || "[]");
      prev.push({ email: trimmed, intent: "footer_newsletter", savedAt: new Date().toISOString(), offline: true });
      localStorage.setItem("rendly-leads-v1", JSON.stringify(prev));
      setStatus("done");
      setMsg(t.subscribed);
      setEmail("");
    }
  };

  return (
    <footer className="border-t border-[#D8D2C7] bg-[#F6F3EC]">
      <div className="mx-auto max-w-[1240px] px-5 py-16 md:px-10 md:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex text-[#282A27]" aria-label="rendly home">
              <RendlyLogo className="h-[24px]" />
            </Link>
            <p className="max-w-[360px] text-[13.5px] leading-[1.62] text-[#5B5A53]">
              {t.tagline}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-[11px] font-semibold tracking-[0.1em] uppercase text-[#77766F]">
              {t.linksTitle}
            </div>
            <ul className="space-y-2 text-[13.5px] font-medium text-[#282A27]">
              <li>
                <a href="#setups" className="hover:text-[#34483A] transition-colors">
                  {nav.setups}
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#34483A] transition-colors">
                  {nav.howItWorks}
                </a>
              </li>
              <li>
                <Link href="/studio" className="hover:text-[#34483A] transition-colors">
                  {nav.studio}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 space-y-3">
            <div className="text-[15px] font-semibold text-[#282A27]">
              {t.newsletterTitle}
            </div>
            <p className="text-[13px] text-[#77766F]">{t.newsletterSubtitle}</p>
            <form onSubmit={handleSubscribe} className="flex flex-col lg:flex-row gap-2.5 pt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "error") setStatus("idle");
                }}
                placeholder={t.emailPlaceholder}
                aria-label={t.emailPlaceholder}
                className="flex-1 min-w-0 h-11 rounded-full border border-[#D8D2C7] bg-[#EAE6DD]/65 px-5 text-[13.5px] text-[#282A27] placeholder:text-[#77766F] focus:outline-none focus:border-[#34483A]"
              />
              <button
                type="submit"
                disabled={status === "submitting"}
                className="cursor-pointer h-11 px-6 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] disabled:opacity-60 text-[#F6F3EC] text-[13px] font-medium whitespace-nowrap transition-colors"
              >
                {t.subscribeCta}
              </button>
            </form>
            {msg && (
              <p
                className={`text-[12px] inline-flex items-center gap-1.5 ${
                  status === "error" ? "text-[#A43B2C]" : "text-[#34483A]"
                }`}
              >
                {status === "done" && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{msg}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-[#D8D2C7]/75 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#77766F]">
          <span>{t.copyright}</span>
          <span>{t.usdNote}</span>
        </div>
      </div>
    </footer>
  );
}
