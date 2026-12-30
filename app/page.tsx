import React from "react";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { HeroSection } from "@/components/marketing/HeroSection";
import { SetupsShowcase } from "@/components/marketing/SetupsShowcase";
import { CraftGallerySection } from "@/components/marketing/CraftGallerySection";
import { LadderJointAnatomy } from "@/components/marketing/LadderJointAnatomy";
import { TrustFaqSection } from "@/components/marketing/TrustFaqSection";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";

export default function BrandHomePage() {
  return (
    <div className="min-h-screen bg-[#EAE6DD] text-[#282A27]">
      <MarketingNav />
      <main>
        <HeroSection />
        <SetupsShowcase />
        <CraftGallerySection />
        <LadderJointAnatomy />
        <TrustFaqSection />
      </main>
      <MarketingFooter />
    </div>
  );
}
