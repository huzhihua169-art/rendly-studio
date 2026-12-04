"use client";

import React from "react";
import { useDeskStore } from "@/store/useDeskStore";
import { RoomView } from "@/components/RoomView";
import { DeskStage } from "@/components/DeskStage";
import { BomDrawer } from "@/components/BomDrawer";
import { PosterModal } from "@/components/PosterModal";

export default function HomePage() {
  const sceneMode = useDeskStore((s) => s.sceneMode);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F6F1E7] text-[#24211E]">
      {sceneMode === "room" ? <RoomView /> : <DeskStage />}
      <BomDrawer />
      <PosterModal />
    </div>
  );
}
