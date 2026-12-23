"use client";

import React from "react";
import { useDeskStore } from "@/store/useDeskStore";

const WOOD_HEX: Record<string, string> = {
  walnut: "#805536",
  birch: "#D4C1A5",
  oak: "#C7A47C",
};

const METAL_HEX: Record<string, string> = {
  matte_black: "#282A27",
  brushed_silver: "#B9BDC2",
};

export function Elevation2DView() {
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

  const woodFill = WOOD_HEX[deskTopVariantId] ?? "#805536";
  const metalFill = METAL_HEX[deskFrameVariantId] ?? "#282A27";

  const pxPerCm = 2.1;
  const centerX = 360;
  const floorY = 420;
  const deskTopY = floorY - 75 * pxPerCm;
  const deskPxW = deskLength * pxPerCm;
  const deskLeft = centerX - deskPxW / 2;

  const totalBayCm = wallBays.reduce((a, b) => a + b.widthCm, 0);
  const trackStartX = centerX - (totalBayCm * pxPerCm) / 2;
  const trackBottomY = floorY - 86 * pxPerCm;
  const trackTopY =
    mountMode === "floor_tension"
      ? floorY - 240 * pxPerCm
      : trackBottomY - pillarHeightCm * pxPerCm;

  const bayOffsets: number[] = [trackStartX];
  let cur = trackStartX;
  for (const b of wallBays) {
    cur += b.widthCm * pxPerCm;
    bayOffsets.push(cur);
  }

  return (
    <div
      onClick={() => setSelectedTarget(null)}
      className="w-full h-full flex flex-col items-center justify-center bg-[#EAE6DD] p-4 sm:p-8"
    >
      <div className="w-full max-w-[740px] rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] p-4 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-[#D8D2C7] pb-2.5 mb-3">
          <div>
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#77766F]">
              Synchronized 2D Architectural Elevation
            </div>
            <div className="text-[14px] font-medium text-[#282A27] tabular-nums">
              {deskLength}×{deskDepthCm}cm Desk ·{" "}
              {wallBays.map((b) => `${b.widthCm}cm`).join(" + ")} Wall Bays
            </div>
          </div>
          <span className="text-[11px] text-[#77766F] tabular-nums">
            {mountMode === "floor_tension"
              ? "Floor Tension Poles"
              : `Wall Track ${pillarHeightCm}cm`}
          </span>
        </div>

        <svg
          viewBox="0 0 720 455"
          className="w-full h-auto"
          role="img"
          aria-label="Interactive 2D Architectural Elevation"
        >
          {/* Architectural studio backdrop */}
          <line
            x1="40"
            y1={floorY}
            x2="680"
            y2={floorY}
            stroke="#282A27"
            strokeWidth="1.2"
          />

          {/* Track width dimension line */}
          {wallBays.length > 0 && (
            <g>
              <line
                x1={trackStartX}
                y1={trackTopY - 18}
                x2={trackStartX + totalBayCm * pxPerCm}
                y2={trackTopY - 18}
                stroke="#77766F"
                strokeWidth="1"
              />
              <text
                x={centerX}
                y={trackTopY - 24}
                textAnchor="middle"
                fill="#282A27"
                fontSize="11"
                fontWeight="500"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {totalBayCm}cm Track ({wallBays.map((b) => b.widthCm).join("+")})
              </text>
            </g>
          )}

          {/* Left pillar height ruler */}
          {wallBays.length > 0 && (
            <g>
              <line
                x1={trackStartX - 24}
                y1={trackTopY}
                x2={trackStartX - 24}
                y2={trackBottomY}
                stroke="#77766F"
                strokeWidth="1"
              />
              <text
                x={trackStartX - 30}
                y={(trackTopY + trackBottomY) / 2}
                textAnchor="end"
                fill="#77766F"
                fontSize="10"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {mountMode === "floor_tension" ? "240cm" : `${pillarHeightCm}cm`}
              </text>
            </g>
          )}

          {/* Slotted Pillars */}
          {wallBays.length > 0 &&
            bayOffsets.map((px, i) => (
              <rect
                key={i}
                x={px - 3}
                y={trackTopY}
                width="6"
                height={(mountMode === "floor_tension" ? floorY : trackBottomY) - trackTopY}
                fill={metalFill}
              />
            ))}

          {/* Wall Modules */}
          {wallModules.map((mod) => {
            const bay = wallBays[mod.bayIndex];
            if (!bay) return null;
            const x1 = bayOffsets[mod.bayIndex] + 3;
            const w = bay.widthCm * pxPerCm - 6;
            const y = floorY - mod.yCm * pxPerCm;
            const isSel =
              selectedTarget?.type === "wall_module" &&
              selectedTarget.moduleId === mod.id;
            const h =
              mod.type === "shelf"
                ? 7
                : mod.type === "pegboard"
                  ? 40 * pxPerCm
                  : 32 * pxPerCm;

            return (
              <g
                key={mod.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "wall_module", moduleId: mod.id });
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x1}
                  y={y - h / 2}
                  width={w}
                  height={h}
                  rx="2"
                  fill={mod.type === "pegboard" ? "#2E302C" : woodFill}
                  stroke={isSel ? "#34483A" : "#282A27"}
                  strokeWidth={isSel ? "2.4" : "0.9"}
                  opacity={mod.type === "glass_cabinet" ? 0.85 : 1}
                />
                {mod.type === "drawer_cabinet" && (
                  <line
                    x1={x1 + 4}
                    y1={y}
                    x2={x1 + w - 4}
                    y2={y}
                    stroke="#282A27"
                    strokeWidth="0.9"
                  />
                )}
              </g>
            );
          })}

          {/* Desk Legs */}
          <rect
            x={deskLeft + 18}
            y={deskTopY + 6}
            width="8"
            height={floorY - (deskTopY + 6)}
            fill={metalFill}
          />
          <rect
            x={deskLeft + deskPxW - 26}
            y={deskTopY + 6}
            width="8"
            height={floorY - (deskTopY + 6)}
            fill={metalFill}
          />

          {/* Desk Top */}
          <rect
            x={deskLeft}
            y={deskTopY}
            width={deskPxW}
            height="9"
            rx="1.5"
            fill={woodFill}
            stroke={selectedTarget?.type === "desk_top" ? "#34483A" : "#282A27"}
            strokeWidth={selectedTarget?.type === "desk_top" ? "2.2" : "1"}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTarget({ type: "desk_top" });
            }}
            className="cursor-pointer"
          />

          {/* Desk Span Dimension Line */}
          <line
            x1={deskLeft}
            y1={floorY + 20}
            x2={deskLeft + deskPxW}
            y2={floorY + 20}
            stroke="#34483A"
            strokeWidth="1.1"
          />
          <text
            x={centerX}
            y={floorY + 34}
            textAnchor="middle"
            fill="#34483A"
            fontSize="11"
            fontWeight="600"
            fontFamily="var(--font-poppins), sans-serif"
          >
            {deskLength}cm Desk Width × {deskDepthCm}cm Depth
          </text>

          {/* Desktop Placed Items */}
          {placedItems.map((item) => {
            const cx = centerX + item.xCm * pxPerCm;
            const isSel =
              selectedTarget?.type === "instance" &&
              selectedTarget.instanceId === item.instanceId;
            if (item.skuId === "RND-RSR-120") {
              return (
                <rect
                  key={item.instanceId}
                  x={cx - 60 * pxPerCm}
                  y={deskTopY - 12 * pxPerCm}
                  width={120 * pxPerCm}
                  height={6}
                  fill={woodFill}
                  stroke={isSel ? "#34483A" : "#282A27"}
                  strokeWidth={isSel ? "2" : "0.8"}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTarget({
                      type: "instance",
                      instanceId: item.instanceId,
                    });
                  }}
                  className="cursor-pointer"
                />
              );
            }
            if (item.skuId === "RND-OWN-MONITOR") {
              return (
                <g
                  key={item.instanceId}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTarget({
                      type: "instance",
                      instanceId: item.instanceId,
                    });
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={cx - 30 * pxPerCm}
                    y={deskTopY - 52 * pxPerCm}
                    width={60 * pxPerCm}
                    height={36 * pxPerCm}
                    rx="2"
                    fill="#282A27"
                    stroke={isSel ? "#34483A" : "#77766F"}
                    strokeWidth={isSel ? "2.4" : "1"}
                  />
                  <rect
                    x={cx - 4}
                    y={deskTopY - 16 * pxPerCm}
                    width="8"
                    height={14 * pxPerCm}
                    fill="#282A27"
                  />
                </g>
              );
            }
            return (
              <rect
                key={item.instanceId}
                x={cx - 12}
                y={deskTopY - 22}
                width="24"
                height="20"
                rx="3"
                fill="#E4DED2"
                stroke={isSel ? "#34483A" : "#77766F"}
                strokeWidth={isSel ? "2.2" : "1"}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({
                    type: "instance",
                    instanceId: item.instanceId,
                  });
                }}
                className="cursor-pointer"
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
