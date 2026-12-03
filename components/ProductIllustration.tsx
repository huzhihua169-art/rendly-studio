"use client";

import React, { useId } from "react";
import type { CatalogItem, ProductVariant } from "@/types/catalog";

interface ProductIllustrationProps {
  item: CatalogItem;
  variant: ProductVariant;
  className?: string;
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
  const isSilver = variant.id === "brushed_silver";
  const isWarmWhite = variant.id === "warm_white";

  const woodTop = isWalnut ? "#7B553C" : "#D1B088";
  const woodMid = isWalnut ? "#6E4B35" : "#C7A47C";
  const woodEdge = isWalnut ? "#543726" : "#AE8961";

  const metalLight = isSilver ? "#DFE2E6" : "#343331";
  const metalBase = isSilver ? "#C9CDD1" : "#1F1F1F";
  const metalDark = isSilver ? "#9BA1A8" : "#121212";
  const metalStroke = isSilver ? "#8E949B" : "#111111";

  switch (item.category) {
    case "desk_top": {
      const is220 = item.dimensionsCm.w >= 220;
      const slabX = is220 ? 12 : 20;
      const slabW = is220 ? 276 : 260;
      return (
        <svg
          viewBox="0 0 300 96"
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
                points={`${slabX + 14},22 ${slabX + slabW - 14},22 ${slabX + slabW},48 ${slabX},48`}
              />
            </clipPath>
          </defs>
          {/* 桌面柔和地面投影 */}
          <ellipse cx="150" cy="76" rx={slabW * 0.44} ry="7" fill="#24211E" opacity="0.08" />
          {/* 正视微俯顶面 */}
          <polygon
            points={`${slabX + 14},22 ${slabX + slabW - 14},22 ${slabX + slabW},48 ${slabX},48`}
            fill={`url(#top-face-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <WoodGrainLines
            isWalnut={isWalnut}
            x={slabX}
            y={22}
            w={slabW}
            h={26}
            clipId={`top-clip-${uid}`}
          />
          {/* 桌板前立面厚度 (3.2cm) */}
          <rect
            x={slabX}
            y="48"
            width={slabW}
            height="12"
            rx="1.5"
            fill={`url(#top-edge-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          {/* 倒角高光细线 */}
          <line
            x1={slabX + 2}
            y1="48.8"
            x2={slabX + slabW - 2}
            y2="48.8"
            stroke="#FFF9F0"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />
          {/* 尺寸标注标尺 */}
          <line x1={slabX} y1="70" x2={slabX + slabW} y2="70" stroke="#7A746C" strokeWidth="0.75" strokeDasharray="2 2" />
          <line x1={slabX} y1="66" x2={slabX} y2="74" stroke="#7A746C" strokeWidth="0.8" />
          <line x1={slabX + slabW} y1="66" x2={slabX + slabW} y2="74" stroke="#7A746C" strokeWidth="0.8" />
          <text
            x="150"
            y="84"
            textAnchor="middle"
            fontSize="9"
            letterSpacing="1.2"
            fill="#7A746C"
          >
            {item.dimensionsCm.w} × {item.dimensionsCm.d} × {item.dimensionsCm.h} CM
          </text>
        </svg>
      );
    }

    case "desk_frame": {
      return (
        <svg
          viewBox="0 0 280 128"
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
          {/* 双脚投影 */}
          <ellipse cx="52" cy="112" rx="28" ry="4.5" fill="#24211E" opacity="0.1" />
          <ellipse cx="228" cy="112" rx="28" ry="4.5" fill="#24211E" opacity="0.1" />
          {/* 顶部托臂翼板 */}
          <rect x="26" y="18" width="228" height="6" rx="1.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          {/* 横向加固纵梁 */}
          <rect x="52" y="24" width="176" height="8" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.7" />
          {/* 中部理线槽剪影 */}
          <rect x="92" y="32" width="96" height="9" rx="1.5" fill={metalDark} opacity="0.78" />
          {/* 左承重方管立柱 */}
          <rect x="44" y="24" width="14" height="82" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="47" y="42" width="8" height="44" fill={metalLight} opacity="0.22" />
          {/* 右承重方管立柱 */}
          <rect x="222" y="24" width="14" height="82" rx="1" fill={`url(#leg-${uid})`} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="225" y="42" width="8" height="44" fill={metalLight} opacity="0.22" />
          {/* 底部 T 型脚座与微调脚垫 */}
          <rect x="24" y="104" width="54" height="6" rx="2" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="202" y="104" width="54" height="6" rx="2" fill={metalBase} stroke={metalStroke} strokeWidth="0.8" />
          <rect x="28" y="110" width="8" height="3" rx="1" fill={metalDark} />
          <rect x="66" y="110" width="8" height="3" rx="1" fill={metalDark} />
          <rect x="206" y="110" width="8" height="3" rx="1" fill={metalDark} />
          <rect x="244" y="110" width="8" height="3" rx="1" fill={metalDark} />
          {/* 铆钉细节 */}
          <circle cx="51" cy="29" r="1.4" fill={metalLight} />
          <circle cx="229" cy="29" r="1.4" fill={metalLight} />
        </svg>
      );
    }

    case "monitor_riser": {
      return (
        <svg
          viewBox="0 0 260 88"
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
              <polygon points="28,24 232,24 242,38 18,38" />
            </clipPath>
          </defs>
          <ellipse cx="130" cy="70" rx="104" ry="5" fill="#24211E" opacity="0.08" />
          {/* 钢制底脚 */}
          <path d="M 38 45 L 38 66 L 56 66 L 56 62 L 44 62 L 44 45 Z" fill="#1F1F1F" />
          <path d="M 222 45 L 222 66 L 204 66 L 204 62 L 216 62 L 216 45 Z" fill="#1F1F1F" />
          {/* 内嵌金属托盘层 */}
          <rect x="74" y="47" width="112" height="5" rx="1" fill="#2B2927" opacity="0.88" />
          {/* 木质顶面 */}
          <polygon
            points="28,24 232,24 242,38 18,38"
            fill={`url(#riser-top-${uid})`}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <WoodGrainLines
            isWalnut={isWalnut}
            x={18}
            y={24}
            w={224}
            h={14}
            clipId={`riser-clip-${uid}`}
          />
          {/* 前立面 */}
          <rect
            x="18"
            y="38"
            width="224"
            height="7.5"
            rx="1.2"
            fill={woodMid}
            stroke={woodEdge}
            strokeWidth="0.9"
          />
          <line x1="20" y1="38.8" x2="240" y2="38.8" stroke="#FFF8ED" strokeOpacity="0.2" strokeWidth="0.7" />
        </svg>
      );
    }

    case "pegboard": {
      const boardFill = isWarmWhite ? "#F2ECE1" : metalBase;
      const boardHighlight = isWarmWhite ? "#FAF7F0" : metalLight;
      const boardStroke = isWarmWhite ? "#C8C0B4" : metalStroke;
      const holeFill = isWarmWhite ? "#B7AFA3" : isSilver ? "#767C83" : "#0D0D0D";
      const cols = [36, 56, 76, 96, 116, 136, 156, 176, 196];
      const rows = [28, 44, 60, 76, 92];
      return (
        <svg
          viewBox="0 0 232 124"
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
          {/* 底部夹具支架 */}
          <rect x="44" y="104" width="10" height="12" rx="1" fill={isWarmWhite ? "#5E5A54" : metalDark} />
          <rect x="178" y="104" width="10" height="12" rx="1" fill={isWarmWhite ? "#5E5A54" : metalDark} />
          {/* 阴影 */}
          <rect x="23" y="17" width="188" height="90" rx="4" fill="#24211E" opacity="0.09" />
          {/* 主面板 */}
          <rect
            x="20"
            y="14"
            width="192"
            height="90"
            rx="4"
            fill={`url(#peg-${uid})`}
            stroke={boardStroke}
            strokeWidth="1.2"
          />
          <rect
            x="24"
            y="18"
            width="184"
            height="82"
            rx="2.5"
            fill="none"
            stroke={boardHighlight}
            strokeOpacity="0.3"
            strokeWidth="0.7"
          />
          {/* 规整冲孔阵列 */}
          {rows.map((ry, ri) =>
            cols.map((cx, ci) =>
              ri === 2 && (ci === 2 || ci === 6) ? (
                <rect
                  key={`${ri}-${ci}`}
                  x={cx - 6}
                  y={ry - 2}
                  width="12"
                  height="4"
                  rx="2"
                  fill={holeFill}
                />
              ) : (
                <circle
                  key={`${ri}-${ci}`}
                  cx={cx}
                  cy={ry}
                  r="2.4"
                  fill={holeFill}
                />
              )
            )
          )}
          {/* 小挂盒附件示意 */}
          <rect
            x="130"
            y="64"
            width="42"
            height="20"
            rx="2"
            fill={isWarmWhite ? "#E5DEC9" : metalLight}
            stroke={boardStroke}
            strokeWidth="0.9"
          />
        </svg>
      );
    }

    case "overhead_shelf": {
      const isWoodShelf = isWalnut;
      const shelfFill = isWoodShelf ? woodMid : metalBase;
      const shelfTop = isWoodShelf ? woodTop : metalLight;
      const shelfStroke = isWoodShelf ? woodEdge : metalStroke;
      return (
        <svg
          viewBox="0 0 250 108"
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
              <polygon points="30,20 220,20 228,31 22,31" />
            </clipPath>
          </defs>
          {/* 细钢立柱 */}
          <rect x="44" y="34" width="6" height="58" fill="#1F1F1F" />
          <rect x="200" y="34" width="6" height="58" fill="#1F1F1F" />
          {/* 底部夹持底座 */}
          <path d="M 38 90 L 56 90 L 56 97 L 38 97 Z" fill="#141414" />
          <path d="M 194 90 L 212 90 L 212 97 L 194 97 Z" fill="#141414" />
          {/* 层板顶面与前折边 */}
          <polygon
            points="30,20 220,20 228,31 22,31"
            fill={`url(#shf-${uid})`}
            stroke={shelfStroke}
            strokeWidth="0.9"
          />
          {isWoodShelf && (
            <WoodGrainLines
              isWalnut={true}
              x={22}
              y={20}
              w={206}
              h={11}
              clipId={`shf-clip-${uid}`}
            />
          )}
          <rect
            x="22"
            y="31"
            width="206"
            height="6.5"
            rx="1"
            fill={shelfFill}
            stroke={shelfStroke}
            strokeWidth="0.9"
          />
          {/* 后挡沿细节 */}
          <rect x="32" y="16" width="186" height="4" rx="1" fill="#1F1F1F" opacity="0.85" />
        </svg>
      );
    }

    case "headphone_hook": {
      return (
        <svg
          viewBox="0 0 112 112"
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
          <ellipse cx="56" cy="94" rx="20" ry="4" fill="#24211E" opacity="0.08" />
          {/* 夹持/背板固定座 */}
          <rect x="26" y="20" width="38" height="12" rx="2" fill={`url(#hook-${uid})`} stroke={metalStroke} strokeWidth="0.9" />
          <rect x="26" y="32" width="10" height="28" rx="1.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.9" />
          {/* 旋钮/磁吸定位销 */}
          <circle cx="31" cy="26" r="2.2" fill={metalLight} />
          {/* 折弯支撑臂与硅胶防滑弧面 */}
          <path
            d="M 36 42 L 72 42 C 82 42 86 48 86 58 C 86 67 80 72 70 72 L 56 72 C 52 72 50 68 52 64"
            fill="none"
            stroke={`url(#hook-${uid})`}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          {/* 顶部硅胶衬垫高光 */}
          <path
            d="M 48 39 L 73 39 C 80 39 84 43 85 48"
            fill="none"
            stroke={metalLight}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* 极简耳机轮廓示意 */}
          <path
            d="M 48 56 C 48 45, 76 45, 76 56"
            fill="none"
            stroke="#7A746C"
            strokeWidth="1.2"
            strokeDasharray="2.5 2.5"
          />
          <rect x="44" y="56" width="7" height="15" rx="3" fill="none" stroke="#7A746C" strokeWidth="1.2" strokeDasharray="2.5 2" />
          <rect x="73" y="56" width="7" height="15" rx="3" fill="none" stroke="#7A746C" strokeWidth="1.2" strokeDasharray="2.5 2" />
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
          viewBox="0 0 180 96"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <linearGradient id={`tray-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor={bodyTop} />
              <stop offset="100%" stopColor={bodyBase} />
            </linearGradient>
            <clipPath id={`tray-clip-${uid}`}>
              <rect x="24" y="24" width="132" height="44" rx="8" />
            </clipPath>
          </defs>
          <ellipse cx="90" cy="78" rx="68" ry="6" fill="#24211E" opacity="0.1" />
          {/* 托盘外廓底厚 */}
          <rect x="22" y="28" width="136" height="46" rx="9" fill={bodyEdge} />
          {/* 托盘顶面 */}
          <rect
            x="22"
            y="22"
            width="136"
            height="46"
            rx="9"
            fill={`url(#tray-${uid})`}
            stroke={bodyEdge}
            strokeWidth="1"
          />
          {isWoodTray && (
            <WoodGrainLines
              isWalnut={true}
              x={22}
              y={22}
              w={136}
              h={46}
              clipId={`tray-clip-${uid}`}
            />
          )}
          {/* 双内凹收纳槽 */}
          <rect x="30" y="30" width="74" height="30" rx="5" fill={wellFill} opacity="0.88" />
          <rect x="112" y="30" width="38" height="30" rx="5" fill={wellFill} opacity="0.88" />
          {/* 槽内精细金属笔轮廓 */}
          <line x1="40" y1="45" x2="92" y2="45" stroke="#C9CDD1" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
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
            viewBox="0 0 176 116"
            className={`w-full h-full select-none ${className}`}
            aria-label={item.name}
          >
            <defs>
              <pattern
                id={`weave-${uid}`}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
              >
                <rect width="6" height="6" fill={grilleBg} />
                <circle cx="2" cy="2" r="1" fill={grilleDot} opacity="0.55" />
                <circle cx="5" cy="5" r="1" fill={grilleDot} opacity="0.45" />
              </pattern>
            </defs>
            <ellipse cx="88" cy="100" rx="64" ry="6" fill="#24211E" opacity="0.11" />
            {/* 顶部黄铜旋钮控制板 */}
            <rect x="40" y="18" width="96" height="7" rx="2" fill={brass} opacity="0.88" />
            <circle cx="62" cy="17" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <circle cx="78" cy="17" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <circle cx="94" cy="17" r="3" fill={brass} stroke="#8D713F" strokeWidth="0.7" />
            <rect x="110" y="15" width="7" height="4" rx="1" fill="#8D713F" />
            {/* 音箱外箱体 */}
            <rect
              x="28"
              y="22"
              width="120"
              height="74"
              rx="7"
              fill={cabBody}
              stroke={cabEdge}
              strokeWidth="1.5"
            />
            {/* 网面 */}
            <rect
              x="35"
              y="29"
              width="106"
              height="52"
              rx="4"
              fill={`url(#weave-${uid})`}
              stroke={brass}
              strokeWidth="1"
            />
            {/* 底部黄铜饰条 */}
            <rect x="35" y="83" width="106" height="4.5" rx="1.5" fill={brass} />
            {/* 经典品牌手写铭牌剪影 */}
            <text
              x="88"
              y="58"
              textAnchor="middle"
              fontSize="13"
              fontStyle="italic"
              fontWeight="600"
              fill={isCream ? "#5A4E3C" : "#F3EDE2"}
              letterSpacing="0.5"
            >
              Marshall
            </text>
            {/* 橡胶支脚 */}
            <rect x="36" y="96" width="12" height="3" rx="1" fill="#24211E" />
            <rect x="128" y="96" width="12" height="3" rx="1" fill="#24211E" />
          </svg>
        );
      }

      // 暖光建筑桌灯
      return (
        <svg
          viewBox="0 0 144 136"
          className={`w-full h-full select-none ${className}`}
          aria-label={item.name}
        >
          <defs>
            <radialGradient id={`warm-glow-${uid}`} cx="50%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#F8D89C" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#F3C97A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F3C97A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`lamp-metal-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={metalDark} />
              <stop offset="45%" stopColor={metalLight} />
              <stop offset="100%" stopColor={metalBase} />
            </linearGradient>
          </defs>
          {/* 2700K 柔和暖光晕 */}
          <polygon points="82,42 126,118 38,118" fill={`url(#warm-glow-${uid})`} />
          <ellipse cx="64" cy="118" rx="34" ry="5" fill="#24211E" opacity="0.1" />
          {/* 灯座 */}
          <ellipse cx="52" cy="114" rx="22" ry="4.5" fill={metalBase} stroke={metalStroke} strokeWidth="0.9" />
          <rect x="34" y="109" width="36" height="5.5" rx="2.5" fill={`url(#lamp-metal-${uid})`} />
          {/* 建筑折臂灯杆 */}
          <path
            d="M 48 110 L 42 66 L 68 30 L 88 36"
            fill="none"
            stroke={`url(#lamp-metal-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 黄铜关节 */}
          <circle cx="42" cy="66" r="3.4" fill="#B89763" />
          <circle cx="68" cy="30" r="3.4" fill="#B89763" />
          {/* 灯罩 */}
          <path
            d="M 76 34 L 104 34 L 112 52 L 68 52 Z"
            fill={`url(#lamp-metal-${uid})`}
            stroke={metalStroke}
            strokeWidth="0.9"
          />
          {/* 暖光灯丝内壁 */}
          <ellipse cx="90" cy="52" rx="18" ry="3.2" fill="#FBE1A8" />
        </svg>
      );
    }
  }
}
