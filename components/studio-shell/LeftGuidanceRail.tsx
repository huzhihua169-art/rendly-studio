"use client";

import React from "react";
import { Box, Square } from "lucide-react";
import { useDeskStore } from "@/store/useDeskStore";

export function LeftGuidanceRail() {
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const viewDimension = useDeskStore((s) => s.viewDimension);
  const toggleViewDimension = useDeskStore((s) => s.toggleViewDimension);
  const placedItems = useDeskStore((s) => s.placedItems);
  const wallBays = useDeskStore((s) => s.wallBays);
  const setStudioMode = useDeskStore((s) => s.setStudioMode);
  const setBomDrawerOpen = useDeskStore((s) => s.setBomDrawerOpen);

  const hasMonitor = placedItems.some((p) => p.skuId === "RND-OWN-MONITOR");
  const hasRiser = placedItems.some((p) => p.skuId === "RND-RSR-120");
  const hasLamp = placedItems.some((p) => p.skuId === "RND-LMP-WARM");
  const hasSpeaker = placedItems.some((p) => p.skuId === "RND-OWN-MARSHALL");

  const svgDeskW = Math.round((deskLength / 220) * 140);
  const svgDeskX = (180 - svgDeskW) / 2;
  const svgDeskH = Math.round((deskDepthCm / 76) * 48);

  return (
    <aside
      aria-label="Workspace Guidance"
      className="hidden lg:flex lg:flex-col justify-between w-[238px] xl:w-[272px] shrink-0 px-6 xl:px-7 py-6 bg-[#EAE6DD] select-none"
    >
      {/* Top Editorial Guidance */}
      <div>
        <h1 className="text-[34px] xl:text-[42px] leading-[1.03] font-semibold tracking-[-0.025em] text-[#282A27]">
          Rendly
          <br />
          Studio
        </h1>
        <p className="mt-3 text-[13px] xl:text-[13.5px] leading-[1.45] text-[#282A27]/85 max-w-[210px]">
          Design your ideal workspace, piece by piece.
        </p>

        <div className="w-7 h-px bg-[#282A27]/35 my-4" />

        <ol className="space-y-2.5 text-[12px] text-[#282A27]">
          <li>
            <button
              type="button"
              onClick={() => setStudioMode("ai_design")}
              className="cursor-pointer flex items-baseline gap-3 text-left hover:text-[#34483A] transition-colors"
            >
              <span className="font-medium text-[#77766F] tabular-nums w-5 shrink-0">
                01
              </span>
              <span>Plan your space</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setStudioMode("build")}
              className="cursor-pointer flex items-baseline gap-3 text-left hover:text-[#34483A] transition-colors"
            >
              <span className="font-medium text-[#77766F] tabular-nums w-5 shrink-0">
                02
              </span>
              <span>Customize your setup</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setBomDrawerOpen(true)}
              className="cursor-pointer flex items-baseline gap-3 text-left hover:text-[#34483A] transition-colors leading-snug"
            >
              <span className="font-medium text-[#77766F] tabular-nums w-5 shrink-0">
                03
              </span>
              <span>Get a complete bill of materials</span>
            </button>
          </li>
        </ol>
      </div>

      {/* Bottom Live Top-View Architectural Card & 2D Toggle */}
      <div className="space-y-3 pt-4">
        <div
          aria-label="Synchronized top view footprint"
          className="rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] p-3 shadow-xs"
        >
          <svg
            viewBox="0 0 210 116"
            className="w-full h-auto"
            role="img"
            aria-label={`Top-view desk footprint ${deskLength}cm by ${deskDepthCm}cm`}
          >
            {/* Width dimension line */}
            <line
              x1={svgDeskX}
              y1="18"
              x2={svgDeskX + svgDeskW}
              y2="18"
              stroke="#77766F"
              strokeWidth="0.9"
            />
            <line
              x1={svgDeskX}
              y1="14"
              x2={svgDeskX}
              y2="22"
              stroke="#77766F"
              strokeWidth="0.9"
            />
            <line
              x1={svgDeskX + svgDeskW}
              y1="14"
              x2={svgDeskX + svgDeskW}
              y2="22"
              stroke="#77766F"
              strokeWidth="0.9"
            />
            <text
              x="90"
              y="12"
              textAnchor="middle"
              fill="#282A27"
              fontSize="10"
              fontWeight="500"
              fontFamily="var(--font-poppins), sans-serif"
            >
              {deskLength}cm
            </text>

            {/* Wall bays track indicators along top edge */}
            {wallBays.length > 0 && (
              <line
                x1={Math.max(svgDeskX + 4, 24)}
                y1="26"
                x2={Math.min(svgDeskX + svgDeskW - 4, 156)}
                y2="26"
                stroke="#34483A"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
            )}

            {/* Main desk rectangle (synced live to width and depth) */}
            <rect
              x={svgDeskX}
              y="30"
              width={svgDeskW}
              height={svgDeskH}
              rx="2"
              fill="#EAE6DD"
              stroke="#282A27"
              strokeWidth="1"
            />

            {/* Monitor riser footprint */}
            {hasRiser && (
              <rect
                x={90 - Math.min(36, svgDeskW * 0.28)}
                y="34"
                width={Math.min(72, svgDeskW * 0.56)}
                height="13"
                rx="1.5"
                fill="#F6F3EC"
                stroke="#77766F"
                strokeWidth="0.8"
              />
            )}

            {/* Monitor footprint */}
            {hasMonitor && (
              <rect
                x="70"
                y="37"
                width="40"
                height="4"
                rx="1"
                fill="#282A27"
              />
            )}

            {/* Lamp & Speaker subtle circles */}
            {hasLamp && (
              <circle
                cx={svgDeskX + 16}
                cy="41"
                r="4.5"
                fill="none"
                stroke="#282A27"
                strokeWidth="0.9"
              />
            )}
            {hasSpeaker && (
              <rect
                x={svgDeskX + svgDeskW - 22}
                y="36"
                width="14"
                height="9"
                rx="1.5"
                fill="none"
                stroke="#805536"
                strokeWidth="0.9"
              />
            )}

            {/* Minimalist chair outline */}
            <path
              d={`M74 ${38 + svgDeskH} Q90 ${32 + svgDeskH} 106 ${38 + svgDeskH} L104 ${54 + svgDeskH} Q90 ${58 + svgDeskH} 76 ${54 + svgDeskH} Z`}
              fill="#EAE6DD"
              stroke="#77766F"
              strokeWidth="0.9"
            />

            {/* Depth dimension line on right */}
            <line
              x1={svgDeskX + svgDeskW + 8}
              y1="30"
              x2={svgDeskX + svgDeskW + 8}
              y2={30 + svgDeskH}
              stroke="#77766F"
              strokeWidth="0.9"
            />
            <text
              x={svgDeskX + svgDeskW + 14}
              y={32 + svgDeskH / 2}
              fill="#77766F"
              fontSize="9"
              fontFamily="var(--font-poppins), sans-serif"
            >
              {deskDepthCm}cm
            </text>
          </svg>
        </div>

        <button
          type="button"
          onClick={toggleViewDimension}
          className={`cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border text-[12px] font-medium transition-colors duration-200 ${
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
