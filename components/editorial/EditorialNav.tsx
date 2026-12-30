"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RendlyLogo } from "@/components/marketing/RendlyLogo";

export function EditorialNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.72);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? "bg-[#F5F2EB]/82 backdrop-blur-md border-b border-[#181A18]/10 text-[#181A18]"
          : "bg-gradient-to-b from-[#141614]/45 via-[#141614]/18 to-transparent border-b border-transparent text-white"
      }`}
    >
      <div className="mx-auto flex h-16 md:h-[68px] max-w-[1440px] items-center justify-between px-5 md:px-10 lg:px-14">
        <Link
          href="/"
          aria-label="rendly home"
          className="inline-flex items-center shrink-0 transition-opacity hover:opacity-75"
        >
          <RendlyLogo className="h-[22px] md:h-[24px]" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-8 text-[12px] md:text-[13px] font-medium tracking-[0.02em]"
        >
          <Link
            href="/studio"
            className="whitespace-nowrap transition-opacity hover:opacity-70"
          >
            Studio
          </Link>
          <a
            href="#materials"
            className="whitespace-nowrap transition-opacity hover:opacity-70"
          >
            Materials
          </a>
          <a
            href="#reserve"
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition-all ${
              scrolled
                ? "bg-[#181A18] text-[#F5F2EB] hover:bg-[#2E3E33]"
                : "bg-white/16 text-white backdrop-blur-sm hover:bg-white/28"
            }`}
          >
            Reserve
          </a>
        </nav>
      </div>
    </header>
  );
}
