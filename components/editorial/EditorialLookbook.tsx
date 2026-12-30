"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function EditorialLookbook() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".lookbook-item", {
          opacity: 0,
          y: 32,
          duration: 0.9,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 76%",
            toggleActions: "play none none none",
          },
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="lookbook"
      ref={sectionRef}
      className="w-full bg-[#F5F2EB] py-24 md:py-36 px-5 md:px-10 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-12 md:pb-16">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#6E6A63]">
              Issue 01 · Lookbook
            </p>
            <h2
              className="mt-4 font-medium tracking-[-0.035em] leading-[1.02] text-[#181A18]"
              style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)" }}
            >
              Three rooms. One modular grid.
            </h2>
          </div>
          <Link
            href="/studio"
            className="text-[13px] font-medium text-[#181A18] underline underline-offset-4 decoration-[#181A18]/35 transition-opacity hover:opacity-65 whitespace-nowrap"
          >
            Start from a blank wall →
          </Link>
        </div>

        {/* Spread Row 1: Asymmetric 8 : 4 */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8 lg:items-start">
          {/* 01 · Large 8-col spread */}
          <figure className="lookbook-item lg:col-span-8">
            <Link href="/studio?preset=renter_study" className="group block">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E5E0D6]">
                <Image
                  src="/images/hero-white-hobby.jpg"
                  alt="Pure White Hobby Wall modular shelving setup with espresso bar and pegboards"
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
              </div>
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[14px] md:text-[15px] font-medium text-[#181A18] tabular-nums">
                  01 · Pure White Hobby Wall — From $340
                </span>
                <span className="text-[13px] font-medium text-[#2E3E33] underline underline-offset-4 decoration-[#2E3E33]/40 transition-opacity group-hover:opacity-70 whitespace-nowrap">
                  Customize in 3D →
                </span>
              </figcaption>
            </Link>
          </figure>

          {/* 02 · Narrow 4-col offset spread */}
          <figure className="lookbook-item lg:col-span-4 lg:mt-20">
            <Link href="/studio?preset=minimal_work" className="group block">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E5E0D6]">
                <Image
                  src="/images/scene-hobby-corner.jpg"
                  alt="Compact Study Nook with warm wood desk and modular wall system"
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
              </div>
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[14px] md:text-[15px] font-medium text-[#181A18] tabular-nums">
                  02 · Compact Study Nook — From $320
                </span>
                <span className="text-[13px] font-medium text-[#2E3E33] underline underline-offset-4 decoration-[#2E3E33]/40 transition-opacity group-hover:opacity-70 whitespace-nowrap">
                  Customize in 3D →
                </span>
              </figcaption>
            </Link>
          </figure>
        </div>

        {/* Spread Row 2: Wide asymmetric 7 : 5 editorial feature */}
        <div className="mt-16 md:mt-28 grid grid-cols-1 lg:grid-cols-12 lg:gap-8 lg:items-end">
          <div className="lookbook-item hidden lg:block lg:col-span-4 pb-10 pr-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#6E6A63]">
              Edition 03
            </p>
            <p className="mt-4 text-[16px] leading-[1.68] text-[#6E6A63] max-w-[300px]">
              Built to span above the desk you already own. Swap walnut, birch, or matte white tiers anytime without new wall holes.
            </p>
          </div>

          <figure className="lookbook-item lg:col-span-8">
            <Link href="/studio?preset=creator_pegboard" className="group block">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E5E0D6]">
                <Image
                  src="/images/hero-walnut-desk.jpg"
                  alt="Bauhaus Creator Desk walnut wall shelving system with slotted aluminum uprights"
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
              </div>
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[14px] md:text-[15px] font-medium text-[#181A18] tabular-nums">
                  03 · Bauhaus Creator Desk — From $494
                </span>
                <span className="text-[13px] font-medium text-[#2E3E33] underline underline-offset-4 decoration-[#2E3E33]/40 transition-opacity group-hover:opacity-70 whitespace-nowrap">
                  Customize in 3D →
                </span>
              </figcaption>
            </Link>
          </figure>
        </div>
      </div>
    </section>
  );
}
