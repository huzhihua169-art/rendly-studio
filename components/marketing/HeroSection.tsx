"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { useLocaleStore } from "@/store/useLocaleStore";

export function HeroSection() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getCopy(locale).hero;

  return (
    <section className="relative mx-auto max-w-[1240px] px-5 pt-12 pb-16 md:px-10 md:pt-20 md:pb-24">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Calm architectural typography */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2.5 text-[11.5px] font-medium tracking-[0.09em] uppercase text-[#77766F]">
            <span className="w-2 h-2 rounded-full bg-[#C77D5B]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </div>

          <h1 className="text-[38px] sm:text-[46px] lg:text-[52px] font-semibold leading-[1.06] tracking-[-0.03em] text-[#282A27]">
            {t.title}
          </h1>

          <p className="max-w-[490px] text-[15.5px] md:text-[16.5px] leading-[1.62] text-[#5B5A53]">
            {t.subtitle}
          </p>

          {/* Dual CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/studio"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#34483A] px-7 text-[14px] font-medium text-[#F6F3EC] shadow-[0_10px_28px_rgba(52,72,58,0.22)] transition-all duration-200 apple-ease hover:bg-[#2A3B2F] active:scale-[0.98]"
            >
              <span>{t.primaryCta}</span>
              <ArrowRight className="w-4 h-4 text-[#D4C1A5]" />
            </Link>

            <a
              href="#setups"
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-[#C9C2B5] bg-[#F6F3EC]/80 px-6 text-[14px] font-medium text-[#282A27] transition-all duration-200 apple-ease hover:border-[#34483A] hover:bg-[#F6F3EC] active:scale-[0.98]"
            >
              <span>{t.secondaryCta}</span>
              <ArrowDownRight className="w-4 h-4 text-[#77766F]" />
            </a>
          </div>

          {/* 3 restrained editorial facts */}
          <div className="grid grid-cols-3 gap-4 border-t border-[#D8D2C7] pt-6 max-w-[490px]">
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] tabular-nums leading-tight">
                {t.statPrice}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statPriceLabel}
              </div>
            </div>
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] tabular-nums leading-tight">
                {t.statInstall}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statInstallLabel}
              </div>
            </div>
            <div>
              <div className="text-[19px] md:text-[21px] font-semibold text-[#282A27] leading-tight">
                {t.statHardware}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#77766F]">
                {t.statHardwareLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Right: High-resolution architectural lifestyle photo */}
        <div className="lg:col-span-7">
          <figure className="relative overflow-hidden rounded-[24px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-[0_24px_60px_-32px_rgba(40,42,39,0.24)]">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#E4DED2]">
              <Image
                src="/images/hero-creator-desk.jpg"
                alt="Rendly modular slotted wall shelving and cream pegboards mounted above a minimalist creator desk"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-center"
              />
            </div>

            <figcaption className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-3 pb-1 text-[11.5px] text-[#77766F]">
              <span>Visual concept · Final finishes confirmed before production</span>
              <span className="tabular-nums font-semibold text-[#34483A]">
                $320–$530
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
