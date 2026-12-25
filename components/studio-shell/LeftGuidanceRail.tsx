"use client";

import React from "react";
import { Box, Square } from "lucide-react";
import { ROOM_SETUPS } from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";

export function LeftGuidanceRail() {
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const toggleViewDimension = useDeskStore((s) => s.toggleViewDimension);
  const placedItems = useDeskStore((s) => s.placedItems);
  const wallBays = useDeskStore((s) => s.wallBays);
  const obstacles = useDeskStore((s) => s.obstacles);
  const applyRoomSetup = useDeskStore((s) => s.applyRoomSetup);

  const hasMonitor = placedItems.some((p) => p.skuId === "RND-OWN-MONITOR");
  const hasRiser = placedItems.some((p) => p.skuId === "RND-RSR-120");
  const hasLamp = placedItems.some((p) => p.skuId === "RND-LMP-WARM");
  const hasSpeaker = placedItems.some((p) => p.skuId === "RND-OWN-MARSHALL");

  const totalBayCm = wallBays.reduce((a, b) => a + b.widthCm, 0);
  const spanCm = hasDesk ? deskLength : Math.max(120, totalBayCm);
  const svgSpanW = Math.round(
    (Math.min(wallWidthCm, Math.max(120, spanCm)) / Math.max(220, wallWidthCm)) *
      144
  );
  const svgSpanX = (180 - svgSpanW) / 2;
  const svgDeskH = Math.round((deskDepthCm / 76) * 44);

  return (
    <aside
      aria-label="Workspace Guidance"
      className="hidden lg:flex lg:flex-col justify-between w-[244px] xl:w-[276px] shrink-0 px-5 xl:px-6 py-5 bg-[#EAE6DD] select-none overflow-y-auto editorial-scroll"
    >
      {/* Top Consumer Identity & Starting Setups */}
      <div>
        <h1 className="text-[32px] xl:text-[38px] leading-[1.03] font-semibold tracking-[-0.025em] text-[#282A27]">
          Rendly
          <br />
          Studio
        </h1>
        <p className="mt-2.5 text-[12.5px] leading-[1.45] text-[#282A27]/85 max-w-[220px]">
          Design your space, piece by piece.
        </p>

        <div className="w-7 h-px bg-[#282A27]/30 my-3.5" />

        <div className="text-[10px] tracking-[0.14em] uppercase text-[#77766F] font-medium mb-2">
          Curated &amp; Creator Setups
        </div>

        <div className="space-y-1.5" role="group" aria-label="Curated and Creator Setups">
          {ROOM_SETUPS.map((setup) => {
            const active = roomSetupId === setup.id;
            return (
              <button
                key={setup.id}
                type="button"
                data-setup-id={setup.id}
                onClick={() => applyRoomSetup(setup.id)}
                className={`cursor-pointer w-full rounded-[9px] border px-3 py-2 text-left transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? "border-[#34483A] bg-[#F6F3EC] shadow-2xs"
                    : "border-[#D8D2C7]/85 bg-[#F6F3EC]/45 hover:bg-[#F6F3EC]/85 hover:border-[#71816E]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#282A27] truncate">
                    {setup.name}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {setup.id === "gaming_work" && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#C77D5B]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-[9.5px] px-1.5 py-0.5 rounded-[5px] tabular-nums ${
                        active
                          ? "bg-[#34483A] text-[#F6F3EC]"
                          : "bg-[#E4DED2] text-[#77766F]"
                      }`}
                    >
                      {setup.badge}
                    </span>
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-[#77766F] truncate">
                  {setup.styleTag}
                </div>
                <div className="mt-0.5 text-[10.5px] font-medium text-[#282A27]/80 truncate tabular-nums">
                  {setup.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Live Top-View Room Preview & 2D/3D Switch */}
      <div className="space-y-2.5 pt-4">
        <div
          aria-label="Top view room footprint"
          className="rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] p-3 shadow-xs"
        >
          <div className="flex items-center justify-between text-[9.5px] text-[#77766F] mb-1 tabular-nums">
            <span>
              Wall {wallWidthCm}×{ceilingHeightCm}cm
            </span>
            <span>
              {obstacles.length > 0
                ? `${obstacles.length} ${obstacles.length === 1 ? "door/window" : "doors/windows"}`
                : wallBays.length > 0
                  ? `${wallBays.length} ${wallBays.length === 1 ? "section" : "sections"}`
                  : "Open wall"}
            </span>
          </div>
          <svg
            viewBox="0 0 210 110"
            className="w-full h-auto"
            role="img"
            aria-label={`Top view ${wallWidthCm}cm wall`}
          >
            <line
              x1={svgSpanX}
              y1="16"
              x2={svgSpanX + svgSpanW}
              y2="16"
              stroke="#77766F"
              strokeWidth="0.9"
            />
            <text
              x="90"
              y="11"
              textAnchor="middle"
              fill="#282A27"
              fontSize="9.5"
              fontWeight="500"
              fontFamily="var(--font-poppins), sans-serif"
            >
              {hasDesk
                ? `${deskLength}cm Desk`
                : wallBays.length > 0
                  ? `${totalBayCm}cm Wide Track`
                  : `${wallWidthCm}cm Open Wall`}
            </text>

            {wallBays.length > 0 && (
              <line
                x1={Math.max(svgSpanX, 20)}
                y1="24"
                x2={Math.min(svgSpanX + svgSpanW, 160)}
                y2="24"
                stroke="#34483A"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
            )}

            {hasDesk ? (
              <>
                <rect
                  x={svgSpanX}
                  y="28"
                  width={svgSpanW}
                  height={svgDeskH}
                  rx="2"
                  fill="#EAE6DD"
                  stroke="#282A27"
                  strokeWidth="1"
                />
                {hasRiser && (
                  <rect
                    x={90 - Math.min(34, svgSpanW * 0.28)}
                    y="32"
                    width={Math.min(68, svgSpanW * 0.56)}
                    height="12"
                    rx="1.5"
                    fill="#F6F3EC"
                    stroke="#77766F"
                    strokeWidth="0.8"
                  />
                )}
                {hasMonitor && (
                  <rect
                    x="72"
                    y="35"
                    width="36"
                    height="4"
                    rx="1"
                    fill="#282A27"
                  />
                )}
                {hasLamp && (
                  <circle
                    cx={svgSpanX + 14}
                    cy="39"
                    r="4"
                    fill="none"
                    stroke="#282A27"
                    strokeWidth="0.9"
                  />
                )}
                {hasSpeaker && (
                  <rect
                    x={svgSpanX + svgSpanW - 20}
                    y="34"
                    width="12"
                    height="8"
                    rx="1.5"
                    fill="none"
                    stroke="#805536"
                    strokeWidth="0.9"
                  />
                )}
                <path
                  d={`M74 ${36 + svgDeskH} Q90 ${30 + svgDeskH} 106 ${36 + svgDeskH} L104 ${50 + svgDeskH} Q90 ${54 + svgDeskH} 76 ${50 + svgDeskH} Z`}
                  fill="#EAE6DD"
                  stroke="#77766F"
                  strokeWidth="0.9"
                />
              </>
            ) : wallBays.length > 0 ? (
              <rect
                x={svgSpanX}
                y="28"
                width={svgSpanW}
                height="24"
                rx="2"
                fill="#EAE6DD"
                stroke="#34483A"
                strokeWidth="1"
              />
            ) : (
              <rect
                x="35"
                y="28"
                width="110"
                height="22"
                rx="2"
                fill="none"
                stroke="#BDB5A5"
                strokeDasharray="3 3"
              />
            )}

            {(hasDesk || wallBays.length > 0) && (
              <text
                x={svgSpanX + svgSpanW + 8}
                y="44"
                fill="#77766F"
                fontSize="8.5"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {hasDesk ? `${deskDepthCm}cm` : "32cm"}
              </text>
            )}
          </svg>
        </div>

        <button
          type="button"
          onClick={toggleViewDimension}
          className={`cursor-pointer w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[8px] border text-[12px] font-medium transition-colors duration-200 ${
            viewDimension === "2d"
              ? "border-[#34483A] bg-[#34483A] text-[#F6F3EC]"
              : "border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27] hover:border-[#34483A]"
          }`}
        >
          {viewDimension === "2d" ? (
            <>
              <Box className="w-3.5 h-3.5" />
              <span>Switch to 3D</span>
            </>
          ) : (
            <>
              <Square className="w-3.5 h-3.5" />
              <span>Switch to 2D</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
