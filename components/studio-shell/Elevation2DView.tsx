"use client";

import React, { useMemo, useRef, useState } from "react";
import { Layers } from "lucide-react";
import { catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  clampModuleYCm,
  computeBayBoundsCm,
  detectRoomCollisions,
  snap5Cm,
} from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";

const FINISH_HEX: Record<string, string> = {
  walnut: "#805536",
  birch: "#D4C1A5",
  oak: "#C7A47C",
  matte_black: "#282A27",
  brushed_silver: "#B9BDC2",
  warm_white: "#EDE8DD",
};

type DragSession =
  | {
      kind: "wall_module";
      moduleId: string;
      startClientY: number;
      startYCm: number;
    }
  | {
      kind: "obstacle";
      obstacleId: string;
      startClientX: number;
      startClientY: number;
      startXCm: number;
      startYCm: number;
    }
  | {
      kind: "placed_item";
      instanceId: string;
      startClientX: number;
      startXCm: number;
    };

export function Elevation2DView() {
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setActiveBayIndex = useDeskStore((s) => s.setActiveBayIndex);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setWallModulePos = useDeskStore((s) => s.setWallModulePos);
  const updateObstacle = useDeskStore((s) => s.updateObstacle);
  const setPlacedItemMount = useDeskStore((s) => s.setPlacedItemMount);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const [hoverSnapCm, setHoverSnapCm] = useState<string | null>(null);

  const collision = useMemo(
    () =>
      detectRoomCollisions({
        obstacles,
        wallBays,
        wallModules,
        pillarHeightCm,
        mountMode,
        ceilingHeightCm,
        hasDesk,
        deskLength,
        deskOffsetXCm,
      }),
    [obstacles, wallBays, wallModules, pillarHeightCm, mountMode, ceilingHeightCm, hasDesk, deskLength, deskOffsetXCm]
  );

  const woodFill = FINISH_HEX[deskTopVariantId] ?? "#805536";
  const metalFill = FINISH_HEX[deskFrameVariantId] ?? "#282A27";

  const pxPerCm = Math.min(
    2.1,
    600 / Math.max(wallWidthCm, hasDesk ? deskLength : 120),
    318 / Math.max(220, ceilingHeightCm)
  );
  const centerX = 360;
  const floorY = 416;
  const wallPxW = wallWidthCm * pxPerCm;
  const wallLeft = centerX - wallPxW / 2;
  const wallTopY = floorY - ceilingHeightCm * pxPerCm;

  const deskTopY = floorY - 75 * pxPerCm;
  const deskPxW = deskLength * pxPerCm;
  const deskLeft = centerX + deskOffsetXCm * pxPerCm - deskPxW / 2;
  const deskIsGhost = deskPhase === "phase_2";

  const { totalWidthCm, bays } = useMemo(
    () => computeBayBoundsCm(wallBays),
    [wallBays]
  );
  const trackStartX = centerX - (totalWidthCm * pxPerCm) / 2;
  const trackBottomY =
    mountMode === "floor_tension"
      ? floorY
      : hasDesk
        ? floorY - 86 * pxPerCm
        : floorY - 20 * pxPerCm;
  const trackTopY =
    mountMode === "floor_tension"
      ? wallTopY
      : Math.max(wallTopY + 8, trackBottomY - pillarHeightCm * pxPerCm);

  const bayOffsets: number[] = [trackStartX];
  let cur = trackStartX;
  for (const b of wallBays) {
    cur += b.widthCm * pxPerCm;
    bayOffsets.push(cur);
  }

  const clientDeltaToCm = (deltaPx: number) => {
    const svg = svgRef.current;
    if (!svg) return deltaPx / pxPerCm;
    const rect = svg.getBoundingClientRect();
    const scaleX = 720 / Math.max(1, rect.width);
    return (deltaPx * scaleX) / pxPerCm;
  };

  const clientXToBayIndex = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || bays.length === 0) return 0;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const cmFromCenter = (svgX - centerX) / pxPerCm;
    let bestIdx = 0;
    let bestDist = Infinity;
    bays.forEach((b) => {
      const dist = Math.abs(b.centerCm - cmFromCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = b.index;
      }
    });
    return bestIdx;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const sess = dragRef.current;
    if (!sess) return;
    if (sess.kind === "wall_module") {
      const dyCm = -clientDeltaToCm(e.clientY - sess.startClientY);
      const nextY = clampModuleYCm(sess.startYCm + dyCm, {
        hasDesk,
        ceilingHeightCm,
      });
      const bayIndex = clientXToBayIndex(e.clientX);
      setWallModulePos(sess.moduleId, bayIndex, nextY);
      setHoverSnapCm(`Section ${bayIndex + 1} · ${nextY}cm (5cm snap)`);
    } else if (sess.kind === "obstacle") {
      const dxCm = clientDeltaToCm(e.clientX - sess.startClientX);
      const dyCm = -clientDeltaToCm(e.clientY - sess.startClientY);
      const nx = snap5Cm(sess.startXCm + dxCm);
      const ny = snap5Cm(sess.startYCm + dyCm);
      updateObstacle(sess.obstacleId, { xCm: nx, yCm: ny });
      setHoverSnapCm(`X ${nx >= 0 ? `+${nx}` : nx}cm · Y ${ny}cm`);
    } else if (sess.kind === "placed_item") {
      const dxCm = clientDeltaToCm(e.clientX - sess.startClientX);
      const nx = snap5Cm(sess.startXCm + dxCm);
      setPlacedItemMount(sess.instanceId, { xCm: nx });
      setHoverSnapCm(`Offset ${nx >= 0 ? `+${nx}` : nx}cm (5cm snap)`);
    }
  };

  const endDrag = () => {
    dragRef.current = null;
    setHoverSnapCm(null);
  };

  return (
    <div
      onClick={() => setSelectedTarget(null)}
      className="w-full h-full flex flex-col items-center justify-center bg-[#EAE6DD] px-3 sm:px-6 pt-20 pb-40 overflow-y-auto"
    >
      <div className="w-full max-w-[780px] rounded-[12px] border border-[#D8D2C7] bg-[#F6F3EC] p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D2C7] pb-2.5 mb-2.5">
          <div>
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#77766F]">
              2D Room Blueprint · Drag items or click a column
            </div>
            <div className="text-[13.5px] font-medium text-[#282A27] tabular-nums">
              {wallWidthCm}×{ceilingHeightCm}cm Wall
              {hasDesk ? ` · ${deskLength}×${deskDepthCm}cm Desk` : " · Wall-Only Layout"}
              {wallBays.length > 0
                ? ` · ${wallBays.map((b) => `${b.widthCm}cm`).join("+")} Columns`
                : " · Open Wall"}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hoverSnapCm && (
              <span className="px-2 py-0.5 rounded-[5px] bg-[#34483A] text-[#F6F3EC] text-[10.5px] tabular-nums">
                {hoverSnapCm}
              </span>
            )}
            <span className="text-[11px] text-[#77766F] tabular-nums inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#34483A]" />
              {wallBays.length === 0
                ? "No Wall Track"
                : mountMode === "floor_tension"
                  ? `${totalWidthCm}cm W · ${ceilingHeightCm}cm Tension Uprights`
                  : `${totalWidthCm}cm W · ${pillarHeightCm}cm Wall Uprights`}
            </span>
          </div>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 720 455"
          className="w-full h-auto touch-none select-none"
          role="img"
          aria-label="Interactive 2D Architectural Elevation"
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
        >
          {/* Room boundary elevation wall */}
          <rect
            x={wallLeft}
            y={wallTopY}
            width={wallPxW}
            height={floorY - wallTopY}
            fill="#EAE6DD"
            fillOpacity={0.52}
            stroke="#C7BFB0"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Top room width ruler */}
          <line
            x1={wallLeft}
            y1={Math.max(24, wallTopY - 30)}
            x2={wallLeft + wallPxW}
            y2={Math.max(24, wallTopY - 30)}
            stroke="#9B968B"
            strokeWidth="0.9"
          />
          <text
            x={centerX}
            y={Math.max(18, wallTopY - 35)}
            textAnchor="middle"
            fill="#77766F"
            fontSize="10"
            fontFamily="var(--font-poppins), sans-serif"
          >
            Room Wall: {wallWidthCm}cm W × {ceilingHeightCm}cm H
          </text>

          {/* Floor line */}
          <line
            x1="36"
            y1={floorY}
            x2="684"
            y2={floorY}
            stroke="#282A27"
            strokeWidth="1.2"
          />

          {/* Room Obstacles (Door / Window / Bay Window / Power Outlet) */}
          {obstacles.map((obs) => {
            const ox = centerX + (obs.xCm - obs.widthCm / 2) * pxPerCm;
            const ow = obs.widthCm * pxPerCm;
            const oh = obs.heightCm * pxPerCm;
            const oy = floorY - (obs.yCm + obs.heightCm) * pxPerCm;
            const isSel =
              selectedTarget?.type === "obstacle" &&
              selectedTarget.obstacleId === obs.id;
            const isCol = collision.collidingObstacleIds.includes(obs.id);
            const strokeColor = isCol
              ? "#B93829"
              : isSel
                ? "#34483A"
                : "#77766F";

            return (
              <g
                key={obs.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
                  dragRef.current = {
                    kind: "obstacle",
                    obstacleId: obs.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startXCm: obs.xCm,
                    startYCm: obs.yCm,
                  };
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <rect
                  x={ox}
                  y={oy}
                  width={ow}
                  height={oh}
                  rx="2"
                  fill={
                    isCol
                      ? "rgba(185, 56, 41, 0.16)"
                      : obs.type === "door"
                        ? "#DFD7C8"
                        : obs.type === "outlet"
                          ? "#F6F3EC"
                          : "#DCE5E8"
                  }
                  stroke={strokeColor}
                  strokeWidth={isCol || isSel ? "2" : "1.1"}
                  strokeDasharray={isCol ? "4 3" : undefined}
                />
                {obs.type === "window" || obs.type === "bay_window" ? (
                  <line
                    x1={ox + ow / 2}
                    y1={oy}
                    x2={ox + ow / 2}
                    y2={oy + oh}
                    stroke={strokeColor}
                    strokeWidth="0.9"
                    opacity="0.7"
                  />
                ) : null}
                {obs.type === "door" && (
                  <circle
                    cx={ox + ow - Math.max(5, ow * 0.14)}
                    cy={oy + oh * 0.52}
                    r="2.4"
                    fill={strokeColor}
                  />
                )}
                <text
                  x={ox + ow / 2}
                  y={obs.type === "outlet" ? oy - 4 : oy + 12}
                  textAnchor="middle"
                  fill={isCol ? "#B93829" : "#5F5E57"}
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="var(--font-poppins), sans-serif"
                >
                  {isCol ? `Overlap · ${obs.label}` : obs.label}
                </text>
              </g>
            );
          })}

          {/* Track width dimension */}
          {wallBays.length > 0 && (() => {
            const trackRulerY =
              trackTopY <= wallTopY + 18 ? wallTopY - 8 : trackTopY - 10;
            return (
              <g>
                <line
                  x1={trackStartX}
                  y1={trackRulerY}
                  x2={trackStartX + totalWidthCm * pxPerCm}
                  y2={trackRulerY}
                  stroke="#77766F"
                  strokeWidth="0.9"
                />
                <text
                  x={centerX}
                  y={trackRulerY - 5}
                  textAnchor="middle"
                  fill="#282A27"
                  fontSize="10"
                  fontWeight="500"
                  fontFamily="var(--font-poppins), sans-serif"
                >
                  {totalWidthCm}cm Wide Track ({wallBays.map((b) => b.widthCm).join("+")})
                </text>
              </g>
            );
          })()}

          {/* Interactive Clickable Bay Columns */}
          {wallBays.length > 0 &&
            wallBays.map((bay, bi) => {
              const bx = bayOffsets[bi];
              const bw = bay.widthCm * pxPerCm;
              const isActiveBay = bi === activeBayIndex;
              return (
                <g
                  key={`bay-col-${bi}`}
                  data-elevation-bay={bi}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveBayIndex(bi);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={bx + 2}
                    y={trackTopY + 2}
                    width={Math.max(10, bw - 4)}
                    height={Math.max(12, trackBottomY - trackTopY - 4)}
                    rx="2"
                    fill={isActiveBay ? "rgba(52, 72, 58, 0.08)" : "transparent"}
                    stroke={isActiveBay ? "#34483A" : "#C7BFB0"}
                    strokeWidth={isActiveBay ? "1.3" : "0.6"}
                    strokeDasharray={isActiveBay ? "4 2" : "2 4"}
                    strokeOpacity={isActiveBay ? 0.65 : 0.45}
                  />
                  <text
                    x={bx + bw / 2}
                    y={trackTopY + 13}
                    textAnchor="middle"
                    fill={isActiveBay ? "#34483A" : "#77766F"}
                    fontSize="8.5"
                    fontWeight={isActiveBay ? "600" : "400"}
                    fontFamily="var(--font-poppins), sans-serif"
                  >
                    Col {bi + 1} · {bay.widthCm}cm
                  </text>
                </g>
              );
            })}

          {/* Slotted Pillars */}
          {wallBays.length > 0 &&
            bayOffsets.map((px, i) => (
              <rect
                key={i}
                x={px - 2.6}
                y={trackTopY}
                width="5.2"
                height={Math.max(12, trackBottomY - trackTopY)}
                fill={metalFill}
              />
            ))}

          {/* Wall Modules (Interactive vertical & cross-bay drag + Phase 2 Blueprint Ghost + Red collision) */}
          {wallModules.map((mod) => {
            const bay = wallBays[mod.bayIndex];
            if (!bay) return null;
            const x1 = bayOffsets[mod.bayIndex] + 3;
            const w = bay.widthCm * pxPerCm - 6;
            const y = floorY - mod.yCm * pxPerCm;
            const isSel =
              selectedTarget?.type === "wall_module" &&
              selectedTarget.moduleId === mod.id;
            const isGhost = mod.buyPhase === "phase_2";
            const isCol = collision.collidingModuleIds.includes(mod.id);
            const h =
              mod.type === "shelf"
                ? Math.max(6, 3.2 * pxPerCm)
                : mod.type === "pegboard"
                  ? 40 * pxPerCm
                  : mod.type === "drawer_cabinet"
                    ? 24 * pxPerCm
                    : 32 * pxPerCm;

            const modFill =
              mod.type === "pegboard"
                ? FINISH_HEX[mod.finishId ?? deskFrameVariantId] ?? "#2E302C"
                : FINISH_HEX[mod.finishId ?? deskTopVariantId] ?? woodFill;

            return (
              <g
                key={mod.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "wall_module", moduleId: mod.id });
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "wall_module", moduleId: mod.id });
                  dragRef.current = {
                    kind: "wall_module",
                    moduleId: mod.id,
                    startClientY: e.clientY,
                    startYCm: mod.yCm,
                  };
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <rect
                  x={x1}
                  y={y - h / 2}
                  width={w}
                  height={h}
                  rx="2"
                  fill={isGhost ? "#8FA191" : modFill}
                  fillOpacity={
                    isCol
                      ? 0.55
                      : isGhost
                        ? 0.25
                        : mod.type === "glass_cabinet"
                          ? 0.85
                          : 1
                  }
                  stroke={
                    isCol
                      ? "#B93829"
                      : isGhost
                        ? "#34483A"
                        : isSel
                          ? "#34483A"
                          : "#282A27"
                  }
                  strokeWidth={isCol || isSel ? "2.2" : "1"}
                  strokeDasharray={isGhost ? "5 3" : undefined}
                />
                {mod.type === "drawer_cabinet" && (
                  <line
                    x1={x1 + 4}
                    y1={y}
                    x2={x1 + w - 4}
                    y2={y}
                    stroke={isGhost ? "#34483A" : "#282A27"}
                    strokeWidth="0.9"
                    strokeDasharray={isGhost ? "3 2" : undefined}
                  />
                )}
              </g>
            );
          })}

          {/* Optional Desk Station */}
          {hasDesk && (
            <g>
              <rect
                x={deskLeft + 14}
                y={deskTopY + 6}
                width="7"
                height={floorY - (deskTopY + 6)}
                fill={deskIsGhost ? "#8FA191" : metalFill}
                fillOpacity={deskIsGhost ? 0.3 : 1}
                stroke={collision.deskColliding ? "#B93829" : undefined}
                strokeDasharray={deskIsGhost ? "4 3" : undefined}
              />
              <rect
                x={deskLeft + deskPxW - 21}
                y={deskTopY + 6}
                width="7"
                height={floorY - (deskTopY + 6)}
                fill={deskIsGhost ? "#8FA191" : metalFill}
                fillOpacity={deskIsGhost ? 0.3 : 1}
                stroke={collision.deskColliding ? "#B93829" : undefined}
                strokeDasharray={deskIsGhost ? "4 3" : undefined}
              />
              <rect
                x={deskLeft}
                y={deskTopY}
                width={deskPxW}
                height="8"
                rx="1.5"
                fill={deskIsGhost ? "#8FA191" : woodFill}
                fillOpacity={deskIsGhost ? 0.32 : 1}
                stroke={
                  collision.deskColliding
                    ? "#B93829"
                    : selectedTarget?.type === "desk_top"
                      ? "#34483A"
                      : "#282A27"
                }
                strokeWidth={
                  collision.deskColliding || selectedTarget?.type === "desk_top"
                    ? "2.2"
                    : "1"
                }
                strokeDasharray={deskIsGhost ? "5 3" : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "desk_top" });
                }}
                className="cursor-pointer"
              />
              <line
                x1={deskLeft}
                y1={floorY + 18}
                x2={deskLeft + deskPxW}
                y2={floorY + 18}
                stroke="#34483A"
                strokeWidth="1.1"
              />
              <text
                x={centerX + deskOffsetXCm * pxPerCm}
                y={floorY + 32}
                textAnchor="middle"
                fill="#34483A"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {deskLength}cm Desk Width × {deskDepthCm}cm Depth
              </text>
            </g>
          )}

          {/* Placed Gear & Free Life Props (on Desk, Wall Shelf, Pegboard, or Floor) */}
          {placedItems.map((item) => {
            const isFloor = item.mountZone === "floor";
            if (!hasDesk && item.mountZone !== "shelf" && item.mountZone !== "pegboard" && !isFloor) {
              return null;
            }
            const hostShelf = item.wallModuleId
              ? wallModules.find((m) => m.id === item.wallModuleId)
              : null;
            const surfaceY =
              isFloor
                ? floorY
                : item.mountZone === "shelf"
                  ? floorY -
                    ((hostShelf
                      ? hostShelf.type === "drawer_cabinet"
                        ? hostShelf.yCm + 12
                        : hostShelf.type === "glass_cabinet"
                          ? hostShelf.yCm + 16
                          : hostShelf.yCm + 2
                      : item.yCm ?? 145) *
                      pxPerCm)
                  : item.mountZone === "pegboard"
                    ? floorY - (item.yCm ?? 145) * pxPerCm
                    : deskTopY;
            const cx =
              item.mountZone === "shelf" || item.mountZone === "pegboard" || isFloor
                ? centerX + item.xCm * pxPerCm
                : centerX + (deskOffsetXCm + item.xCm) * pxPerCm;
            const isSel =
              selectedTarget?.type === "instance" &&
              selectedTarget.instanceId === item.instanceId;
            const isGhost = item.buyPhase === "phase_2";

            const dragStart = (e: React.PointerEvent<SVGElement>) => {
              e.stopPropagation();
              setSelectedTarget({ type: "instance", instanceId: item.instanceId });
              dragRef.current = {
                kind: "placed_item",
                instanceId: item.instanceId,
                startClientX: e.clientX,
                startXCm: item.xCm,
              };
            };

            if (item.skuId === "RND-RSR-120") {
              return (
                <rect
                  key={item.instanceId}
                  x={cx - 60 * pxPerCm}
                  y={surfaceY - 10 * pxPerCm}
                  width={120 * pxPerCm}
                  height="5"
                  fill={isGhost ? "#8FA191" : woodFill}
                  fillOpacity={isGhost ? 0.32 : 1}
                  stroke={isSel ? "#34483A" : "#282A27"}
                  strokeWidth={isSel ? "2" : "0.8"}
                  strokeDasharray={isGhost ? "4 3" : undefined}
                  onPointerDown={dragStart}
                  onClick={(e) => e.stopPropagation()}
                  className="cursor-grab active:cursor-grabbing"
                />
              );
            }

            if (item.skuId === "RND-OWN-MONITOR") {
              return (
                <g
                  key={item.instanceId}
                  onPointerDown={dragStart}
                  onClick={(e) => e.stopPropagation()}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <rect
                    x={cx - 28 * pxPerCm}
                    y={surfaceY - 48 * pxPerCm}
                    width={56 * pxPerCm}
                    height={33 * pxPerCm}
                    rx="2"
                    fill="#282A27"
                    stroke={isSel ? "#34483A" : "#77766F"}
                    strokeWidth={isSel ? "2.4" : "1"}
                  />
                  <rect
                    x={cx - 3.5}
                    y={surfaceY - 15 * pxPerCm}
                    width="7"
                    height={14 * pxPerCm}
                    fill="#282A27"
                  />
                </g>
              );
            }

            const catEntry = catalogItemsBySku[item.skuId];
            const resolvedVariant = catEntry
              ? getVariant(catEntry, item.variantId)
              : null;

            if (item.skuId === "RND-PLT-MINI") {
              const potColor = resolvedVariant?.colorHex ?? "#B67B5B";
              const potW = 10 * pxPerCm;
              const potH = 9 * pxPerCm;
              return (
                <g
                  key={item.instanceId}
                  data-elevation-item={item.skuId}
                  data-variant-color={potColor}
                  onPointerDown={dragStart}
                  onClick={(e) => e.stopPropagation()}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <ellipse
                    cx={cx}
                    cy={surfaceY - potH - 5 * pxPerCm}
                    rx={6.5 * pxPerCm}
                    ry={4.5 * pxPerCm}
                    fill="#6E8264"
                    fillOpacity={isGhost ? 0.35 : 0.95}
                  />
                  <ellipse
                    cx={cx - 4 * pxPerCm}
                    cy={surfaceY - potH - 3.5 * pxPerCm}
                    rx={4.5 * pxPerCm}
                    ry={3 * pxPerCm}
                    fill="#819576"
                    fillOpacity={isGhost ? 0.35 : 0.92}
                  />
                  <ellipse
                    cx={cx + 4 * pxPerCm}
                    cy={surfaceY - potH - 3 * pxPerCm}
                    rx={4.2 * pxPerCm}
                    ry={3 * pxPerCm}
                    fill="#5C7053"
                    fillOpacity={isGhost ? 0.35 : 0.92}
                  />
                  <rect
                    x={cx - potW / 2}
                    y={surfaceY - potH}
                    width={potW}
                    height={potH}
                    rx="2"
                    fill={isGhost ? "#8FA191" : potColor}
                    fillOpacity={isGhost ? 0.35 : 0.98}
                    stroke={isSel ? "#34483A" : "#282A27"}
                    strokeWidth={isSel ? "2.2" : "1"}
                  />
                </g>
              );
            }

            const wPx =
              item.skuId === "RND-PROP-TURNTABLE"
                ? 38 * pxPerCm
                : item.skuId === "RND-PROP-PC"
                  ? 21 * pxPerCm
                  : item.skuId === "RND-PROP-PS5"
                    ? 12 * pxPerCm
                    : 24 * pxPerCm;
            const hPx =
              item.skuId === "RND-PROP-PC" || item.skuId === "RND-PROP-PS5"
                ? 36 * pxPerCm
                : item.skuId === "RND-LMP-WARM"
                  ? 38 * pxPerCm
                  : 18 * pxPerCm;
            const propFill =
              resolvedVariant?.colorHex ??
              (item.skuId === "RND-PROP-PS5"
                ? "#F3EFE6"
                : item.skuId === "RND-PROP-TURNTABLE"
                  ? "#805536"
                  : item.skuId === "RND-PROP-BOOKS"
                    ? "#C77D5B"
                    : "#E4DED2");

            return (
              <rect
                key={item.instanceId}
                data-elevation-item={item.skuId}
                data-variant-color={propFill}
                x={cx - wPx / 2}
                y={surfaceY - hPx}
                width={wPx}
                height={hPx}
                rx="2.5"
                fill={isGhost ? "#8FA191" : propFill}
                fillOpacity={isGhost ? 0.35 : 0.95}
                stroke={isSel ? "#34483A" : "#77766F"}
                strokeWidth={isSel ? "2.2" : "1"}
                strokeDasharray={isGhost ? "4 3" : undefined}
                onPointerDown={dragStart}
                onClick={(e) => e.stopPropagation()}
                className="cursor-grab active:cursor-grabbing"
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
