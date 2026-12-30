"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";
import { submitLead } from "@/lib/leads";
import { useLocaleStore } from "@/store/useLocaleStore";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function EditorialFinaleFooter() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const unit = useLocaleStore((s) => s.unit);

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg(null);
    const result = await submitLead({
      email,
      source: "homepage",
      intent: "reserve_first_batch",
      configUrl: typeof window !== "undefined" ? window.location.href : "/",
      estimatedTotal: null,
      unit,
    });
    if (!result.ok) {
      setStatus("error");
      setErrorMsg(result.error ?? "Please enter a valid email address.");
      return;
    }
    setStatus("success");
    setEmail("");
  };

  return (
    <>
      <section
        id="reserve"
        ref={sectionRef}
        className="relative w-full min-h-[600px] h-[78vh] max-h-[860px] overflow-hidden bg-[#181A18]"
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
          className="pointer-events-none absolute inset-0 bg-[#141614]/56"
        />

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-5 py-16 text-center">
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

          {/* Apple-minimalist direct email lead form */}
          <div className="mt-9 w-full max-w-[500px]">
            {status === "success" ? (
              <div
                data-homepage-lead-success="true"
                className="mx-auto inline-flex items-center gap-2.5 rounded-full bg-[#FAF8F4]/95 px-6 py-3.5 text-[13.5px] font-medium text-[#2F3E30] shadow-[0_12px_32px_rgba(24,26,24,0.24)] backdrop-blur-md"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2F3E30] text-[#FAF8F4] shrink-0">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>You&apos;re reserved — watch your inbox for early-batch access.</span>
              </div>
            ) : (
              <form
                onSubmit={handleReserveSubmit}
                data-homepage-lead-form="true"
                noValidate
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-[26px] sm:rounded-full bg-[#FAF8F4]/92 p-1.5 backdrop-blur-xl border border-white/25 shadow-[0_14px_40px_rgba(24,26,24,0.24)]"
              >
                <label htmlFor="reserve-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="reserve-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === "error") setStatus("idle");
                  }}
                  placeholder="Email address"
                  autoComplete="email"
                  className="h-11 flex-1 min-w-0 bg-transparent px-4 sm:px-5 text-[14px] text-[#181A18] placeholder:text-[#6E6A63] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  data-homepage-lead-submit="true"
                  className="cursor-pointer h-11 px-6 rounded-full bg-[#2F3E30] hover:bg-[#233024] disabled:opacity-60 text-[#FAF8F4] text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
                >
                  {status === "submitting" ? "Reserving…" : "Reserve First Batch (Free)"}
                </button>
              </form>
            )}

            {status === "error" && errorMsg && (
              <p className="mt-2.5 text-[12px] text-[#FFD7CC]" role="alert">
                {errorMsg}
              </p>
            )}
            <p className="mt-3 text-[11.5px] tracking-[0.04em] text-white/75">
              $0 charged today · Get early-batch access
            </p>
          </div>

          <Link
            href="/studio"
            className="mt-7 inline-flex h-11 items-center justify-center rounded-full border border-white/35 bg-white/12 px-7 text-[13.5px] font-medium text-white backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/22 active:scale-[0.98]"
          >
            Open 3D Studio →
          </Link>
        </div>
      </section>

      <footer className="w-full bg-[#F5F2EB] border-t border-[#181A18]/[0.08]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-7 md:flex-row md:items-center md:justify-between md:px-10 lg:px-14 text-[12px] text-[#6E6A63]">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label="rendly home" className="text-[#2F3E30] shrink-0">
              <RendlyLogo className="h-[19px]" />
            </Link>
            <Link href="/studio" className="hover:text-[#2F3E30] transition-colors">
              Studio
            </Link>
            <a href="#materials" className="hover:text-[#2F3E30] transition-colors">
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
