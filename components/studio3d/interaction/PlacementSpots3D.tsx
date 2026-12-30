"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { computePlacementSpots } from "@/lib/building/placementSpots";
import { useDeskStore } from "@/store/useDeskStore";

let sharedSlotTexture: THREE.CanvasTexture | null = null;
const columnTextureCache = new Map<string, THREE.CanvasTexture>();

function drawPlusBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  // Soft warm-green outer halo
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius * 1.85);
  glow.addColorStop(0, "rgba(127, 174, 137, 0.38)");
  glow.addColorStop(0.6, "rgba(127, 174, 137, 0.18)");
  glow.addColorStop(1, "rgba(127, 174, 137, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.85, 0, Math.PI * 2);
  ctx.fill();

  // Outer green ring
  ctx.fillStyle = "#2F3E30";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner warm cream disc
  ctx.fillStyle = "#FAF8F4";
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.84, 0, Math.PI * 2);
  ctx.fill();

  // Crisp "+" symbol
  ctx.fillStyle = "#2F3E30";
  const barLen = radius * 0.92;
  const barThick = radius * 0.2;
  const r = barThick / 2;
  ctx.beginPath();
  ctx.roundRect(cx - barLen / 2, cy - barThick / 2, barLen, barThick, r);
  ctx.roundRect(cx - barThick / 2, cy - barLen / 2, barThick, barLen, r);
  ctx.fill();
}

function getSlotBadgeTexture(): THREE.CanvasTexture | null {
  if (sharedSlotTexture) return sharedSlotTexture;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawPlusBadge(ctx, 128, 128, 78);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  sharedSlotTexture = tex;
  return tex;
}

function getAddColumnBadgeTexture(title: string, sub?: string): THREE.CanvasTexture | null {
  const key = `${title}|${sub ?? ""}`;
  const cached = columnTextureCache.get(key);
  if (cached) return cached;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 440;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  drawPlusBadge(ctx, 160, 132, 86);

  // Label pill beneath badge
  const pillW = 296;
  const pillH = sub ? 148 : 108;
  const pillX = (320 - pillW) / 2;
  const pillY = 252;
  ctx.fillStyle = "#F6F3EC";
  ctx.strokeStyle = "#6F9478";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 38);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#2F4A37";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 38px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(title, 160, sub ? pillY + 50 : pillY + pillH / 2 + 2);

  if (sub) {
    ctx.fillStyle = "#5E6B60";
    ctx.font = "500 30px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(sub, 160, pillY + 106);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  columnTextureCache.set(key, tex);
  return tex;
}

function PlacementSpotMarker({
  position,
  kind,
  label,
  subLabel,
}: {
  position: [number, number, number];
  kind: string;
  label: string;
  subLabel?: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const isAddCol = kind === "add_column";
  const tex = useMemo(
    () => (isAddCol ? getAddColumnBadgeTexture(label, subLabel) : getSlotBadgeTexture()),
    [isAddCol, label, subLabel]
  );

  if (!tex) return null;

  const wM = isAddCol ? 0.27 : 0.24;
  const hM = isAddCol ? wM * (440 / 320) : wM;

  return (
    <group position={position}>
      <Billboard follow>
        <group ref={groupRef}>
          <mesh renderOrder={40} raycast={() => null}>
            <planeGeometry args={[wM, hM]} />
            <meshBasicMaterial
              map={tex}
              transparent
              alphaTest={0.01}
              depthWrite={false}
              depthTest={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      </Billboard>
    </group>
  );
}

export function PlacementSpots3D() {
  const tapToPlaceSku = useDeskStore((s) => s.tapToPlaceSku);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);

  const rootGroupRef = useRef<THREE.Group>(null);

  const active = Boolean(
    tapToPlaceSku && !bomDrawerOpen && !posterModalOpen && !onboardingOpen
  );

  const spots = useMemo(() => {
    if (!active || !tapToPlaceSku) return [];
    return computePlacementSpots(tapToPlaceSku, {
      wallWidthCm,
      ceilingHeightCm,
      hasDesk,
      deskLength,
      deskDepthCm,
      deskOffsetXCm,
      mountMode,
      pillarHeightCm,
      wallBays,
      wallModules,
      obstacles,
      placedItems,
    });
  }, [
    active,
    tapToPlaceSku,
    wallWidthCm,
    ceilingHeightCm,
    hasDesk,
    deskLength,
    deskDepthCm,
    deskOffsetXCm,
    mountMode,
    pillarHeightCm,
    wallBays,
    wallModules,
    obstacles,
    placedItems,
  ]);

  // Subtle breathing scale pulse (drives demand frameloop via useFrame invalidation loop)
  useFrame(({ clock, invalidate }) => {
    if (!active || !rootGroupRef.current) return;
    const t = clock.elapsedTime;
    const s = 1 + 0.055 * Math.sin(t * 3.2);
    rootGroupRef.current.scale.set(s, s, 1);
    invalidate();
  });

  if (!active || spots.length === 0) return null;

  return (
    <group ref={rootGroupRef} userData={{ ignoreRaycastDrag: true }} name="placement-spots-layer">
      {spots.map((spot) => (
        <PlacementSpotMarker
          key={spot.id}
          position={spot.position}
          kind={spot.kind}
          label={spot.label}
          subLabel={spot.subLabel}
        />
      ))}
    </group>
  );
}
