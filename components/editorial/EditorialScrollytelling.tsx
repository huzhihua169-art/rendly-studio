"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CHAPTERS = [
  {
    num: "01",
    eyebrow: "01 / PURE WHITE & SILVER",
    title: "Lighter than a bookcase.",
    body: "Matte pure white folded steel shelves disappear against pale walls, making compact rooms feel calm and twice as open.",
    src: "/images/macro-white-rail.jpg",
    alt: "Macro detail of slotted silver aluminum track locked with matte white folded steel shelf",
  },
  {
    num: "02",
    eyebrow: "02 / WARM WALNUT & SILVER",
    title: "Quiet precision joinery.",
    body: "Rich American walnut pairs seamlessly with anodized slotted aluminum rails for silent, rock-solid everyday balance.",
    src: "/images/macro-walnut-rail.jpg",
    alt: "Macro detail of slotted silver aluminum rail paired with warm walnut shelf bracket",
  },
  {
    num: "03",
    eyebrow: "03 / PEGBOARD ECOSYSTEM",
    title: "Everything within reach.",
    body: "Matte cream steel pegboards turn headphones, controllers, and cameras into an intentional wall composition.",
    src: "/images/macro-cream-pegboard.jpg",
    alt: "Macro detail of matte cream steel pegboard holding headphones, pencils, and camera shelf",
  },
  {
    num: "04",
    eyebrow: "04 / ONE WALL, ANY HOBBY",
    title: "Rearrange in seconds.",
    body: "From creator desks and espresso bars to renter-friendly study nooks — shift tiers, swap finishes, or expand anytime.",
    src: "/images/scene-hobby-corner.jpg",
    alt: "Sunlit desk corner showcasing modular wall shelving over an oak desk with speakers and plants",
  },
] as const;

export function EditorialScrollytelling() {
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const steps = gsap.utils.toArray<HTMLElement>(".story-chapter");
        steps.forEach((step, idx) => {
          ScrollTrigger.create({
            trigger: step,
            start: "top 58%",
            end: "bottom 42%",
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <section
      id="materials"
      ref={rootRef}
      data-editorial-scrolly="true"
      className="relative w-full bg-[#FFFFFF]"
    >
      {/* Desktop: 60% Full-Bleed Sticky Image + 40% Scrolling Narrative */}
      <div className="hidden lg:flex w-full">
        {/* Sticky 60% full-bleed photographic plate */}
        <div className="relative w-[60%] h-screen sticky top-0 overflow-hidden bg-[#EAE6DD]">
          {CHAPTERS.map((chapter, idx) => {
            const active = idx === activeIndex;
            return (
              <div
                key={chapter.num}
                aria-hidden={!active}
                className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? "opacity-100 scale-100" : "opacity-0 scale-[1.035]"
                }`}
              >
                <Image
                  src={chapter.src}
                  alt={chapter.alt}
                  fill
                  sizes="60vw"
                  className="object-cover object-center"
                />
              </div>
            );
          })}

          {/* Minimal bottom chapter indicator */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-8 py-6 bg-gradient-to-t from-[#141614]/45 to-transparent text-white">
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] tabular-nums">
              {CHAPTERS[activeIndex]?.eyebrow}
            </span>
            <span className="text-[11px] font-medium tabular-nums tracking-[0.18em] text-white/80">
              {CHAPTERS[activeIndex]?.num} / 04
            </span>
          </div>
        </div>

        {/* Scrolling 40% narrative chapters */}
        <div className="w-[40%] px-12 xl:px-20">
          {CHAPTERS.map((chapter, idx) => {
            const active = idx === activeIndex;
            return (
              <article
                key={chapter.num}
                className={`story-chapter flex min-h-[82vh] flex-col justify-center py-20 transition-opacity duration-500 ${
                  active ? "opacity-100" : "opacity-35"
                }`}
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#2E3E33] tabular-nums">
                  {chapter.eyebrow}
                </p>
                <h3
                  className="mt-5 font-medium tracking-[-0.03em] leading-[1.05] text-[#181A18]"
                  style={{ fontSize: "clamp(2rem, 3.2vw, 3rem)" }}
                >
                  {chapter.title}
                </h3>
                <p className="mt-5 max-w-[380px] text-[16px] leading-[1.68] text-[#6E6A63]">
                  {chapter.body}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      {/* Mobile & Tablet: Clean alternating full-bleed photos + generous editorial copy */}
      <div className="lg:hidden divide-y divide-[#181A18]/8">
        {CHAPTERS.map((chapter) => (
          <article key={chapter.num} className="w-full pb-14">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE6DD]">
              <Image
                src={chapter.src}
                alt={chapter.alt}
                fill
                sizes="100vw"
                className="object-cover object-center"
              />
            </div>
            <div className="px-5 pt-8 sm:px-8">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#2E3E33] tabular-nums">
                {chapter.eyebrow}
              </p>
              <h3 className="mt-3 text-[28px] sm:text-[34px] font-medium tracking-[-0.03em] leading-[1.08] text-[#181A18]">
                {chapter.title}
              </h3>
              <p className="mt-3 max-w-[520px] text-[15px] leading-[1.66] text-[#6E6A63]">
                {chapter.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
