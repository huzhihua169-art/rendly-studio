"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type HeroTone = "white" | "walnut";

export function EditorialHero() {
  const [tone, setTone] = useState<HeroTone>("white");
  const sectionRef = useRef<HTMLElement>(null);
  const mediaWrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (mediaWrapRef.current) {
          gsap.to(mediaWrapRef.current, {
            scale: 1.08,
            yPercent: 10,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }

        if (contentRef.current) {
          gsap.to(contentRef.current, {
            y: -48,
            opacity: 0,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "62% top",
              scrub: true,
            },
          });
        }
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      data-editorial-hero="true"
      className="relative w-full h-[100svh] min-h-[620px] overflow-hidden bg-[#181A18]"
    >
      {/* Full-bleed crossfading 2K photography with scroll parallax */}
      <div
        ref={mediaWrapRef}
        className="absolute inset-0 will-change-transform origin-center"
      >
        <Image
          src="/images/hero-white-hobby.jpg"
          alt="Pure white modular wall shelving system with aluminum rails and cream pegboards"
          fill
          priority
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            tone === "white" ? "opacity-100" : "opacity-0"
          }`}
        />
        <Image
          src="/images/hero-walnut-desk.jpg"
          alt="Warm walnut modular wall shelving system with slotted silver aluminum rails"
          fill
          priority
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            tone === "walnut" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Ultra-soft vignette scrim for effortless white editorial typography legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141614]/76 via-[#141614]/22 to-[#141614]/12"
      />

      {/* Foreground magazine overlay */}
      <div
        ref={contentRef}
        className="relative z-10 flex h-full w-full flex-col justify-end px-5 pb-10 sm:px-8 sm:pb-12 md:px-10 lg:px-14 lg:pb-16"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          {/* Bottom-left: Giant magazine headline + minimal white pill CTA */}
          <div className="max-w-[820px]">
            <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.22em] text-white/80">
              Rendly · Modular Wall Systems
            </p>
            <h1
              className="font-medium tracking-[-0.04em] leading-[0.98] text-white"
              style={{ fontSize: "clamp(3rem, 7vw, 6.2rem)" }}
            >
              Modular walls
              <br />
              for small spaces.
            </h1>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                href="/studio"
                data-hero-cta="true"
                className="inline-flex h-12 md:h-[52px] items-center justify-center rounded-full bg-[#2F3E30] px-7 md:px-8 text-[14px] font-medium text-[#FAF8F4] shadow-[0_10px_30px_rgba(24,26,24,0.22)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#233024] active:scale-[0.98]"
              >
                Design Your Wall →
              </Link>
              <a
                href="#lookbook"
                className="text-[13px] font-medium text-white/88 underline underline-offset-4 decoration-white/40 transition-opacity hover:opacity-75"
              >
                Explore the lookbook
              </a>
            </div>
          </div>

          {/* Bottom-right: Minimal dual-tone full-screen crossfade switcher */}
          <div
            role="group"
            aria-label="Switch hero finish mood"
            className="inline-flex self-start lg:self-end items-center rounded-full bg-[#181A18]/42 p-1 backdrop-blur-md border border-white/18"
          >
            <button
              type="button"
              data-hero-tone="white"
              aria-pressed={tone === "white"}
              onClick={() => setTone("white")}
              className={`cursor-pointer inline-flex items-center gap-2 h-9 px-4 rounded-full text-[12px] font-medium tracking-[0.01em] whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                tone === "white"
                  ? "bg-white text-[#181A18]"
                  : "text-white/82 hover:text-white"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#F5F2EB] ring-1 ring-black/20"
                aria-hidden="true"
              />
              Pure White
            </button>
            <button
              type="button"
              data-hero-tone="walnut"
              aria-pressed={tone === "walnut"}
              onClick={() => setTone("walnut")}
              className={`cursor-pointer inline-flex items-center gap-2 h-9 px-4 rounded-full text-[12px] font-medium tracking-[0.01em] whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                tone === "walnut"
                  ? "bg-white text-[#181A18]"
                  : "text-white/82 hover:text-white"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#7A4F32] ring-1 ring-white/25"
                aria-hidden="true"
              />
              Warm Walnut
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
