"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const METRICS = [
  { value: '0.6"', label: "Slim Track" },
  { value: "Tool-Free", label: "Reconfigure Anytime" },
  { value: "From $326", label: "Hardware Included" },
] as const;

export function EditorialManifesto() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".manifesto-line", {
          opacity: 0,
          y: 28,
          duration: 0.9,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 78%",
            toggleActions: "play none none none",
          },
        });

        gsap.from(".manifesto-stat", {
          opacity: 0,
          y: 20,
          duration: 0.75,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".manifesto-stats",
            start: "top 86%",
            toggleActions: "play none none none",
          },
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="w-full bg-[#F5F2EB] py-24 md:py-36 px-5 md:px-10 lg:px-14"
    >
      <div className="mx-auto max-w-[1160px] text-center">
        <p className="manifesto-line inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-[#4A5D4B]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F3E30]" aria-hidden="true" />
          The Philosophy
        </p>

        <h2
          className="mt-7 font-medium tracking-[-0.035em] leading-[1.06] text-[#181A18]"
          style={{ fontSize: "clamp(2rem, 4.6vw, 4.1rem)" }}
        >
          <span className="manifesto-line block">
            No bulky cabinets. No wasted walls.
          </span>
          <span className="manifesto-line block text-[#4A5D4B]">
            Built to move with you.
          </span>
        </h2>

        <div className="manifesto-stats mt-20 md:mt-24 pt-10 border-t border-[#181A18]/[0.08] grid grid-cols-1 gap-10 sm:grid-cols-3">
          {METRICS.map((item) => (
            <div key={item.label} className="manifesto-stat">
              <div className="text-[28px] md:text-[36px] font-medium tracking-[-0.03em] text-[#2F3E30] tabular-nums leading-none">
                {item.value}
              </div>
              <div className="mt-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#6E6A63]">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
