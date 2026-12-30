"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function EditorialFinaleFooter() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (bgRef.current) {
          gsap.fromTo(
            bgRef.current,
            { yPercent: -6, scale: 1.08 },
            {
              yPercent: 6,
              scale: 1.02,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        }
      });
    },
    { scope: sectionRef }
  );

  return (
    <>
      <section
        id="reserve"
        ref={sectionRef}
        className="relative w-full h-[75vh] min-h-[520px] max-h-[820px] overflow-hidden bg-[#181A18]"
      >
        <div
          ref={bgRef}
          className="absolute inset-0 will-change-transform origin-center"
        >
          <Image
            src="/images/hero-walnut-desk.jpg"
            alt="Rendly walnut wall system bathed in warm sunlight"
            fill
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#141614]/52"
        />

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-5 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/80">
            Free First-Batch Reservation
          </p>
          <h2
            className="mt-5 max-w-[820px] font-medium tracking-[-0.04em] leading-[1.0] text-white"
            style={{ fontSize: "clamp(2.5rem, 6vw, 5.2rem)" }}
          >
            Build your wall
            <br />
            in 30 seconds.
          </h2>
          <Link
            href="/studio"
            className="mt-9 inline-flex h-12 md:h-[52px] items-center justify-center rounded-full bg-white px-8 text-[14px] font-medium text-[#181A18] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F5F2EB] active:scale-[0.98]"
          >
            Open 3D Studio →
          </Link>
        </div>
      </section>

      <footer className="w-full bg-[#F5F2EB] border-t border-[#181A18]/10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-7 md:flex-row md:items-center md:justify-between md:px-10 lg:px-14 text-[12px] text-[#6E6A63]">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label="rendly home" className="text-[#181A18] shrink-0">
              <RendlyLogo className="h-[19px]" />
            </Link>
            <Link href="/studio" className="hover:text-[#181A18] transition-colors">
              Studio
            </Link>
            <a href="#materials" className="hover:text-[#181A18] transition-colors">
              Materials
            </a>
          </div>
          <p className="text-[11px] text-[#6E6A63]">
            Visual concepts shown · Final production finishes &amp; specs confirmed prior to shipping.
          </p>
        </div>
      </footer>
    </>
  );
}
