"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocaleStore } from "@/store/useLocaleStore";

export function CraftGallerySection() {
  const locale = useLocaleStore((s) => s.locale);
  const isZh = locale === "zh";

  return (
    <section
      aria-label={isZh ? "实景与材质细节" : "Materials & Real-World Fit"}
      className="mx-auto max-w-[1240px] px-5 py-16 md:px-10 md:py-24 border-t border-[#D8D2C7]/80"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-[600px]">
          <div className="inline-flex items-center gap-2 text-[11.5px] font-medium tracking-[0.1em] uppercase text-[#77766F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C77D5B]" aria-hidden="true" />
            <span>{isZh ? "材质与工艺细节" : "Materials & Craft"}</span>
          </div>
          <h2 className="mt-3 text-[28px] md:text-[38px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#282A27]">
            {isZh
              ? "温润实木纹理、阳极氧化槽铝与细腻洞洞板"
              : "Warm timber, slotted aluminum, and quiet daily utility"}
          </h2>
        </div>

        <Link
          href="/studio?preset=creator_pegboard"
          className="inline-flex self-start items-center gap-1.5 text-[13px] font-medium text-[#34483A] hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          <span>{isZh ? "在 3D 中搭配材质" : "Try finishes in 3D"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Lifestyle hobby corner scene */}
        <figure className="lg:col-span-7 flex flex-col overflow-hidden rounded-[22px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-[0_18px_46px_-34px_rgba(40,42,39,0.2)]">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#E4DED2]">
            <Image
              src="/images/scene-hobby-corner.jpg"
              alt="Compact sunlit desk corner with Rendly wall rails, studio speakers, controllers, walnut shelves, and magnetic pegboards"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover object-center transition-transform duration-500 apple-ease hover:scale-[1.02]"
            />
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-3 pb-1">
            <div>
              <span className="text-[13px] font-semibold text-[#282A27]">
                {isZh ? "小空间全能桌面场景" : "Small-Space Creator Corner"}
              </span>
              <span className="ml-2 text-[12px] text-[#77766F]">
                {isZh ? "搭配你现有书桌，零占地扩容" : "Floating above your existing desk"}
              </span>
            </div>
            <span className="text-[10.5px] text-[#77766F]">
              Visual concept · Final finishes confirmed before production
            </span>
          </figcaption>
        </figure>

        {/* Right: Two macro craft close-ups */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
          <figure className="overflow-hidden rounded-[22px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-[0_18px_46px_-34px_rgba(40,42,39,0.2)]">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#E4DED2]">
              <Image
                src="/images/macro-aluminum-walnut.jpg"
                alt="Close-up of silver slotted aluminum rail locked tightly with brushed bracket and warm walnut shelf"
                fill
                sizes="(max-width: 1024px) 50vw, 40vw"
                className="object-cover object-center transition-transform duration-500 apple-ease hover:scale-[1.03]"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-1 px-2 pt-2.5 pb-0.5">
              <span className="text-[12.5px] font-semibold text-[#282A27]">
                {isZh ? "银色槽铝 × 胡桃木咬合节点" : "Slotted Aluminum × Walnut Joint"}
              </span>
              <span className="text-[10px] text-[#77766F]">
                Visual concept
              </span>
            </figcaption>
          </figure>

          <figure className="overflow-hidden rounded-[22px] border border-[#D8D2C7] bg-[#F6F3EC] p-2.5 shadow-[0_18px_46px_-34px_rgba(40,42,39,0.2)]">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#E4DED2]">
              <Image
                src="/images/macro-cream-pegboard.jpg"
                alt="Close-up of matte cream steel pegboard holding beige headphones, utility cup, scissors, and camera shelf"
                fill
                sizes="(max-width: 1024px) 50vw, 40vw"
                className="object-cover object-center transition-transform duration-500 apple-ease hover:scale-[1.03]"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-1 px-2 pt-2.5 pb-0.5">
              <span className="text-[12.5px] font-semibold text-[#282A27]">
                {isZh ? "奶白色磁吸洞洞板细节" : "Matte Cream Pegboard Detail"}
              </span>
              <span className="text-[10px] text-[#77766F]">
                Visual concept
              </span>
            </figcaption>
          </figure>
        </div>
      </div>

      <p className="mt-4 text-right text-[11px] text-[#77766F]">
        Visual concept · Final finishes confirmed before production
      </p>
    </section>
  );
}
