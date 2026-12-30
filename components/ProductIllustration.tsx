"use client";

import React, { useId } from "react";
import type {
  CatalogItem,
  ProductVariant,
  RoomObstacleType,
} from "@/types/catalog";

interface ProductIllustrationProps {
  item: CatalogItem;
  variant: ProductVariant;
  className?: string;
  showDimensionRuler?: boolean;
}

function WoodGrainLines({
  isWalnut,
  x,
  y,
  w,
  h,
  clipId,
}: {
  isWalnut: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  clipId: string;
}) {
  const strokeDark = isWalnut ? "#4A2E1E" : "#A68259";
  const strokeLight = isWalnut ? "#8A6247" : "#D9BA93";

  return (
    <g clipPath={`url(#${clipId})`} opacity={isWalnut ? 0.52 : 0.45}>
      <path
        d={`M ${x - 8} ${y + h * 0.25} C ${x + w * 0.28} ${y + h * 0.05}, ${x + w * 0.62} ${y + h * 0.48}, ${x + w + 8} ${y + h * 0.22}`}
        fill="none"
        stroke={strokeDark}
        strokeWidth="1.1"
      />
      <path
        d={`M ${x - 6} ${y + h * 0.56} C ${x + w * 0.34} ${y + h * 0.72}, ${x + w * 0.68} ${y + h * 0.36}, ${x + w + 8} ${y + h * 0.62}`}
        fill="none"
        stroke={strokeLight}
        strokeWidth="0.9"
      />
      <path
        d={`M ${x - 4} ${y + h * 0.8} C ${x + w * 0.25} ${y + h * 0.68}, ${x + w * 0.75} ${y + h * 0.92}, ${x + w + 6} ${y + h * 0.78}`}
        fill="none"
        stroke={strokeDark}
        strokeWidth="0.85"
      />
      {isWalnut && (
        <ellipse
          cx={x + w * 0.34}
          cy={y + h * 0.48}
          rx={w * 0.09}
          ry={h * 0.14}
          fill="none"
          stroke={strokeDark}
          strokeWidth="0.7"
          opacity="0.55"
        />
      )}
    </g>
  );
}

export function ProductIllustration({
  item,
  variant,
  className = "",
  showDimensionRuler = false,
}: ProductIllustrationProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");

  if (item.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.imageUrl}
        alt={item.name}
        className={`w-full h-full object-contain select-none pointer-events-none ${className}`}
        draggable={false}
      />
    );
  }

  const isWalnut = variant.id === "walnut";
  const isBirch = variant.id === "birch";
  const isOak = variant.id === "oak";
  const isWood = isWalnut || isBirch || isOak;
  const isSilver = variant.id === "brushed_silver";
  const isWarmWhite = variant.id === "warm_white";

  const woodTop = isWalnut ? "#7B553C" : isBirch ? "#E3CCA8" : "#D1B088";
  const woodMid = isWalnut ? "#6E4B35" : isBirch ? "#D6BD98" : "#C7A47C";
  const woodEdge = isWalnut ? "#543726" : isBirch ? "#B99364" : "#AE8961";

  const metalLight = isSilver ? "#DFE2E6" : "#44423F";
  const metalBase = isSilver ? "#C9CDD1" : "#1F1F1F";
  const metalDark = isSilver ? "#9BA1A8" : "#121212";
  const metalStroke = isSilver ? "#8E949B" : "#4A4641";

  switch (item.category) {
    case "desk_top": {
      const is220 = item.dimensionsCm.w >= 220;
      const slabX = is220 ? 8 : 16;
      const slabW = is220 ? 284 : 268;
      return (
        <svg
          viewBox="0 0 300 46"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`top-face-${uid}`} x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stopColor={woodTop} />
              <stop offset="52%" stopColor={woodMid} />
              <stop offset="100%" stopColor={woodTop} />
            </linearGradient>
            <linearGradient id={`top-edge-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={woodMid} />
              <stop offset="100%" stopColor={woodEdge} />
            </linearGradient>
            <clipPath id={`top-clip-${uid}`}>
              <polygon
                points={`${slabX + 12},4 ${slabX + slabW - 12},4 ${slabX + slabW},25 ${slabX},25`}
              />
            </clipPath>
          </defs>
          <polygon
            points={`${slabX + 12},4 ${slabX + slabW - 12},4 ${slabX + slabW},25 ${slabX},25`}
            fill={`url(#top-face-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <WoodGrainLines
            isWalnut={isWalnut}
            x={slabX}
            y={4}
            w={slabW}
            h={21}
            clipId={`top-clip-${uid}`}
          />
          <rect
            x={slabX}
            y="25"
            width={slabW}
            height="10"
            rx="1.5"
            fill={`url(#top-edge-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <line
            x1={slabX + 2}
            y1="25.8"
            x2={slabX + slabW - 2}
            y2="25.8"
            stroke="#FFF9F0"
            strokeOpacity="0.24"
            strokeWidth="0.8"
          />
          {showDimensionRuler && (
            <>
              <line
                x1={slabX}
                y1="40"
                x2={slabX + slabW}
                y2="40"
                stroke="#7A746C"
                strokeWidth="0.75"
                strokeDasharray="2 2"
              />
              <text
                x="150"
                y="45"
                textAnchor="middle"
                fontSize="6.5"
                letterSpacing="1.1"
                fill="#7A746C"
              >
                {item.dimensionsCm.w} × {item.dimensionsCm.d} × {item.dimensionsCm.h} CM
              </text>
            </>
          )}
        </svg>
      );
    }

    case "desk_frame": {
      return (
        <svg
          viewBox="0 0 280 116"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`leg-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={metalDark} />
              <stop offset="35%" stopColor={metalLight} />
              <stop offset="70%" stopColor={metalBase} />
              <stop offset="100%" stopColor={metalDark} />
            </linearGradient>
          </defs>
          <ellipse cx="52" cy="106" rx="28" ry="4.5" fill="#24211E" opacity="0.14" />
          <ellipse cx="228" cy="106" rx="28" ry="4.5" fill="#24211E" opacity="0.14" />
          <rect x="26" y="8" width="228" height="6" rx="1.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="52" y="14" width="176" height="8" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.7" />
          <rect x="92" y="22" width="96" height="9" rx="1.5" fill={metalDark} opacity="0.78" />
          <rect x="44" y="14" width="14" height="86" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="222" y="14" width="14" height="86" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="24" y="98" width="54" height="6" rx="2" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="202" y="98" width="54" height="6" rx="2" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
        </svg>
      );
    }

    case "pillar": {
      return (
        <svg
          viewBox="0 0 48 258"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`pil-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={metalDark} />
              <stop offset="38%" stopColor={metalLight} />
              <stop offset="100%" stopColor={metalBase} />
            </linearGradient>
          </defs>
          {/* 顶帽 */}
          <rect x="17" y="6" width="14" height="4" rx="1.5" fill={metalDark} />
          {/* 细长钢立柱主杆 */}
          <rect x="19" y="10" width="10" height="226" rx="1" fill={`url(#pil-${uid})`} stroke={metalStroke} strokeWidth="0.8" />
          {/* 调节孔位点 */}
          {[34, 62, 90, 118, 146, 174, 202].map((cy) => (
            <circle key={cy} cx="24" cy={cy} r="1.4" fill={metalDark} opacity="0.55" />
          ))}
          {/* 桌面夹持 C 型底座 */}
          <rect x="11" y="234" width="26" height="6" rx="1.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="14" y="240" width="20" height="10" rx="1.5" fill={metalDark} />
          <circle cx="24" cy="245" r="2.2" fill={metalLight} opacity="0.65" />
        </svg>
      );
    }

    case "cabinet_drawer": {
      return (
        <svg viewBox="0 0 180 90" className={`w-full h-full select-none ${className}`} aria-label={item.name}>
          <rect x="14" y="10" width="152" height="70" rx="3" fill={isWood ? woodMid : metalBase} stroke={isWood ? woodEdge : metalStroke} strokeWidth="2" />
          <rect x="20" y="16" width="140" height="27" rx="1.5" fill={isWood ? woodTop : metalLight} stroke={isWood ? woodEdge : metalStroke} strokeWidth="1" />
          <rect x="20" y="47" width="140" height="27" rx="1.5" fill={isWood ? woodTop : metalLight} stroke={isWood ? woodEdge : metalStroke} strokeWidth="1" />
          <rect x="74" y="21" width="32" height="3" rx="1" fill={metalBase} />
          <rect x="74" y="52" width="32" height="3" rx="1" fill={metalBase} />
        </svg>
      );
    }

    case "cabinet_glass": {
      return (
        <svg viewBox="0 0 180 96" className={`w-full h-full select-none ${className}`} aria-label={item.name}>
          <rect x="14" y="8" width="152" height="80" rx="3" fill={woodMid} stroke={woodEdge} strokeWidth="2" />
          <rect x="20" y="14" width="140" height="68" fill="#EFEAE0" />
          <line x1="20" y1="48" x2="160" y2="48" stroke={woodEdge} strokeWidth="2" />
          <rect x="22" y="15" width="72" height="66" fill="#F8F5EE" fillOpacity="0.72" stroke="#C9CDD1" strokeWidth="1" />
          <rect x="86" y="15" width="72" height="66" fill="#EAE4D7" fillOpacity="0.58" stroke="#C9CDD1" strokeWidth="1" />
        </svg>
      );
    }

    case "slanted_shelf": {
      const fill = isWarmWhite ? "#F3EFE6" : isWood ? woodMid : metalBase;
      const stroke = isWarmWhite ? "#C8C0B4" : isWood ? woodEdge : metalStroke;
      return (
        <svg viewBox="0 0 180 96" className={`w-full h-full select-none ${className}`} aria-label={item.name}>
          <polygon points="28,16 152,16 164,74 16,74" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <rect x="44" y="24" width="44" height="44" rx="2" fill="#E8E1D3" stroke="#BDB4A4" strokeWidth="1" />
          <rect x="52" y="34" width="28" height="10" rx="1" fill="#C77D5B" opacity="0.85" />
          <rect x="98" y="28" width="38" height="40" rx="2" fill="#4A5D4B" opacity="0.88" />
          <rect x="14" y="70" width="152" height="9" rx="2" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    }

    case "rail_bar": {
      const bar = isWarmWhite ? "#F3EFE6" : isSilver ? "#C9CDD1" : "#282A27";
      const stroke = isWarmWhite ? "#BDB5A6" : isSilver ? "#8E949B" : "#121212";
      return (
        <svg viewBox="0 0 200 68" className={`w-full h-full select-none ${className}`} aria-label={item.name}>
          <rect x="18" y="18" width="10" height="24" rx="2" fill={bar} stroke={stroke} strokeWidth="1.2" />
          <rect x="172" y="18" width="10" height="24" rx="2" fill={bar} stroke={stroke} strokeWidth="1.2" />
          <rect x="22" y="27" width="156" height="8" rx="4" fill={bar} stroke={stroke} strokeWidth="1.2" />
          {[56, 100, 144].map((x) => (
            <path key={x} d={`M ${x} 35 L ${x} 46 C ${x} 52, ${x - 6} 54, ${x - 6} 48`} fill="none" stroke="#6E6A63" strokeWidth="2.2" strokeLinecap="round" />
          ))}
        </svg>
      );
    }

    case "overhead_shelf":
    case "u_shelf": {
      const isCompact = item.dimensionsCm.w < 80;
      const shelfFill = isWarmWhite ? "#F3EFE6" : isWood ? woodMid : metalBase;
      const shelfTop = isWarmWhite ? "#FAF8F4" : isWood ? woodTop : metalLight;
      const shelfStroke = isWarmWhite ? "#C8C0B4" : isWood ? woodEdge : metalStroke;
      const w = isCompact ? 168 : 236;
      const xStart = isCompact ? 16 : 12;
      const vw = isCompact ? 200 : 260;

      return (
        <svg
          viewBox={`0 0 ${vw} 62`}
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`shf-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={shelfTop} />
              <stop offset="55%" stopColor={shelfFill} />
              <stop offset="100%" stopColor={shelfStroke} />
            </linearGradient>
            <clipPath id={`shf-clip-${uid}`}>
              <polygon points={`${xStart + 8},20 ${xStart + w - 8},20 ${xStart + w},34 ${xStart},34`} />
            </clipPath>
          </defs>
          {/* U-Shelf side return lips */}
          <path d={`M ${xStart} 34 L ${xStart} 12 L ${xStart + 8} 8 L ${xStart + 8} 20 Z`} fill={shelfFill} stroke={shelfStroke} strokeWidth="0.9" />
          <path d={`M ${xStart + w} 34 L ${xStart + w} 12 L ${xStart + w - 8} 8 L ${xStart + w - 8} 20 Z`} fill={shelfFill} stroke={shelfStroke} strokeWidth="0.9" />
          {/* Rear folded flange */}
          <rect x={xStart + 8} y="8" width={w - 16} height="12" fill={shelfTop} stroke={shelfStroke} strokeWidth="0.8" />
          {/* Deck top */}
          <polygon
            points={`${xStart + 8},20 ${xStart + w - 8},20 ${xStart + w},34 ${xStart},34`}
            fill={`url(#shf-${uid})`}
            stroke={shelfStroke}
            strokeWidth="0.9"
          />
          {isWood && (
            <WoodGrainLines
              isWalnut={isWalnut}
              x={xStart}
              y={20}
              w={w}
              h={14}
              clipId={`shf-clip-${uid}`}
            />
          )}
          {/* Front deck edge */}
          <rect x={xStart} y="34" width={w} height="7.5" rx="1.2" fill={shelfFill} stroke={shelfStroke} strokeWidth="0.9" />
        </svg>
      );
    }

    case "pegboard": {
      const boardFill = isWarmWhite ? "#F2ECE1" : metalBase;
      const boardHighlight = isWarmWhite ? "#FAF7F0" : metalLight;
      const boardStroke = isWarmWhite ? "#C8C0B4" : metalStroke;
      const holeFill = isWarmWhite ? "#B7AFA3" : isSilver ? "#767C83" : "#0D0D0D";
      const cols = [24, 42, 60, 78, 96, 114, 132, 150, 168, 186];
      const rows = [22, 37, 52, 67, 82];
      return (
        <svg
          viewBox="0 0 210 108"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`peg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={boardHighlight} />
              <stop offset="55%" stopColor={boardFill} />
              <stop offset="100%" stopColor={isWarmWhite ? "#E4DDD0" : metalDark} />
            </linearGradient>
          </defs>
          <rect x="11" y="10" width="190" height="88" rx="4.5" fill="#24211E" opacity="0.1" />
          <rect
            x="9"
            y="8"
            width="192"
            height="88"
            rx="4.5"
            fill={`url(#peg-${uid})`}
            stroke={boardStroke}
            strokeWidth="1.2"
          />
          <rect
            x="13"
            y="12"
            width="184"
            height="80"
            rx="2.5"
            fill="none"
            stroke={boardHighlight}
            strokeOpacity="0.28"
            strokeWidth="0.7"
          />
          {rows.map((ry, ri) =>
            cols.map((cx, ci) => {
              const xPos = cx + (ri % 2 === 1 ? 8 : 0);
              if (xPos > 190) return null;
              return (
                <rect
                  key={`${ri}-${ci}`}
                  x={xPos - 1.4}
                  y={ry - 4.2}
                  width="2.8"
                  height="8.4"
                  rx="1.4"
                  fill={holeFill}
                />
              );
            })
          )}
        </svg>
      );
    }

    case "monitor_riser": {
      return (
        <svg
          viewBox="0 0 260 66"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`riser-top-${uid}`} x1="0" y1="0" x2="1" y2="0.15">
              <stop offset="0%" stopColor={woodTop} />
              <stop offset="50%" stopColor={woodMid} />
              <stop offset="100%" stopColor={woodEdge} />
            </linearGradient>
            <clipPath id={`riser-clip-${uid}`}>
              <polygon points="24,10 236,10 246,24 14,24" />
            </clipPath>
          </defs>
          <ellipse cx="130" cy="58" rx="108" ry="4" fill="#24211E" opacity="0.12" />
          <path d="M 36 32 L 36 55 L 54 55 L 54 51 L 42 51 L 42 32 Z" fill="#1F1F1F" />
          <path d="M 224 32 L 224 55 L 206 55 L 206 51 L 218 51 L 218 32 Z" fill="#1F1F1F" />
          <rect x="74" y="34" width="112" height="5" rx="1" fill="#2B2927" opacity="0.88" />
          <polygon
            points="24,10 236,10 246,24 14,24"
            fill={`url(#riser-top-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <WoodGrainLines
            isWalnut={isWalnut}
            x={14}
            y={10}
            w={232}
            h={14}
            clipId={`riser-clip-${uid}`}
          />
          <rect x="14" y="24" width="232" height="8" rx="1.2" fill={woodMid} stroke={woodEdge} strokeWidth="0.9" />
        </svg>
      );
    }

    case "monitor_display": {
      return (
        <svg
          viewBox="0 0 180 132"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`scr-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#35312D" />
              <stop offset="50%" stopColor="#24211E" />
              <stop offset="100%" stopColor="#1B1917" />
            </linearGradient>
            <linearGradient id={`stand-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={metalDark} />
              <stop offset="45%" stopColor={metalLight} />
              <stop offset="100%" stopColor={metalBase} />
            </linearGradient>
          </defs>
          <ellipse cx="90" cy="124" rx="42" ry="4" fill="#24211E" opacity="0.14" />
          {/* 支架立柱与底座 */}
          <rect x="82" y="92" width="16" height="29" rx="1" fill={`url(#stand-${uid})`} stroke={metalStroke} strokeWidth="0.7" />
          <rect x="54" y="119" width="72" height="5" rx="2" fill={`url(#stand-${uid})`} stroke={metalStroke} strokeWidth="0.7" />
          {/* 外边框 */}
          <rect x="14" y="10" width="152" height="86" rx="4" fill={metalBase} stroke={metalStroke} strokeWidth="1.2" />
          {/* 显示屏面板 */}
          <rect x="19" y="15" width="142" height="76" rx="2" fill={`url(#scr-${uid})`} />
          {/* 克制暖光玻璃微反光 */}
          <polygon points="26,18 94,18 48,88 22,88" fill="#FFF9F0" opacity="0.05" />
          {/* 极简桌面壁纸示意线 */}
          <circle cx="90" cy="53" r="14" fill="none" stroke="#C7A47C" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      );
    }

    case "headphone_hook": {
      return (
        <svg
          viewBox="0 0 96 96"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`hook-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={metalLight} />
              <stop offset="50%" stopColor={metalBase} />
              <stop offset="100%" stopColor={metalDark} />
            </linearGradient>
          </defs>
          <rect x="20" y="14" width="32" height="11" rx="2" fill={`url(#hook-${uid})`} stroke={metalStroke} strokeWidth="0.9" />
          <rect x="20" y="25" width="9" height="26" rx="1.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.9" />
          <circle cx="24.5" cy="19.5" r="2" fill={metalLight} />
          <path
            d="M 29 35 L 62 35 C 71 35 75 41 75 50 C 75 59 69 64 60 64 L 48 64 C 44 64 42 60 44 56"
            fill="none"
            stroke={`url(#hook-${uid})`}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 41 49 C 41 39, 66 39, 66 49"
            fill="none"
            stroke="#7A746C"
            strokeWidth="1.15"
            strokeDasharray="2.5 2.5"
          />
          <rect x="37" y="49" width="6.5" height="14" rx="3" fill="none" stroke="#7A746C" strokeWidth="1.15" strokeDasharray="2.5 2" />
          <rect x="63.5" y="49" width="6.5" height="14" rx="3" fill="none" stroke="#7A746C" strokeWidth="1.15" strokeDasharray="2.5 2" />
        </svg>
      );
    }

    case "small_hook": {
      return (
        <svg
          viewBox="0 0 64 72"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <rect x="22" y="12" width="20" height="9" rx="2" fill={metalBase} stroke={metalStroke} strokeWidth="0.9" />
          <path
            d="M 32 21 L 32 45 C 32 54, 44 55, 45 45 L 45 38"
            fill="none"
            stroke={metalBase}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="16.5" r="1.8" fill={metalLight} />
        </svg>
      );
    }

    case "storage_box": {
      const boxFill = isWarmWhite ? "#F2ECE1" : metalBase;
      const boxDark = isWarmWhite ? "#D6CEBF" : metalDark;
      const boxStroke = isWarmWhite ? "#BDB5A7" : metalStroke;
      return (
        <svg
          viewBox="0 0 108 82"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          {/* 盒内文具小剪影 */}
          <rect x="24" y="14" width="6" height="24" rx="1.5" fill="#C7A47C" transform="rotate(-10 27 26)" />
          <rect x="36" y="12" width="4" height="26" rx="1.5" fill="#7A746C" />
          <rect x="66" y="16" width="18" height="22" rx="1.5" fill="#E6DDD0" stroke="#BEB4A5" strokeWidth="0.7" />
          {/* 盒子主体 */}
          <rect x="14" y="28" width="80" height="44" rx="4" fill={boxFill} stroke={boxStroke} strokeWidth="1.1" />
          <rect x="14" y="28" width="80" height="6" rx="2" fill={boxDark} opacity="0.32" />
          <line x1="22" y1="42" x2="86" y2="42" stroke={isWarmWhite ? "#D2C9BA" : "#353331"} strokeWidth="0.8" />
        </svg>
      );
    }

    case "mini_plant": {
      const potFill = variant.id === "terracotta" ? "#B67B5B" : "#2D2B29";
      const potDark = variant.id === "terracotta" ? "#915B3E" : "#1C1A19";
      return (
        <svg
          viewBox="0 0 88 108"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <ellipse cx="44" cy="98" rx="22" ry="4" fill="#24211E" opacity="0.12" />
          {/* 枝干 */}
          <path d="M 44 64 Q 42 44 32 28" fill="none" stroke="#5A4B3C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 44 64 Q 48 40 58 24" fill="none" stroke="#5A4B3C" strokeWidth="2" strokeLinecap="round" />
          <path d="M 44 50 Q 44 32 45 16" fill="none" stroke="#5A4B3C" strokeWidth="1.8" strokeLinecap="round" />
          {/* 哑光橄榄绿叶片 */}
          <ellipse cx="28" cy="32" rx="8" ry="3.5" transform="rotate(-32 28 32)" fill="#7B8C6E" />
          <ellipse cx="36" cy="24" rx="7.5" ry="3.2" transform="rotate(25 36 24)" fill="#8B9D7D" />
          <ellipse cx="45" cy="18" rx="7" ry="3.2" transform="rotate(-70 45 18)" fill="#6C7D60" />
          <ellipse cx="56" cy="26" rx="8" ry="3.5" transform="rotate(28 56 26)" fill="#7B8C6E" />
          <ellipse cx="62" cy="36" rx="7.5" ry="3.2" transform="rotate(-18 62 36)" fill="#8B9D7D" />
          <ellipse cx="34" cy="44" rx="7" ry="3.2" transform="rotate(-22 34 44)" fill="#6C7D60" />
          <ellipse cx="52" cy="42" rx="7" ry="3.2" transform="rotate(35 52 42)" fill="#7B8C6E" />
          {/* 陶盆 */}
          <polygon points="24,62 64,62 58,95 30,95" fill={potFill} stroke={potDark} strokeWidth="1" />
          <rect x="22" y="57" width="44" height="6" rx="2" fill={potFill} stroke={potDark} strokeWidth="1" />
        </svg>
      );
    }

    case "desk_tray": {
      const isWoodTray = variant.id === "walnut";
      const bodyTop = isWoodTray ? woodTop : "#2D2C2B";
      const bodyBase = isWoodTray ? woodMid : "#1F1F1F";
      const bodyEdge = isWoodTray ? woodEdge : "#121212";
      const wellFill = isWoodTray ? "#4D3323" : "#151515";
      return (
        <svg
          viewBox="0 0 176 72"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`tray-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor={bodyTop} />
              <stop offset="100%" stopColor={bodyBase} />
            </linearGradient>
          </defs>
          <ellipse cx="88" cy="62" rx="66" ry="5" fill="#24211E" opacity="0.12" />
          <rect x="20" y="18" width="136" height="40" rx="8" fill={bodyEdge} />
          <rect x="20" y="13" width="136" height="40" rx="8" fill={`url(#tray-${uid})`} stroke={bodyEdge} strokeWidth="1" />
          <rect x="28" y="20" width="74" height="26" rx="4.5" fill={wellFill} opacity="0.88" />
          <rect x="110" y="20" width="38" height="26" rx="4.5" fill={wellFill} opacity="0.88" />
          <line x1="38" y1="33" x2="90" y2="33" stroke="#C9CDD1" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    }

    case "life_prop": {
      if (item.sku_id === "RND-PROP-PS5") {
        const isBlack = variant.id === "matte_black";
        const shell = isBlack ? "#272926" : "#F3EFE6";
        const edge = isBlack ? "#181917" : "#D6CFC1";
        return (
          <svg
            viewBox="0 0 120 120"
            className={`w-full h-full select-none ${className}`}
            aria-label={item.name}
          >
            <ellipse cx="60" cy="106" rx="30" ry="4.5" fill="#24211E" opacity="0.14" />
            <rect x="46" y="18" width="28" height="82" rx="4" fill="#1E201D" />
            <path d="M 42 15 C 44 45 44 75 43 102 L 50 100 L 50 17 Z" fill={shell} stroke={edge} strokeWidth="0.9" />
            <path d="M 78 15 C 76 45 76 75 77 102 L 70 100 L 70 17 Z" fill={shell} stroke={edge} strokeWidth="0.9" />
            <line x1="48" y1="24" x2="48" y2="52" stroke="#4D78A8" strokeWidth="1.4" opacity="0.7" />
            <rect x="38" y="99" width="44" height="5" rx="2.5" fill="#282A27" />
          </svg>
        );
      }

      if (item.sku_id === "RND-PROP-PC") {
        const isSilver = variant.id === "brushed_silver";
        const chassis = isSilver ? "#C9CDD1" : "#262825";
        const stroke = isSilver ? "#92979D" : "#181917";
        return (
          <svg
            viewBox="0 0 130 120"
            className={`w-full h-full select-none ${className}`}
            aria-label={item.name}
          >
            <ellipse cx="65" cy="104" rx="38" ry="5" fill="#24211E" opacity="0.14" />
            <rect x="35" y="20" width="60" height="78" rx="4" fill={chassis} stroke={stroke} strokeWidth="1.2" />
            <rect x="41" y="26" width="48" height="54" rx="2" fill="#181917" opacity="0.55" />
            <rect x="43" y="83" width="44" height="9" rx="1.5" fill="#805536" />
            <circle cx="84" cy="30" r="2" fill="#C77D5B" />
            <rect x="40" y="98" width="8" height="4" rx="1" fill="#181917" />
            <rect x="82" y="98" width="8" height="4" rx="1" fill="#181917" />
          </svg>
        );
      }

      if (item.sku_id === "RND-PROP-TURNTABLE") {
        const plinth = variant.id === "walnut" ? "#7B553C" : "#242623";
        const stroke = variant.id === "walnut" ? "#543726" : "#141513";
        return (
          <svg
            viewBox="0 0 160 110"
            className={`w-full h-full select-none ${className}`}
            aria-label={item.name}
          >
            <ellipse cx="80" cy="92" rx="64" ry="5" fill="#24211E" opacity="0.12" />
            <rect x="20" y="54" width="120" height="32" rx="4" fill={plinth} stroke={stroke} strokeWidth="1.2" />
            <ellipse cx="66" cy="52" rx="36" ry="9" fill="#20211F" stroke="#5A5D58" strokeWidth="1" />
            <ellipse cx="66" cy="51" rx="11" ry="3" fill="#C77D5B" />
            <ellipse cx="66" cy="51" rx="2.5" ry="1" fill="#D8D2C7" />
            <rect x="112" y="47" width="16" height="8" rx="2" fill="#C9CDD1" />
            <path d="M 120 50 L 106 58 L 96 57" fill="none" stroke="#C9CDD1" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );
      }

      // Hardcover art books stack
      const spine1 = variant.id === "moss_neutral" ? "#71816E" : "#C77D5B";
      const spine2 = variant.id === "moss_neutral" ? "#34483A" : "#805536";
      const spine3 = "#E4DED2";
      return (
        <svg
          viewBox="0 0 140 110"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <ellipse cx="70" cy="94" rx="48" ry="5" fill="#24211E" opacity="0.12" />
          <rect x="30" y="72" width="80" height="18" rx="2" fill={spine2} stroke="#282A27" strokeWidth="0.9" />
          <rect x="34" y="55" width="72" height="16" rx="2" fill={spine1} stroke="#282A27" strokeWidth="0.9" />
          <rect x="38" y="38" width="64" height="16" rx="2" fill={spine3} stroke="#77766F" strokeWidth="0.9" />
          <line x1="42" y1="63" x2="88" y2="63" stroke="#F6F3EC" strokeWidth="1.2" opacity="0.55" />
          <line x1="46" y1="46" x2="82" y2="46" stroke="#282A27" strokeWidth="1" opacity="0.4" />
        </svg>
      );
    }

    case "ambient_gear": {
      if (item.isOwnedPlaceholder) {
        const isCream = variant.id === "cream_brass";
        const cabBody = isCream ? "#EAE2D3" : "#24211E";
        const cabEdge = isCream ? "#CFC5B4" : "#141311";
        const grilleBg = isCream ? "#C5B9A5" : "#2E2B28";
        const grilleDot = isCream ? "#A3947E" : "#181614";
        const brass = "#C4A265";
        return (
          <svg
            viewBox="0 0 168 106"
            className={`w-full h-full select-none ${className}`}
            aria-label={item.name}
          >
            <defs>
              <pattern id={`weave-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill={grilleBg} />
                <circle cx="2" cy="2" r="1" fill={grilleDot} opacity="0.55" />
                <circle cx="5" cy="5" r="1" fill={grilleDot} opacity="0.45" />
              </pattern>
            </defs>
            <ellipse cx="84" cy="95" rx="60" ry="5" fill="#24211E" opacity="0.14" />
            <rect x="36" y="14" width="96" height="7" rx="2" fill={brass} opacity="0.88" />
            <circle cx="58" cy="13" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <circle cx="74" cy="13" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <circle cx="90" cy="13" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <rect x="106" y="11" width="7" height="4" rx="1" fill="#8D713F" />
            <rect x="24" y="18" width="120" height="72" rx="7" fill={cabBody} stroke={cabEdge} strokeWidth="1.5" />
            <rect x="31" y="25" width="106" height="50" rx="4" fill={`url(#weave-${uid})`} stroke={brass} strokeWidth="1" />
            <rect x="31" y="77" width="106" height="4.5" rx="1.5" fill={brass} />
            <text
              x="84"
              y="54"
              textAnchor="middle"
              fontSize="13"
              fontStyle="italic"
              fontWeight="600"
              fill={isCream ? "#5A4E3C" : "#F3EDE2"}
            >
              Marshall
            </text>
          </svg>
        );
      }

      return (
        <svg
          viewBox="0 0 136 128"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <radialGradient id={`warm-glow-${uid}`} cx="50%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#F8D89C" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#F3C97A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F3C97A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`lamp-metal-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={metalDark} />
              <stop offset="45%" stopColor={metalLight} />
              <stop offset="100%" stopColor={metalBase} />
            </linearGradient>
          </defs>
          <polygon points="80,38 124,116 36,116" fill={`url(#warm-glow-${uid})`} />
          <ellipse cx="52" cy="116" rx="28" ry="4.5" fill="#24211E" opacity="0.14" />
          <ellipse cx="48" cy="112" rx="22" ry="4.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.9" />
          <rect x="30" y="107" width="36" height="5.5" rx="2.5" fill={`url(#lamp-metal-${uid})`} />
          <path
            d="M 44 108 L 38 64 L 64 28 L 84 34"
            fill="none"
            stroke={`url(#lamp-metal-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="64" r="3.4" fill="#B89763" />
          <circle cx="64" cy="28" r="3.4" fill="#B89763" />
          <path d="M 72 32 L 100 32 L 108 50 L 64 50 Z" fill={`url(#lamp-metal-${uid})`} stroke={metalStroke} strokeWidth="0.9" />
          <ellipse cx="86" cy="50" rx="18" ry="3.2" fill="#FBE1A8" />
        </svg>
      );
    }
  }
}

export function ObstacleIllustration({
  type,
  className = "",
}: {
  type: RoomObstacleType;
  className?: string;
}) {
  if (type === "door") {
    return (
      <svg viewBox="0 0 120 120" className={`w-full h-full ${className}`} aria-label="Door">
        <rect x="34" y="14" width="52" height="92" rx="2" fill="#EAE6DD" stroke="#282A27" strokeWidth="2" />
        <rect x="40" y="20" width="40" height="86" fill="#D4C1A5" stroke="#805536" strokeWidth="1" />
        <rect x="46" y="28" width="28" height="32" rx="1" fill="none" stroke="#805536" strokeWidth="0.9" opacity="0.6" />
        <circle cx="73" cy="64" r="3" fill="#34483A" />
      </svg>
    );
  }
  if (type === "window") {
    return (
      <svg viewBox="0 0 140 120" className={`w-full h-full ${className}`} aria-label="Window">
        <rect x="20" y="22" width="100" height="72" rx="2" fill="#DCE5E8" stroke="#282A27" strokeWidth="2" />
        <line x1="70" y1="22" x2="70" y2="94" stroke="#282A27" strokeWidth="1.8" />
        <line x1="20" y1="58" x2="120" y2="58" stroke="#282A27" strokeWidth="1.2" opacity="0.55" />
        <rect x="16" y="94" width="108" height="6" rx="1.5" fill="#D8D2C7" stroke="#77766F" strokeWidth="1" />
      </svg>
    );
  }
  if (type === "bay_window") {
    return (
      <svg viewBox="0 0 150 120" className={`w-full h-full ${className}`} aria-label="Bay Window">
        <polygon points="18,22 36,16 114,16 132,22 132,90 114,96 36,96 18,90" fill="#DCE5E8" stroke="#282A27" strokeWidth="2" />
        <line x1="36" y1="16" x2="36" y2="96" stroke="#282A27" strokeWidth="1.5" />
        <line x1="114" y1="16" x2="114" y2="96" stroke="#282A27" strokeWidth="1.5" />
        <line x1="75" y1="16" x2="75" y2="96" stroke="#77766F" strokeWidth="1.1" strokeDasharray="3 2" />
        <rect x="14" y="90" width="122" height="10" rx="2" fill="#E4DED2" stroke="#282A27" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className={`w-full h-full ${className}`} aria-label="Power Outlet">
      <rect x="34" y="34" width="52" height="52" rx="6" fill="#F6F3EC" stroke="#282A27" strokeWidth="1.8" />
      <rect x="44" y="45" width="32" height="12" rx="2" fill="#E4DED2" stroke="#77766F" strokeWidth="0.9" />
      <rect x="44" y="63" width="32" height="12" rx="2" fill="#E4DED2" stroke="#77766F" strokeWidth="0.9" />
      <circle cx="54" cy="51" r="1.8" fill="#282A27" />
      <circle cx="66" cy="51" r="1.8" fill="#282A27" />
      <circle cx="54" cy="69" r="1.8" fill="#282A27" />
      <circle cx="66" cy="69" r="1.8" fill="#282A27" />
    </svg>
  );
}
