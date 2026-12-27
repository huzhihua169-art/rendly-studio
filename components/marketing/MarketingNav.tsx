"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";
import { getCopy } from "@/lib/i18n";
import { useLocaleStore } from "@/store/useLocaleStore";

export function MarketingNav() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const setUnit = useLocaleStore((s) => s.setUnit);
  const t = getCopy(locale).nav;
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D8D2C7]/75 bg-[#EAE6DD]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5 md:px-10">
        {/* Left: Clean lowercase rendly wordmark */}
        <Link
          href="/"
          className="inline-flex items-center text-[#282A27] transition-opacity hover:opacity-80 shrink-0"
          aria-label="rendly home"
        >
          <RendlyLogo className="h-[22px] md:h-[24px]" />
        </Link>

        {/* Center: Minimal nav links (desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-[13.5px] font-medium text-[#5A5952]"
        >
          <a
            href="#setups"
            className="transition-colors hover:text-[#282A27]"
          >
            {t.setups}
          </a>
          <a
            href="#how-it-works"
            className="transition-colors hover:text-[#282A27]"
          >
            {t.howItWorks}
          </a>
          <Link
            href="/studio"
            className="transition-colors hover:text-[#282A27]"
          >
            {t.studio}
          </Link>
        </nav>

        {/* Right: Language + Unit toggles + Primary CTA */}
        <div className="flex items-center gap-2 md:gap-2.5 shrink-0">
          {/* Unit toggle (in | cm) */}
          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex items-center rounded-full border border-[#D8D2C7] bg-[#F6F3EC] p-0.5 text-[11px] font-medium tabular-nums"
          >
            {(["in", "cm"] as const).map((u) => (
              <button
                key={u}
                type="button"
                data-unit-toggle={u}
                aria-pressed={unit === u}
                onClick={() => setUnit(u)}
                className={`cursor-pointer h-6 px-2.5 rounded-full transition-colors ${
                  unit === u
                    ? "bg-[#282A27] text-[#F6F3EC]"
                    : "text-[#77766F] hover:text-[#282A27]"
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Language toggle (EN | 中文) */}
          <div
            role="group"
            aria-label="Language"
            className="hidden sm:inline-flex items-center rounded-full border border-[#D8D2C7] bg-[#F6F3EC] p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              data-locale-toggle="en"
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
              className={`cursor-pointer h-6 px-2.5 rounded-full transition-colors ${
                locale === "en"
                  ? "bg-[#282A27] text-[#F6F3EC]"
                  : "text-[#77766F] hover:text-[#282A27]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              data-locale-toggle="zh"
              aria-pressed={locale === "zh"}
              onClick={() => setLocale("zh")}
              className={`cursor-pointer h-6 px-2.5 rounded-full transition-colors ${
                locale === "zh"
                  ? "bg-[#282A27] text-[#F6F3EC]"
                  : "text-[#77766F] hover:text-[#282A27]"
              }`}
            >
              中文
            </button>
          </div>

          <Link
            href="/studio"
            className="hidden sm:inline-flex h-9 items-center justify-center rounded-full bg-[#34483A] px-5 text-[13px] font-medium text-[#F6F3EC] whitespace-nowrap transition-all duration-200 apple-ease hover:bg-[#2A3B2F] active:scale-[0.97]"
          >
            {t.cta}
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="cursor-pointer md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#D8D2C7]/75 bg-[#F6F3EC] px-5 py-4 space-y-3">
          <div className="flex flex-col gap-2 text-[14px] font-medium text-[#282A27]">
            <a
              href="#setups"
              onClick={() => setMobileOpen(false)}
              className="py-1.5"
            >
              {t.setups}
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="py-1.5"
            >
              {t.howItWorks}
            </a>
            <Link
              href="/studio"
              onClick={() => setMobileOpen(false)}
              className="py-1.5"
            >
              {t.studio}
            </Link>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[#D8D2C7]/70 gap-3">
            <div className="inline-flex items-center rounded-full border border-[#D8D2C7] bg-[#EAE6DD] p-0.5 text-[11px] font-medium">
              <button
                type="button"
                aria-pressed={locale === "en"}
                onClick={() => setLocale("en")}
                className={`cursor-pointer h-7 px-3 rounded-full ${
                  locale === "en" ? "bg-[#282A27] text-[#F6F3EC]" : "text-[#77766F]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={locale === "zh"}
                onClick={() => setLocale("zh")}
                className={`cursor-pointer h-7 px-3 rounded-full ${
                  locale === "zh" ? "bg-[#282A27] text-[#F6F3EC]" : "text-[#77766F]"
                }`}
              >
                中文
              </button>
            </div>
            <Link
              href="/studio"
              onClick={() => setMobileOpen(false)}
              className="flex-1 h-10 inline-flex items-center justify-center rounded-full bg-[#34483A] text-[13px] font-medium text-[#F6F3EC]"
            >
              {t.cta}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
