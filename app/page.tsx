"use client";

import React from "react";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import { BomDrawer } from "@/components/BomDrawer";
import { PosterModal } from "@/components/PosterModal";

export default function HomePage() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F6F1E7] text-[#24211E]">
      <StudioWorkspace />
      <BomDrawer />
      <PosterModal />
    </div>
  );
}
