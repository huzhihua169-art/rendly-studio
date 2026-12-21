"use client";

import React from "react";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import { BomDrawer } from "@/components/BomDrawer";
import { PosterModal } from "@/components/PosterModal";

export default function HomePage() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#EAE6DD] text-[#282A27]">
      <StudioWorkspace />
      <BomDrawer />
      <PosterModal />
    </div>
  );
}
