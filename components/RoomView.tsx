"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ImagePlus, RotateCcw, Sparkles } from "lucide-react";
import {
  catalogData,
  catalogItemsBySku,
  getRoomPreset,
  getVariant,
  processRoomPhoto,
} from "@/lib/catalog";
import { useDeskStore } from "@/store/useDeskStore";
import { ProductIllustration } from "@/components/ProductIllustration";

gsap.registerPlugin(useGSAP);

export function RoomView() {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const customWallIsDark = useDeskStore((s) => s.customWallIsDark);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const isZooming = useDeskStore((s) => s.isZooming);
  const placedItems = useDeskStore((s) => s.placedItems);

  const setSceneMode = useDeskStore((s) => s.setSceneMode);
  const setIsZooming = useDeskStore((s) => s.setIsZooming);
  const setRoomPreset = useDeskStore((s) => s.setRoomPreset);
  const setCustomRoomPhoto = useDeskStore((s) => s.setCustomRoomPhoto);
  const clearCustomRoomPhoto = useDeskStore((s) => s.clearCustomRoomPhoto);
  const setDeskLength = useDeskStore((s) => s.setDeskLength);

  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const fadeMaskRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deskHovered, setDeskHovered] = useState(false);

  const preset = getRoomPreset(roomPresetId);
  const isDarkWall = customRoomImageUrl ? customWallIsDark : Boolean(preset.isDarkWall);
  const wallBg = customWallHex ?? preset.wallHex;
  const wallEdge = preset.wallSecondaryHex;

  const topSku = deskLength === 210 ? "RND-TOP-210" : "RND-TOP-220";
  const topItem = catalogItemsBySku[topSku];
  const frameItem = catalogItemsBySku["RND-FRM-DUAL"];
  const topVariant = getVariant(topItem, deskTopVariantId);
  const frameVariant = getVariant(frameItem, deskFrameVariantId);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".room-enter", {
          opacity: 0,
          y: 10,
          duration: 0.55,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  useGSAP(
    () => {
      if (!isZooming) return;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduced || !sceneRef.current || !hudRef.current || !fadeMaskRef.current) {
        setIsZooming(false);
        setSceneMode("desk");
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          setIsZooming(false);
          setSceneMode("desk");
        },
      });

      tl.to(
        hudRef.current,
        { opacity: 0, y: -10, duration: 0.28, ease: "power2.in" },
        0
      )
        .to(
          sceneRef.current,
          {
            scale: 2.15,
            yPercent: -7,
            transformOrigin: "50% 60%",
            duration: 0.8,
            ease: "power3.inOut",
          },
          0
        )
        .to(
          fadeMaskRef.current,
          { opacity: 1, duration: 0.25, ease: "power1.in" },
          0.55
        );
    },
    { scope: rootRef, dependencies: [isZooming] }
  );

  const handleEnterDesk = () => {
    if (isZooming) return;
    setIsZooming(true);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const processed = await processRoomPhoto(file);
    setCustomRoomPhoto(processed.dataUrl, processed.sampledHex, processed.isDark);
    e.target.value = "";
  };

  return (
    <div
      ref={rootRef}
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ backgroundColor: wallBg }}
    >
      {/* 可缩放的三维透视房间空间层 */}
      <div ref={sceneRef} className="absolute inset-0 will-change-transform">
        {/* 正面墙面背景（预设或用户上传照片） */}
        {customRoomImageUrl ? (
          <div className="absolute inset-x-0 top-0 bottom-[28%] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={customRoomImageUrl}
              alt="自定义房间墙面参考"
              className="w-full h-full object-cover opacity-85"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(246,241,231,0.12) 0%, rgba(246,241,231,0.35) 100%)",
              }}
            />
          </div>
        ) : (
          <div
            className="absolute inset-x-0 top-0 bottom-[28%] transition-colors duration-500"
            style={{
              background: `radial-gradient(ellipse at 32% 24%, rgba(255,244,224,0.32) 0%, transparent 56%), linear-gradient(180deg, ${wallBg} 0%, ${wallEdge} 100%)`,
            }}
          />
        )}

        {/* 左右墙面透视转折与暖光斜影 */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="room-sunlight" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF5E1" stopOpacity="0.34" />
              <stop offset="60%" stopColor="#F5DEC0" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#F5DEC0" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="floor-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={preset.floorPlankHex} />
              <stop offset="100%" stopColor={preset.floorHex} />
            </linearGradient>
          </defs>

          {/* 左侧透视墙体 */}
          <polygon
            points="0,0 130,68 130,648 0,740"
            fill="#24211E"
            opacity={isDarkWall ? "0.24" : "0.06"}
          />
          {/* 右侧透视墙体 */}
          <polygon
            points="1440,0 1310,68 1310,648 1440,740"
            fill="#24211E"
            opacity={isDarkWall ? "0.3" : "0.08"}
          />
          {/* 墙面踢脚线 */}
          <rect
            x="130"
            y="632"
            width="1180"
            height="16"
            fill={isDarkWall ? "#2A2724" : "#D4CBB9"}
            opacity="0.85"
          />

          {/* 透视地面 */}
          <polygon
            points="130,648 1310,648 1440,900 0,900"
            fill="url(#floor-grad)"
          />
          {/* 地板透视木纹拼缝 */}
          {[0.18, 0.34, 0.5, 0.66, 0.82].map((r, i) => {
            const topX = 130 + 1180 * r;
            const botX = 1440 * r;
            return (
              <line
                key={i}
                x1={topX}
                y1="648"
                x2={botX}
                y2="900"
                stroke="#24211E"
                strokeOpacity="0.1"
                strokeWidth="1.2"
              />
            );
          })}
          {[688, 745, 815].map((y, i) => (
            <line
              key={i}
              x1="0"
              y1={y}
              x2="1440"
              y2={y}
              stroke="#24211E"
              strokeOpacity="0.07"
              strokeWidth="1"
            />
          ))}

          {/* 暖阳窗光斜影 */}
          <polygon points="0,40 420,0 960,648 210,740" fill="url(#room-sunlight)" />
        </svg>

        {/* 房间空间尺寸水印标注 */}
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-[22%] text-center transition-colors ${
            isDarkWall ? "text-[#EFE9DE]/55" : "text-[#7A746C]/70"
          }`}
        >
          <div className="font-handwriting text-[22px] leading-none">
            {catalogData.roomSpec.dimensionsM.w}m ×{" "}
            {catalogData.roomSpec.dimensionsM.d}m Empty Studio Corner
          </div>
          <div className="mt-1 text-[10.5px] tracking-[0.22em] uppercase">
            {placedItems.length > 0
              ? `已放置 ${placedItems.length} 个桌面模块 · 点击继续搭建`
              : "2.88m × 2.63m 无桌双人电竞房样板 · 靠墙正视视角"}
          </div>
        </div>

        {/* 房间中的可交互桌板底座 */}
        <div className="room-enter absolute left-1/2 top-[60%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div
            role="button"
            tabIndex={0}
            aria-label="点击进入桌面搭建"
            onClick={handleEnterDesk}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleEnterDesk();
              }
            }}
            onMouseEnter={() => setDeskHovered(true)}
            onMouseLeave={() => setDeskHovered(false)}
            className="cursor-pointer group relative flex flex-col items-center focus:outline-none"
          >
            {/* 柔和暖光晕提示（无RGB，纯粹温暖建筑光感） */}
            <div
              className={`pointer-events-none absolute -inset-x-12 -inset-y-8 rounded-full transition-opacity duration-500 blur-2xl ${
                deskHovered ? "opacity-80" : "opacity-30"
              }`}
              style={{
                background:
                  "radial-gradient(circle, rgba(246,214,158,0.45) 0%, rgba(199,164,124,0.12) 60%, transparent 100%)",
              }}
            />

            {/* 悬停引导胶囊 */}
            <div
              className={`mb-4 inline-flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300 shadow-sm ${
                deskHovered
                  ? "bg-[#24211E] text-[#FBF8F2] border-[#24211E] -translate-y-1 shadow-md"
                  : "bg-[#FBF8F2]/92 text-[#24211E] border-[#DFD6C7]"
              }`}
            >
              <Sparkles
                className={`w-3.5 h-3.5 ${
                  deskHovered ? "text-[#C7A47C]" : "text-[#6E4B35]"
                }`}
                aria-hidden="true"
              />
              <span className="text-[12.5px] font-medium tracking-wide">
                点击进入桌面搭建 →
              </span>
            </div>

            {/* 底座组合（桌板 + 桌腿 + 地面投影） */}
            <div
              className={`relative transition-transform duration-500 ease-out ${
                deskHovered ? "scale-[1.025]" : "scale-100"
              } ${
                deskLength === 220
                  ? "w-[410px] sm:w-[540px] lg:w-[640px]"
                  : "w-[385px] sm:w-[505px] lg:w-[600px]"
              }`}
            >
              {/* 若已有摆放件，在房间视角呈现淡淡缩略剪影 */}
              <div className="relative z-20">
                <ProductIllustration item={topItem} variant={topVariant} />
              </div>
              <div className="relative z-10 -mt-[26px] sm:-mt-[32px] lg:-mt-[38px] px-[4%]">
                <ProductIllustration item={frameItem} variant={frameVariant} />
              </div>
              <div
                className="mx-auto w-[86%] h-5 -mt-3 rounded-full blur-md"
                style={{ backgroundColor: "rgba(36, 33, 30, 0.22)" }}
              />
            </div>
          </div>

          {/* 底座下方快速尺度切换 210cm / 220cm */}
          <div className="mt-4 inline-flex items-center gap-1.5 p-1 rounded-full bg-[#FBF8F2]/90 backdrop-blur-md border border-[#DFD6C7] shadow-sm">
            {([210, 220] as const).map((len) => {
              const active = deskLength === len;
              return (
                <button
                  key={len}
                  type="button"
                  onClick={() => setDeskLength(len)}
                  className={`cursor-pointer px-3.5 py-1 rounded-full text-[11.5px] tabular-nums transition-colors ${
                    active
                      ? "bg-[#24211E] text-[#FBF8F2] font-medium"
                      : "text-[#7A746C] hover:text-[#24211E]"
                  }`}
                >
                  {len} cm 桌板
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 顶部极简 HUD（不参与缩放） */}
      <div
        ref={hudRef}
        className="room-enter relative z-20 px-6 pt-5 flex flex-wrap items-center justify-between gap-4"
      >
        {/* 左侧品牌 + 3 档氛围房间一键切换 */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-full bg-[#FBF8F2]/90 backdrop-blur-md border border-[#DFD6C7] flex items-baseline gap-2.5 shadow-sm">
            <span className="font-editorial text-[20px] leading-none text-[#24211E]">
              Rendly
            </span>
            <span className="text-[10px] tracking-[0.16em] uppercase text-[#7A746C]">
              Room View · 第 1 幕
            </span>
          </div>

          <div
            role="group"
            aria-label="预设氛围房间切换"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FBF8F2]/90 backdrop-blur-md border border-[#DFD6C7] shadow-sm"
          >
            {catalogData.roomPresets.map((p) => {
              const active = !customRoomImageUrl && roomPresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRoomPreset(p.id)}
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] transition-all ${
                    active
                      ? "bg-[#24211E] text-[#FBF8F2] font-medium"
                      : "text-[#5B544C] hover:text-[#24211E]"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: p.wallHex }}
                    aria-hidden="true"
                  />
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 右侧：上传我的房间照 + 直接跳过进入 */}
        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadPhoto}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD6C7] text-[12px] text-[#24211E] hover:border-[#6E4B35] shadow-sm transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#6E4B35]" aria-hidden="true" />
            上传我的房间照
          </button>

          {customRoomImageUrl && (
            <button
              type="button"
              onClick={clearCustomRoomPhoto}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#FBF8F2]/92 backdrop-blur-md border border-[#DFD6C7] text-[11.5px] text-[#7A746C] hover:text-[#24211E] shadow-sm"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              恢复预设墙面
            </button>
          )}

          <button
            type="button"
            onClick={handleEnterDesk}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#24211E] text-[#FBF8F2] text-[12px] hover:bg-[#3A342F] shadow-sm transition-colors"
          >
            直接进入桌面
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 镜头拉近末段柔和过渡遮罩 */}
      <div
        ref={fadeMaskRef}
        className="pointer-events-none fixed inset-0 z-50 bg-[#F6F1E7] opacity-0"
      />
    </div>
  );
}
