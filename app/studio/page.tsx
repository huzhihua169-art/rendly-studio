"use client";

import React from "react";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import { BomDrawer } from "@/components/BomDrawer";
import { PosterModal } from "@/components/PosterModal";
import { LeadCaptureModal } from "@/components/LeadCaptureModal";

export default function StudioPage() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F5F2EB] text-[#181A18]">
      <StudioWorkspace />
      <BomDrawer />
      <PosterModal />
      <LeadCaptureModal />
    </div>
  );
}
