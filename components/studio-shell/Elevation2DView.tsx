"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Minus, Plus } from "lucide-react";
import { catalogItemsBySku, getVariant } from "@/lib/catalog";
import {
  clampModuleYCm,
  computeBayBoundsCm,
  detectRoomCollisions,
  snap5Cm,
} from "@/lib/sandbox";
import { useMobileLayout } from "@/lib/useMobileLayout";
import { formatLength } from "@/lib/units";
import { useDeskStore, type SelectedTarget } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import type { DeskSpanCm } from "@/lib/supply-chain";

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
  const setWallWidthCm = useDeskStore((s) => s.setWallWidthCm);
  const setCeilingHeightCm = useDeskStore((s) => s.setCeilingHeightCm);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);
  const addObstacle = useDeskStore((s) => s.addObstacle);

  const { isMobile } = useMobileLayout();
  const unit = useLocaleStore((s) => s.unit);
  const fmt = (cm: number) => formatLength(cm, unit, { compact: true });
  const pointerDownOnItemRef = useRef(0);
  const markItemPointerDown = () => {
    pointerDownOnItemRef.current = Date.now();
  };
  const shouldIgnoreBackgroundClick = () =>
    Date.now() - pointerDownOnItemRef.current < 260;
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const [hoverSnapCm, setHoverSnapCm] = useState<string | null>(null);
  const [boxSize, setBoxSize] = useState({ w: 375, h: 460 });

  useEffect(() => {
    if (!isMobile) return;
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 80) {
        setBoxSize((prev) =>
          Math.abs(prev.w - r.width) > 0.5 || Math.abs(prev.h - r.height) > 0.5
            ? { w: Math.round(r.width), h: Math.max(220, Math.round(r.height)) }
            : prev
        );
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile]);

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

  // Mobile: width-driven full-bleed scale (wall spans ~95.7% of screen width, true aspect preserved).
  // Desktop: exact original scale and layout.
  const mobileMarginL = 16;
  const mobileMarginR = 1;
  const mobileMarginTop = 30;
  const mobileMarginBottom = 40;
  const mobileDrawW = Math.max(120, boxSize.w - mobileMarginL - mobileMarginR);
  const pxPerCm = isMobile
    ? Math.min(
        mobileDrawW / Math.max(wallWidthCm, hasDesk ? deskLength : 60, 60),
        (Math.max(boxSize.h, 360) - mobileMarginTop - mobileMarginBottom) *
          1.22 /
          Math.max(ceilingHeightCm, 60)
      )
    : Math.min(
        2.1,
        600 / Math.max(wallWidthCm, hasDesk ? deskLength : 120),
        318 / Math.max(220, ceilingHeightCm)
      );
  const mobileWallPxH = ceilingHeightCm * pxPerCm;
  const centerX = isMobile
    ? mobileMarginL + (boxSize.w - mobileMarginL - mobileMarginR) / 2
    : 360;
  const floorY = isMobile
    ? mobileMarginTop + mobileWallPxH
    : 416;
  const vbW = isMobile ? boxSize.w : 720;
  const vbH = isMobile
    ? Math.max(boxSize.h, floorY + mobileMarginBottom)
    : 455;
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
    const scaleX = vbW / Math.max(1, rect.width);
    return (deltaPx * scaleX) / pxPerCm;
  };

  const clientXToBayIndex = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || bays.length === 0) return 0;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * vbW;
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
      setHoverSnapCm(`Section ${bayIndex + 1} · ${fmt(nextY)} (${fmt(5)} snap)`);
    } else if (sess.kind === "obstacle") {
      const dxCm = clientDeltaToCm(e.clientX - sess.startClientX);
      const dyCm = -clientDeltaToCm(e.clientY - sess.startClientY);
      const nx = snap5Cm(sess.startXCm + dxCm);
      const ny = snap5Cm(sess.startYCm + dyCm);
      updateObstacle(sess.obstacleId, { xCm: nx, yCm: ny });
      setHoverSnapCm(`X ${nx >= 0 ? `+${fmt(nx)}` : `-${fmt(Math.abs(nx))}`} · Y ${fmt(ny)}`);
    } else if (sess.kind === "placed_item") {
      const dxCm = clientDeltaToCm(e.clientX - sess.startClientX);
      const nx = snap5Cm(sess.startXCm + dxCm);
      setPlacedItemMount(sess.instanceId, { xCm: nx });
      setHoverSnapCm(`Offset ${nx >= 0 ? `+${fmt(nx)}` : `-${fmt(Math.abs(nx))}`} (${fmt(5)} snap)`);
    }
  };

  const endDrag = () => {
    dragRef.current = null;
    setHoverSnapCm(null);
  };

  const stepDeskSize = (dir: 1 | -1) => {
    const sizes: DeskSpanCm[] = [120, 140, 160];
    const idx = sizes.indexOf(deskLength as DeskSpanCm);
    const safeIdx = idx === -1 ? 1 : idx;
    const next = sizes[Math.max(0, Math.min(sizes.length - 1, safeIdx + dir))];
    setDeskLength(next);
  };

  const blueprintContent = (
    <>
          {/* Room boundary elevation wall */}
          <rect
            data-elevation-wall-rect="true"
            x={wallLeft}
            y={wallTopY}
            width={wallPxW}
            height={floorY - wallTopY}
            fill="#F5F2EB"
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
            y={Math.max(16, wallTopY - 34)}
            textAnchor="middle"
            fill="#77766F"
            fontSize="10"
            fontFamily="var(--font-poppins), sans-serif"
          >
            {isMobile
              ? formatLength(wallWidthCm, unit)
              : `Room Wall: ${fmt(wallWidthCm)} W × ${fmt(ceilingHeightCm)} H`}
          </text>

          {/* Mobile vertical ceiling-height ruler on the left edge */}
          {isMobile && (
            <g aria-label="Ceiling height ruler">
              <line
                x1={wallLeft - 5}
                y1={wallTopY}
                x2={wallLeft - 5}
                y2={floorY}
                stroke="#9B968B"
                strokeWidth="0.9"
              />
              <line x1={wallLeft - 8} y1={wallTopY} x2={wallLeft - 2} y2={wallTopY} stroke="#9B968B" strokeWidth="0.9" />
              <line x1={wallLeft - 8} y1={floorY} x2={wallLeft - 2} y2={floorY} stroke="#9B968B" strokeWidth="0.9" />
              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={wallLeft - 7}
                  y1={wallTopY + (floorY - wallTopY) * f}
                  x2={wallLeft - 3}
                  y2={wallTopY + (floorY - wallTopY) * f}
                  stroke="#BDB5A5"
                  strokeWidth="0.8"
                />
              ))}
              <text
                transform={`rotate(-90 ${wallLeft - 10} ${(wallTopY + floorY) / 2})`}
                x={wallLeft - 10}
                y={(wallTopY + floorY) / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#77766F"
                fontSize="9.5"
                fontWeight="500"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {fmt(ceilingHeightCm)}
              </text>
            </g>
          )}

          {/* Floor line */}
          <line
            x1={isMobile ? Math.max(2, wallLeft - 8) : 36}
            y1={floorY}
            x2={isMobile ? Math.min(vbW - 1, wallLeft + wallPxW + 6) : 684}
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
                ? "#2F3E30"
                : "#77766F";

            return (
              <g
                key={obs.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  markItemPointerDown();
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
                          ? "#FAF8F4"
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
                  {fmt(totalWidthCm)} Wide Track ({wallBays.map((b) => fmt(b.widthCm)).join("+")})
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
                    stroke={isActiveBay ? "#2F3E30" : "#C7BFB0"}
                    strokeWidth={isActiveBay ? "1.3" : "0.6"}
                    strokeDasharray={isActiveBay ? "4 2" : "2 4"}
                    strokeOpacity={isActiveBay ? 0.65 : 0.45}
                  />
                  <text
                    x={bx + bw / 2}
                    y={trackTopY + 13}
                    textAnchor="middle"
                    fill={isActiveBay ? "#2F3E30" : "#77766F"}
                    fontSize={isMobile ? "9.5" : "8.5"}
                    fontWeight={isActiveBay ? "600" : "400"}
                    fontFamily="var(--font-poppins), sans-serif"
                  >
                    {isMobile
                      ? `S${bi + 1} · ${fmt(bay.widthCm)}`
                      : `Col ${bi + 1} · ${fmt(bay.widthCm)}`}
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

          {/* Wall Modules (Interactive vertical & cross-bay drag + generous hit targets for left-click selection) */}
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
                ? Math.max(8, 3.6 * pxPerCm)
                : mod.type === "rail_bar"
                  ? Math.max(8, 5 * pxPerCm)
                  : mod.type === "slanted_shelf"
                    ? 28 * pxPerCm
                    : mod.type === "pegboard"
                      ? 60 * pxPerCm
                      : mod.type === "drawer_cabinet"
                        ? 24 * pxPerCm
                        : 32 * pxPerCm;

            const modFill =
              mod.type === "pegboard"
                ? FINISH_HEX[mod.finishId ?? "warm_white"] ?? "#EDE8DD"
                : mod.type === "rail_bar"
                  ? FINISH_HEX[mod.finishId ?? deskFrameVariantId] ?? "#B9BDC2"
                  : FINISH_HEX[mod.finishId ?? deskTopVariantId] ?? woodFill;

            const strokeCol = isCol
              ? "#B93829"
              : isSel
                ? "#2F3E30"
                : "#181A18";

            const hitH = Math.max(h, 24);

            return (
              <g
                key={mod.id}
                data-elevation-module={mod.type}
                data-elevation-module-id={mod.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTarget({ type: "wall_module", moduleId: mod.id });
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  markItemPointerDown();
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
                {/* Invisible generous hit target for slim shelves & rail bars */}
                <rect
                  x={x1}
                  y={y - hitH / 2}
                  width={w}
                  height={hitH}
                  fill="transparent"
                />

                {mod.type === "rail_bar" ? (
                  <g>
                    <rect
                      x={x1}
                      y={y - 5}
                      width="4"
                      height="10"
                      rx="1"
                      fill={modFill}
                      stroke={strokeCol}
                      strokeWidth={isSel ? "1.6" : "0.7"}
                    />
                    <rect
                      x={x1 + w - 4}
                      y={y - 5}
                      width="4"
                      height="10"
                      rx="1"
                      fill={modFill}
                      stroke={strokeCol}
                      strokeWidth={isSel ? "1.6" : "0.7"}
                    />
                    <rect
                      x={x1 + 2}
                      y={y - 2.4}
                      width={Math.max(4, w - 4)}
                      height="4.8"
                      rx="2.4"
                      fill={modFill}
                      stroke={strokeCol}
                      strokeWidth={isSel ? "1.8" : "0.8"}
                    />
                    {[0.28, 0.5, 0.72].map((frac) => (
                      <line
                        key={frac}
                        x1={x1 + w * frac}
                        y1={y + 2.4}
                        x2={x1 + w * frac}
                        y2={y + 9}
                        stroke="#6E6A63"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                ) : (
                  <g>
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
                      stroke={strokeCol}
                      strokeWidth={isCol || isSel ? "2.2" : "0.95"}
                      strokeDasharray={isGhost ? "5 3" : undefined}
                    />
                    {mod.type === "shelf" && (
                      <>
                        {/* U-Shelf folded side wings */}
                        <line x1={x1 + 2} y1={y - h / 2 - 4} x2={x1 + 2} y2={y + h / 2} stroke={strokeCol} strokeWidth="1.6" />
                        <line x1={x1 + w - 2} y1={y - h / 2 - 4} x2={x1 + w - 2} y2={y + h / 2} stroke={strokeCol} strokeWidth="1.6" />
                      </>
                    )}
                    {mod.type === "slanted_shelf" && (
                      <>
                        <rect x={x1 + w * 0.14} y={y - h * 0.36} width={w * 0.28} height={h * 0.66} rx="1" fill="#FAF8F4" fillOpacity="0.88" stroke="#BDB5A6" strokeWidth="0.7" />
                        <rect x={x1 + w * 0.56} y={y - h * 0.3} width={w * 0.26} height={h * 0.6} rx="1" fill="#4A5D4B" fillOpacity="0.82" />
                        <line x1={x1} y1={y + h / 2 - 3} x2={x1 + w} y2={y + h / 2 - 3} stroke={strokeCol} strokeWidth="1.4" />
                      </>
                    )}
                    {mod.type === "pegboard" && (
                      <g opacity="0.45">
                        {[0.18, 0.34, 0.5, 0.66, 0.82].map((ry) =>
                          [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((rx) => (
                            <rect
                              key={`${ry}-${rx}`}
                              x={x1 + w * rx - 0.8}
                              y={y - h / 2 + h * ry - 2.6}
                              width="1.6"
                              height="5.2"
                              rx="0.8"
                              fill="#181A18"
                            />
                          ))
                        )}
                      </g>
                    )}
                    {mod.type === "drawer_cabinet" && (
                      <line
                        x1={x1 + 4}
                        y1={y}
                        x2={x1 + w - 4}
                        y2={y}
                        stroke={isGhost ? "#2F3E30" : "#181A18"}
                        strokeWidth="0.9"
                        strokeDasharray={isGhost ? "3 2" : undefined}
                      />
                    )}
                  </g>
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
                      ? "#2F3E30"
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
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  markItemPointerDown();
                }}
                className="cursor-pointer"
              />
              <line
                x1={deskLeft}
                y1={floorY + 18}
                x2={deskLeft + deskPxW}
                y2={floorY + 18}
                stroke="#2F3E30"
                strokeWidth="1.1"
              />
              <text
                x={centerX + deskOffsetXCm * pxPerCm}
                y={floorY + 32}
                textAnchor="middle"
                fill="#2F3E30"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="var(--font-poppins), sans-serif"
              >
                {fmt(deskLength)} Ref Desk ($0) × {fmt(deskDepthCm)} Depth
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
              if (e.button !== 0) return;
              e.stopPropagation();
              markItemPointerDown();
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
                  stroke={isSel ? "#2F3E30" : "#181A18"}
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
                    stroke={isSel ? "#2F3E30" : "#77766F"}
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
                    stroke={isSel ? "#2F3E30" : "#181A18"}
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
                stroke={isSel ? "#2F3E30" : "#6E6A63"}
                strokeWidth={isSel ? "2.2" : "1"}
                strokeDasharray={isGhost ? "4 3" : undefined}
                onPointerDown={dragStart}
                onClick={(e) => e.stopPropagation()}
                className="cursor-grab active:cursor-grabbing"
              />
            );
          })}
    </>
  );

  if (isMobile) {
    return (
      <div
        onClick={() => setSelectedTarget(null)}
        className="w-full h-full flex flex-col bg-[#F5F2EB] overflow-hidden pt-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))] pb-[max(4.25rem,calc(env(safe-area-inset-bottom)+3.75rem))]"
      >
        {/* My Room Dimensions Quick Bar (thumb-friendly wall/ceiling/desk + openings) */}
        <div
          data-my-room-dimensions="true"
          onClick={(e) => e.stopPropagation()}
          className="mx-2 mb-2 shrink-0 rounded-2xl apple-glass px-2.5 py-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold tracking-[0.05em] uppercase text-[#77766F] whitespace-nowrap">
              My Room Dimensions
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-room-add="door"
                onClick={() => addObstacle("door")}
                className="cursor-pointer h-8 px-2.5 rounded-full bg-[#F5F2EB] border border-[#D8D2C7] text-[11px] font-medium text-[#282A27] inline-flex items-center gap-0.5 active:scale-95"
              >
                <Plus className="w-3 h-3 text-[#2F3E30]" />
                <span>Door</span>
              </button>
              <button
                type="button"
                data-room-add="window"
                onClick={() => addObstacle("window")}
                className="cursor-pointer h-8 px-2.5 rounded-full bg-[#F5F2EB] border border-[#D8D2C7] text-[11px] font-medium text-[#282A27] inline-flex items-center gap-0.5 active:scale-95"
              >
                <Plus className="w-3 h-3 text-[#2F3E30]" />
                <span>Window</span>
              </button>
            </div>
          </div>

          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {/* Wall Width */}
            <div>
              <div className="mb-0.5 text-[9.5px] font-medium text-[#77766F] text-center">
                Wall Width
              </div>
              <div className="h-10 rounded-full bg-[#F5F2EB]/85 border border-[#D8D2C7]/80 flex items-center px-0.5">
                <button
                  type="button"
                  data-room-dim="wall-minus"
                  disabled={wallWidthCm <= Math.max(120, totalWidthCm)}
                  onClick={() => setWallWidthCm(wallWidthCm - 10)}
                  aria-label="Decrease wall width"
                  className="cursor-pointer disabled:opacity-35 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="flex-1 text-center text-[11px] font-semibold tabular-nums text-[#282A27]">
                  {fmt(wallWidthCm)}
                </span>
                <button
                  type="button"
                  data-room-dim="wall-plus"
                  onClick={() => setWallWidthCm(wallWidthCm + 10)}
                  aria-label="Increase wall width"
                  className="cursor-pointer w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Ceiling Height */}
            <div>
              <div className="mb-0.5 text-[9.5px] font-medium text-[#77766F] text-center">
                Ceiling
              </div>
              <div className="h-10 rounded-full bg-[#F5F2EB]/85 border border-[#D8D2C7]/80 flex items-center px-0.5">
                <button
                  type="button"
                  data-room-dim="ceiling-minus"
                  disabled={ceilingHeightCm <= 220}
                  onClick={() => setCeilingHeightCm(ceilingHeightCm - 10)}
                  aria-label="Decrease ceiling height"
                  className="cursor-pointer disabled:opacity-35 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="flex-1 text-center text-[11px] font-semibold tabular-nums text-[#282A27]">
                  {fmt(ceilingHeightCm)}
                </span>
                <button
                  type="button"
                  data-room-dim="ceiling-plus"
                  disabled={ceilingHeightCm >= 320}
                  onClick={() => setCeilingHeightCm(ceilingHeightCm + 10)}
                  aria-label="Increase ceiling height"
                  className="cursor-pointer disabled:opacity-35 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Desk Width */}
            <div>
              <div className="mb-0.5 text-[9.5px] font-medium text-[#77766F] text-center">
                Desk Width
              </div>
              <div className="h-10 rounded-full bg-[#F5F2EB]/85 border border-[#D8D2C7]/80 flex items-center px-0.5">
                <button
                  type="button"
                  data-room-dim="desk-minus"
                  onClick={() => stepDeskSize(-1)}
                  aria-label="Decrease desk width"
                  className="cursor-pointer w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="flex-1 text-center text-[11px] font-semibold tabular-nums text-[#282A27]">
                  {fmt(deskLength)}
                </span>
                <button
                  type="button"
                  data-room-dim="desk-plus"
                  onClick={() => stepDeskSize(1)}
                  aria-label="Increase desk width"
                  className="cursor-pointer w-8 h-8 rounded-full inline-flex items-center justify-center text-[#282A27]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-bleed 2D elevation filling screen width */}
        <div
          ref={boxRef}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTarget(null);
          }}
          className="ios-scroll flex-1 min-h-0 w-full overflow-x-hidden overflow-y-auto touch-pan-y"
        >
          <svg
            ref={svgRef}
            data-elevation-svg="true"
            viewBox={`0 0 ${vbW} ${vbH}`}
            width={vbW}
            height={vbH}
            className="block max-w-none select-none touch-none"
            role="img"
            aria-label="Interactive 2D Architectural Elevation"
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >
            {blueprintContent}
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => {
        if (shouldIgnoreBackgroundClick()) return;
        setSelectedTarget(null);
      }}
      className="w-full h-full flex flex-col items-center justify-center bg-[#F5F2EB] px-3 sm:px-6 pt-24 pb-40 overflow-y-auto"
    >
      <div className="w-full max-w-[780px] rounded-[20px] border border-[#181A18]/[0.08] bg-[#FAF8F4] p-4 sm:p-5 shadow-[0_12px_40px_rgba(24,26,24,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A18]/[0.08] pb-2.5 mb-2.5">
          <div>
            <div className="text-[10px] tracking-[0.18em] uppercase text-[#4A5D4B] font-medium">
              2D Elevation Blueprint · Click any module to edit, or drag to reposition
            </div>
            <div className="text-[13.5px] font-medium text-[#282A27] tabular-nums">
              {fmt(wallWidthCm)}×{fmt(ceilingHeightCm)} Wall
              {hasDesk ? ` · ${fmt(deskLength)}×${fmt(deskDepthCm)} Ref Desk ($0)` : " · Wall-Only Layout"}
              {wallBays.length > 0
                ? ` · ${wallBays.map((b) => fmt(b.widthCm)).join("+")} Columns`
                : " · Open Wall"}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hoverSnapCm && (
              <span className="px-2 py-0.5 rounded-[5px] bg-[#2F3E30] text-[#FAF8F4] text-[10.5px] tabular-nums">
                {hoverSnapCm}
              </span>
            )}
            <span className="text-[11px] text-[#77766F] tabular-nums inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#2F3E30]" />
              {wallBays.length === 0
                ? "No Wall Track"
                : mountMode === "floor_tension"
                  ? `${fmt(totalWidthCm)} W · ${fmt(ceilingHeightCm)} Tension Uprights`
                  : `${fmt(totalWidthCm)} W · ${fmt(pillarHeightCm)} Wall Uprights`}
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
          {blueprintContent}
        </svg>
      </div>
    </div>
  );
}
