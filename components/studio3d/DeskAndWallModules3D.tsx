"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html, Line, RoundedBox } from "@react-three/drei";
import { useStudioMaterials } from "@/components/studio3d/MaterialsContext";
import { evaluateStageDropTarget } from "@/lib/compatibility";
import { buildingDragState } from "@/lib/building/snapEngine3D";
import { detectRoomCollisions, getHostSurfaceYCm } from "@/lib/sandbox";
import { useDeskStore, type PlacedItem } from "@/store/useDeskStore";
import type { WallBaySpec, WallModule } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const DESK_HEIGHT = 0.75;
const DESK_TOP_THICK = 0.03;
const BACK_WALL_Z = -0.45;
const DESK_Z = -0.02;

function useGhostMaterial() {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#B6BEB2",
        roughness: 0.72,
        metalness: 0.04,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wasJustDragging(): boolean {
  return Date.now() - buildingDragState.lastDragEndAt < 200;
}

// Cached soft elliptical warm gradient texture for subtle LED wall-wash glow (never a hard hotspot)
let cachedWallWashTexture: THREE.CanvasTexture | null = null;
function getShelfWallWashTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (cachedWallWashTexture) return cachedWallWashTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(1, 1);
  // Radial gradient from warm soft center fading completely to transparent at edges
  const grad = ctx.createRadialGradient(0, -20, 4, 0, 0, 126);
  grad.addColorStop(0, "rgba(255, 228, 181, 0.85)");
  grad.addColorStop(0.35, "rgba(255, 224, 170, 0.42)");
  grad.addColorStop(0.7, "rgba(255, 220, 165, 0.12)");
  grad.addColorStop(1, "rgba(255, 220, 165, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedWallWashTexture = tex;
  return tex;
}

function SelectedWireframe({
  visible,
  position = [0, 0, 0],
  size,
  color = "#2F3E30",
  opacity = 0.78,
}: {
  visible: boolean;
  position?: [number, number, number];
  size: [number, number, number];
  color?: string;
  opacity?: number;
}) {
  const edgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [size]);

  useEffect(() => () => edgesGeo.dispose(), [edgesGeo]);

  if (!visible) return null;
  return (
    <lineSegments position={position} geometry={edgesGeo} raycast={() => null}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
}

function computeBayLayout(bays: WallBaySpec[]) {
  const totalWidthM = bays.reduce((acc, b) => acc + b.widthCm / 100, 0);
  const startX = -totalWidthM / 2;
  const pillarXs: number[] = [startX];
  const bayCenters: { centerX: number; widthM: number; widthCm: 60 | 80 }[] = [];

  let cursor = startX;
  for (const bay of bays) {
    const wM = bay.widthCm / 100;
    bayCenters.push({
      centerX: cursor + wM / 2,
      widthM: wM,
      widthCm: bay.widthCm,
    });
    cursor += wM;
    pillarXs.push(cursor);
  }
  return { totalWidthM, pillarXs, bayCenters };
}

function getMonitorScreenTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, "#2A2623");
  grad.addColorStop(0.55, "#3E3731");
  grad.addColorStop(1, "#5C4738");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  // Subtle warm sun halo on screen
  const rad = ctx.createRadialGradient(170, 120, 10, 170, 120, 220);
  rad.addColorStop(0, "rgba(214, 189, 152, 0.35)");
  rad.addColorStop(1, "rgba(214, 189, 152, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 288);

  // Minimal architectural grid & studio watermark
  ctx.strokeStyle = "rgba(246, 241, 231, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 288);
    ctx.stroke();
  }
  ctx.fillStyle = "#F6F1E7";
  ctx.font = "500 22px Georgia, serif";
  ctx.fillText("Rendly Studio", 34, 54);
  ctx.fillStyle = "rgba(246, 241, 231, 0.65)";
  ctx.font = "11px monospace";
  ctx.fillText("DESIGN → BUILD → LIVE · MODULAR SYSTEM 01", 34, 76);

  // Small card previews inside screen
  ctx.fillStyle = "rgba(251, 248, 242, 0.1)";
  ctx.fillRect(34, 112, 200, 130);
  ctx.fillRect(254, 112, 224, 130);
  ctx.strokeStyle = "rgba(214, 189, 152, 0.35)";
  ctx.strokeRect(34, 112, 200, 130);
  ctx.strokeRect(254, 112, 224, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function DeskAssembly3D() {
  const mats = useStudioMaterials();
  const ghostMat = useGhostMaterial();
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const woodFinish = useDeskStore((s) => s.deskTopVariantId);
  const metalFinish = useDeskStore((s) => s.deskFrameVariantId);
  const explodedView = useDeskStore((s) => s.explodedView);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const obstacles = useDeskStore((s) => s.obstacles);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);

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

  const deskDragUserData = useMemo(
    () => ({
      dragTarget: {
        kind: "desk" as const,
        id: "desk_top",
        skuId: `RND-TOP-${deskLength}`,
      },
    }),
    [deskLength]
  );

  const topGroupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const crossBeamRef = useRef<THREE.Mesh>(null);
  const currentWidthRef = useRef(deskLength / 100);
  const currentDepthRef = useRef(deskDepthCm / 100);
  const explodeRef = useRef(0);

  const isGhost = deskPhase === "phase_2";
  const targetWidth = deskLength / 100;
  const targetDepth = deskDepthCm / 100;
  const depthM = targetDepth;
  const frameMat = isGhost
    ? ghostMat
    : metalFinish === "brushed_silver"
      ? mats.brushedSilver
      : mats.matteBlack;

  useFrame((state, delta) => {
    if (!hasDesk) return;
    const dt = Math.min(delta, 0.05);
    const instant = prefersReducedMotion();
    const factor = instant ? 1 : 1 - Math.exp(-9 * dt);
    const targetExplode = explodedView ? 1 : 0;

    const wSettled = Math.abs(currentWidthRef.current - targetWidth) < 0.001;
    const dSettled = Math.abs(currentDepthRef.current - targetDepth) < 0.001;
    const eSettled = Math.abs(explodeRef.current - targetExplode) < 0.001;

    currentWidthRef.current = wSettled
      ? targetWidth
      : THREE.MathUtils.lerp(currentWidthRef.current, targetWidth, factor);
    currentDepthRef.current = dSettled
      ? targetDepth
      : THREE.MathUtils.lerp(currentDepthRef.current, targetDepth, factor);
    explodeRef.current = eSettled
      ? targetExplode
      : THREE.MathUtils.lerp(
          explodeRef.current,
          targetExplode,
          instant ? 1 : 1 - Math.exp(-8.5 * dt)
        );

    if (!wSettled || !dSettled || !eSettled) {
      state.invalidate();
    }

    const w = currentWidthRef.current;
    const d = currentDepthRef.current;
    const e = explodeRef.current;
    if (topGroupRef.current) {
      topGroupRef.current.scale.set(w, 1, d);
      topGroupRef.current.position.y = DESK_HEIGHT - DESK_TOP_THICK / 2 + e * 0.14;
    }
    const legX = w / 2 - 0.14 + e * 0.12;
    if (leftLegRef.current) leftLegRef.current.position.x = -legX;
    if (rightLegRef.current) rightLegRef.current.position.x = legX;
    if (crossBeamRef.current) {
      crossBeamRef.current.scale.x = Math.max(0.4, w - 0.32);
      crossBeamRef.current.position.z = -d / 2 + 0.14 - e * 0.12;
    }
  });

  if (!hasDesk) return null;

  const isTopSelected = selectedTarget?.type === "desk_top";
  const isFrameSelected = selectedTarget?.type === "desk_frame";
  const legH = DESK_HEIGHT - DESK_TOP_THICK;

  return (
    <group position={[deskOffsetXCm / 100, 0, DESK_Z]} userData={deskDragUserData}>
      {/* Dashed vertical assembly joinery lines when Exploded View active */}
      {explodedView && (
        <group>
          {[-1, 1].map((side) =>
            [-1, 1].map((zSide) => {
              const xTop = side * (targetWidth / 2 - 0.14);
              const zPos = zSide * (depthM / 2 - 0.08);
              return (
                <Line
                  key={`pin-${side}-${zSide}`}
                  points={[
                    [xTop, legH - 0.01, zPos],
                    [xTop, DESK_HEIGHT + 0.12, zPos],
                  ]}
                  color="#4A5D4B"
                  lineWidth={1}
                  dashed
                  dashSize={0.025}
                  gapSize={0.018}
                  transparent
                  opacity={0.75}
                />
              );
            })
          )}
        </group>
      )}
      {/* 实木/桦木海洋板长桌面（支持实时平滑伸缩 + 多层夹板切边 + Phase 2 Ghost / 碰撞红框） */}
      <group
        ref={topGroupRef}
        position={[0, DESK_HEIGHT - DESK_TOP_THICK / 2, 0]}
        scale={[targetWidth, 1, targetDepth]}
        onClick={(e) => {
          e.stopPropagation();
          if (wasJustDragging()) return;
          setSelectedTarget({ type: "desk_top" });
        }}
      >
        <RoundedBox
          args={[1, DESK_TOP_THICK, 1]}
          radius={0.0045}
          smoothness={2}
          castShadow={!isGhost}
          receiveShadow={!isGhost}
          material={isGhost ? ghostMat : mats.woodFace[woodFinish]}
        />
        <SelectedWireframe
          visible={isTopSelected || collision.deskColliding}
          size={[1.004, DESK_TOP_THICK + 0.006, 1.004]}
          color={collision.deskColliding ? "#B93829" : "#2F3E30"}
          opacity={collision.deskColliding ? 0.92 : 0.72}
        />
      </group>

      {/* Large Charcoal Wool Felt Desk Mat + 75% Mechanical Keyboard + Mouse (flush on desktop) */}
      {!explodedView && (
        <group position={[-0.08, DESK_HEIGHT, 0.14]}>
          <RoundedBox args={[0.84, 0.004, 0.34]} position={[0, 0.002, 0]} radius={0.0018} smoothness={2} receiveShadow>
            <meshStandardMaterial color="#3E3F3C" roughness={0.94} metalness={0.02} />
          </RoundedBox>
          {/* Low-profile 75% mechanical keyboard */}
          <group position={[-0.06, 0.011, -0.01]}>
            <RoundedBox args={[0.32, 0.014, 0.13]} radius={0.003} smoothness={2} castShadow material={mats.matteBlack} />
            <mesh position={[0, 0.009, 0]}>
              <boxGeometry args={[0.295, 0.007, 0.108]} />
              <meshStandardMaterial color="#EAE4D8" roughness={0.72} metalness={0.04} />
            </mesh>
            <mesh position={[-0.135, 0.01, -0.042]} material={mats.terracotta}>
              <boxGeometry args={[0.018, 0.008, 0.018]} />
            </mesh>
          </group>
          {/* Minimalist sculpted ergonomic mouse */}
          <mesh position={[0.19, 0.016, 0.01]} scale={[0.032, 0.016, 0.052]} castShadow>
            <sphereGeometry args={[1, 18, 14]} />
            <meshStandardMaterial color="#2D2F31" roughness={0.44} metalness={0.08} />
          </mesh>
        </group>
      )}

      {/* Minimalist Architectural Ergonomic Task Chair positioned naturally in front of desk */}
      {!explodedView && (
        <group position={[-0.28, 0, depthM / 2 + 0.36]} rotation={[0, Math.PI - 0.36, 0]}>
          {/* 5-star aluminum base spokes */}
          {[0, 1, 2, 3, 4].map((si) => {
            const ang = (si * Math.PI * 2) / 5;
            return (
              <group key={si} rotation={[0, ang, 0]}>
                <mesh position={[0, 0.048, 0.14]} rotation={[0.1, 0, 0]} castShadow material={mats.matteBlack}>
                  <boxGeometry args={[0.024, 0.02, 0.28]} />
                </mesh>
                <mesh position={[0, 0.022, 0.26]} castShadow material={mats.holeDark}>
                  <cylinderGeometry args={[0.022, 0.022, 0.018, 14]} />
                </mesh>
              </group>
            );
          })}
          {/* Gas lift column */}
          <mesh position={[0, 0.24, 0]} castShadow material={mats.matteBlack}>
            <cylinderGeometry args={[0.022, 0.024, 0.34, 16]} />
          </mesh>
          {/* Seat cushion (wool slate fabric) */}
          <RoundedBox position={[0, 0.435, 0.02]} args={[0.46, 0.058, 0.44]} radius={0.018} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#4B4A45" roughness={0.88} metalness={0.02} />
          </RoundedBox>
          {/* Architectural lumbar spine bar */}
          <mesh position={[0, 0.56, -0.19]} rotation={[-0.22, 0, 0]} castShadow material={mats.matteBlack}>
            <boxGeometry args={[0.068, 0.28, 0.022]} />
          </mesh>
          {/* Ergonomic backrest shell & breathable weave */}
          <group position={[0, 0.72, -0.2]} rotation={[-0.1, 0, 0]}>
            <RoundedBox args={[0.42, 0.36, 0.028]} radius={0.014} smoothness={3} castShadow receiveShadow>
              <meshStandardMaterial color="#3A3B3A" roughness={0.78} metalness={0.14} />
            </RoundedBox>
            <RoundedBox position={[0, 0, 0.016]} args={[0.37, 0.31, 0.016]} radius={0.01} smoothness={2}>
              <meshStandardMaterial color="#585650" roughness={0.86} metalness={0.02} />
            </RoundedBox>
          </group>
          {/* Minimalist L-armrests (0.62m height cleanly clears 0.72m desk underside) */}
          {[-0.245, 0.245].map((ax, ai) => (
            <group key={ai} position={[ax, 0.53, 0]}>
              <mesh position={[0, 0, -0.02]} castShadow material={mats.matteBlack}>
                <boxGeometry args={[0.022, 0.17, 0.026]} />
              </mesh>
              <RoundedBox position={[0, 0.085, 0.02]} args={[0.048, 0.02, 0.22]} radius={0.008} smoothness={2} castShadow material={mats.matteBlack} />
            </group>
          ))}
        </group>
      )}

      {/* 左/右重型工业钢架桌腿 */}
      {[-1, 1].map((side) => {
        const refObj = side === -1 ? leftLegRef : rightLegRef;
        const initX = side * (targetWidth / 2 - 0.14);
        return (
          <group
            key={side}
            ref={refObj}
            position={[initX, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              if (wasJustDragging()) return;
              setSelectedTarget({ type: "desk_frame" });
            }}
          >
            {/* 前后双立柱 */}
            <mesh
              position={[0, legH / 2, -depthM / 2 + 0.08]}
              castShadow
              receiveShadow
              material={frameMat}
            >
              <boxGeometry args={[0.045, legH, 0.045]} />
            </mesh>
            <mesh
              position={[0, legH / 2, depthM / 2 - 0.08]}
              castShadow
              receiveShadow
              material={frameMat}
            >
              <boxGeometry args={[0.045, legH, 0.045]} />
            </mesh>
            {/* 底部接地横梁 */}
            <mesh
              position={[0, 0.025, 0]}
              castShadow
              receiveShadow
              material={frameMat}
            >
              <boxGeometry args={[0.048, 0.036, depthM - 0.12]} />
            </mesh>
            {/* 顶部承重托梁 */}
            <mesh
              position={[0, legH - 0.018, 0]}
              castShadow
              material={frameMat}
            >
              <boxGeometry args={[0.06, 0.032, depthM - 0.12]} />
            </mesh>
            {/* 中腰斜撑横档 */}
            <mesh position={[0, legH * 0.62, 0]} castShadow material={frameMat}>
              <boxGeometry args={[0.032, 0.028, depthM - 0.18]} />
            </mesh>
            {/* 底部黄铜调平脚垫 */}
            {[-depthM / 2 + 0.08, depthM / 2 - 0.08].map((fz, fi) => (
              <mesh
                key={fi}
                position={[0, 0.006, fz]}
                material={mats.brass}
              >
                <cylinderGeometry args={[0.018, 0.022, 0.012, 16]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 后置理线承重横梁 */}
      <mesh
        ref={crossBeamRef}
        position={[0, legH - 0.075, -depthM / 2 + 0.14]}
        scale={[Math.max(0.4, targetWidth - 0.32), 1, 1]}
        castShadow
        material={frameMat}
        onClick={(e) => {
          e.stopPropagation();
          if (wasJustDragging()) return;
          setSelectedTarget({ type: "desk_frame" });
        }}
      >
        <boxGeometry args={[1, 0.05, 0.04]} />
      </mesh>

      {(isTopSelected || isFrameSelected) && !posterModalOpen && !bomDrawerOpen && (
        <Html position={[0, isTopSelected ? DESK_HEIGHT + 0.22 : 0.42, depthM / 2 + 0.02]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none flex items-center gap-2 rounded-full border border-[#D8D2C7]/85 bg-[#FAF8F4]/94 backdrop-blur-md px-2.5 py-1.5 shadow-[0_8px_22px_rgba(30,36,31,0.14)] whitespace-nowrap">
            <span className="text-[10.5px] font-medium text-[#282A27]">
              $0 Reference Desk
            </span>
            {isTopSelected && (
              <div className="flex items-center gap-1 pl-1 border-l border-[#D8D2C7]">
                {(["walnut", "birch", "oak"] as WoodFinishId[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    aria-label={`Reference desk wood ${w}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      useDeskStore.getState().setDeskTopVariant(w);
                    }}
                    className={`cursor-pointer pointer-events-auto w-4 h-4 rounded-full border border-black/20 transition-transform hover:scale-110 ${
                      woodFinish === w ? "ring-2 ring-offset-1 ring-[#2F3E30]" : ""
                    }`}
                    style={{
                      backgroundColor:
                        w === "walnut" ? "#805536" : w === "birch" ? "#D4C1A5" : "#C7A47C",
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

function SlottedPillar3D({
  x,
  pillarHeightM,
  ceilingHeightM,
  hasDesk,
  mountMode,
  metalMat,
  explodedView,
}: {
  x: number;
  pillarHeightM: number;
  ceilingHeightM: number;
  hasDesk: boolean;
  mountMode: "wall_track" | "floor_tension";
  metalMat: THREE.MeshStandardMaterial;
  explodedView: boolean;
}) {
  const mats = useStudioMaterials();
  const slotsRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const explodeRef = useRef(0);

  const bottomY = mountMode === "floor_tension" ? 0 : hasDesk ? 0.86 : 0.22;
  const actualHeight =
    mountMode === "floor_tension"
      ? ceilingHeightM
      : hasDesk
        ? pillarHeightM
        : Math.max(pillarHeightM, 1.92);
  const centerY = bottomY + actualHeight / 2;

  const slotCount = Math.floor((actualHeight - 0.14) / 0.055);
  useEffect(() => {
    if (!slotsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < slotCount; i++) {
      const sy = bottomY + 0.08 + i * 0.055;
      dummy.position.set(0, sy, BACK_WALL_Z + 0.03);
      dummy.updateMatrix();
      slotsRef.current.setMatrixAt(i, dummy.matrix);
    }
    slotsRef.current.instanceMatrix.needsUpdate = true;
  }, [slotCount, bottomY]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetExplode = explodedView ? 1 : 0;
    const settled = Math.abs(explodeRef.current - targetExplode) < 0.001;
    explodeRef.current = settled
      ? targetExplode
      : THREE.MathUtils.lerp(
          explodeRef.current,
          targetExplode,
          prefersReducedMotion() ? 1 : 1 - Math.exp(-8.5 * dt)
        );
    if (!settled) state.invalidate();
    if (groupRef.current) {
      groupRef.current.position.z = -explodeRef.current * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={[x, 0, 0]}>
      {/* 主铝合金/钢立柱型材 */}
      <mesh
        position={[0, centerY, BACK_WALL_Z + 0.016]}
        castShadow
        receiveShadow
        material={metalMat}
      >
        <boxGeometry args={[0.032, actualHeight, 0.026]} />
      </mesh>

      {/* 实例化轨道卡槽（InstancedMesh 5.5cm 步进孔位） */}
      <instancedMesh
        ref={slotsRef}
        args={[undefined, undefined, Math.max(1, slotCount)]}
        material={mats.holeDark}
      >
        <boxGeometry args={[0.012, 0.016, 0.004]} />
      </instancedMesh>

      {/* 顶天立地上下撑紧装置 */}
      {mountMode === "floor_tension" && (
        <>
          <mesh position={[0, 0.014, BACK_WALL_Z + 0.016]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.028, 0.032, 0.028, 20]} />
          </mesh>
          <mesh position={[0, ceilingHeightM - 0.015, BACK_WALL_Z + 0.016]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.032, 0.026, 0.03, 20]} />
          </mesh>
          <mesh position={[0, ceilingHeightM - 0.045, BACK_WALL_Z + 0.016]} material={mats.brass}>
            <cylinderGeometry args={[0.022, 0.022, 0.024, 16]} />
          </mesh>
        </>
      )}
    </group>
  );
}

function PegboardHoles3D({
  widthM,
  heightM,
  zFront,
}: {
  widthM: number;
  heightM: number;
  zFront: number;
}) {
  const mats = useStudioMaterials();
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const cols = Math.max(8, Math.floor((widthM - 0.08) / 0.052));
  const rows = Math.max(6, Math.floor((heightM - 0.08) / 0.058));
  const total = cols * rows;

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    const startX = -((cols - 1) * 0.052) / 2;
    const startY = -((rows - 1) * 0.058) / 2;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Stagger alternate rows like real vertical-slot steel pegboards
        const xOff = r % 2 === 1 ? 0.026 : 0;
        const px = startX + c * 0.052 + xOff;
        if (Math.abs(px) > widthM / 2 - 0.032) {
          dummy.position.set(0, -99, -99);
          dummy.scale.set(0, 0, 0);
        } else {
          dummy.position.set(px, startY + r * 0.058, zFront);
          dummy.scale.set(1, 1, 1);
        }
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [cols, rows, widthM, zFront]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, total]}
      material={mats.holeDark}
    >
      <boxGeometry args={[0.006, 0.02, 0.003]} />
    </instancedMesh>
  );
}

function WallModuleMesh3D({
  mod,
  centerX,
  widthM,
  isColliding,
}: {
  mod: WallModule;
  centerX: number;
  widthM: number;
  isColliding: boolean;
}) {
  const mats = useStudioMaterials();
  const ghostMat = useGhostMaterial();
  const globalWood = useDeskStore((s) => s.deskTopVariantId);
  const globalMetal = useDeskStore((s) => s.deskFrameVariantId);
  const explodedView = useDeskStore((s) => s.explodedView);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const dragSession = useDeskStore((s) => s.dragSession);
  const lastPlacedTarget = useDeskStore((s) => s.lastPlacedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const setActiveBayIndex = useDeskStore((s) => s.setActiveBayIndex);
  const wallWashTex = useMemo(() => getShelfWallWashTexture(), []);

  const modGroupRef = useRef<THREE.Group>(null);
  const bracketsRef = useRef<THREE.Group>(null);
  const drawerTopRef = useRef<THREE.Group>(null);
  const glassDoorRef = useRef<THREE.Mesh>(null);
  const openProgressRef = useRef(0);
  const explodeRef = useRef(0);
  const bounceRef = useRef(0);
  const lastBounceAtRef = useRef(0);

  useEffect(() => {
    if (
      lastPlacedTarget?.id === mod.id &&
      lastPlacedTarget.at !== lastBounceAtRef.current &&
      !prefersReducedMotion()
    ) {
      lastBounceAtRef.current = lastPlacedTarget.at;
      bounceRef.current = 0.016;
    }
  }, [lastPlacedTarget, mod.id]);

  const isSelected =
    selectedTarget?.type === "wall_module" && selectedTarget.moduleId === mod.id;
  const isBeingDragged =
    dragSession?.mode === "dragging_existing" &&
    dragSession.draggingTargetId === mod.id;
  const isGhost = mod.buyPhase === "phase_2" || isBeingDragged;

  const moduleSkuId =
    mod.type === "shelf"
      ? widthM < 0.7
        ? mod.depthCm === 20
          ? "RND-USHF-6020"
          : "RND-SHF-60"
        : mod.depthCm === 20
          ? "RND-USHF-8020"
          : "RND-SHF-80"
      : mod.type === "slanted_shelf"
        ? widthM < 0.7
          ? "RND-SLNT-60"
          : "RND-SLNT-80"
        : mod.type === "rail_bar"
          ? widthM < 0.7
            ? "RND-RAILBAR-60"
            : "RND-RAILBAR-80"
          : mod.type === "drawer_cabinet"
            ? "RND-DRW-80"
            : mod.type === "glass_cabinet"
              ? "RND-CAB-80"
              : widthM < 0.7
                ? "RND-PEG-6060"
                : "RND-PEG-8060";
  const dragUserData = useMemo(
    () => ({
      dragTarget: {
        kind: "wall_module" as const,
        id: mod.id,
        skuId: moduleSkuId,
      },
    }),
    [mod.id, moduleSkuId]
  );

  const woodFinish: WoodFinishId =
    mod.finishId === "walnut" || mod.finishId === "birch" || mod.finishId === "oak"
      ? mod.finishId
      : globalWood;
  const metalFinish: MetalFinishId =
    mod.finishId === "matte_black" || mod.finishId === "brushed_silver"
      ? mod.finishId
      : globalMetal;

  const isMetalOverride =
    mod.finishId === "matte_black" || mod.finishId === "brushed_silver" || mod.finishId === "warm_white";
  const overrideSolidMat =
    mod.finishId === "matte_black"
      ? mats.matteBlack
      : mod.finishId === "brushed_silver"
        ? mats.brushedSilver
        : mats.warmWhite;

  const woodBoxMats = useMemo(
    () =>
      isGhost
        ? [ghostMat, ghostMat, ghostMat, ghostMat, ghostMat, ghostMat]
        : isMetalOverride
          ? [overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat]
          : mats.woodMultiBox[woodFinish],
    [isGhost, isMetalOverride, ghostMat, overrideSolidMat, mats.woodMultiBox, woodFinish]
  );
  const woodVertMats = useMemo(
    () =>
      isGhost
        ? [ghostMat, ghostMat, ghostMat, ghostMat, ghostMat, ghostMat]
        : isMetalOverride
          ? [overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat, overrideSolidMat]
          : mats.woodVerticalPanelBox[woodFinish],
    [isGhost, isMetalOverride, ghostMat, overrideSolidMat, mats.woodVerticalPanelBox, woodFinish]
  );
  const woodFaceMat = isGhost
    ? ghostMat
    : isMetalOverride
      ? overrideSolidMat
      : mats.woodFace[woodFinish];
  const metalMat = isGhost
    ? ghostMat
    : metalFinish === "brushed_silver"
      ? mats.brushedSilver
      : mats.matteBlack;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const instant = prefersReducedMotion();
    const target = mod.isOpen ? 1 : 0;
    const targetExplode = explodedView ? 1 : 0;
    const openSettled = Math.abs(openProgressRef.current - target) < 0.001;
    const expSettled = Math.abs(explodeRef.current - targetExplode) < 0.001;

    openProgressRef.current = openSettled
      ? target
      : THREE.MathUtils.lerp(
          openProgressRef.current,
          target,
          instant ? 1 : 1 - Math.exp(-9 * dt)
        );
    explodeRef.current = expSettled
      ? targetExplode
      : THREE.MathUtils.lerp(
          explodeRef.current,
          targetExplode,
          instant ? 1 : 1 - Math.exp(-8.5 * dt)
        );
    const bounceSettled = bounceRef.current < 0.0005;
    bounceRef.current = bounceSettled
      ? 0
      : bounceRef.current * Math.exp(-16 * dt);

    if (!openSettled || !expSettled || !bounceSettled) {
      state.invalidate();
    }

    const e = explodeRef.current;
    if (modGroupRef.current) {
      modGroupRef.current.position.z = e * 0.22;
      modGroupRef.current.position.y =
        mod.yCm / 100 + (mod.yCm > 165 ? 0.065 : 0.015) * e + bounceRef.current;
    }
    if (bracketsRef.current) {
      bracketsRef.current.position.z = -e * 0.1;
    }
    if (drawerTopRef.current) {
      drawerTopRef.current.position.z = openProgressRef.current * 0.14;
    }
    if (glassDoorRef.current) {
      glassDoorRef.current.position.x =
        -widthM / 4 + 0.008 + openProgressRef.current * (widthM * 0.36);
    }
  });

  const yM = mod.yCm / 100;
  const innerW = widthM - 0.024;

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (wasJustDragging()) return;
    setActiveBayIndex(mod.bayIndex);
    setSelectedTarget({ type: "wall_module", moduleId: mod.id });
  };

  if (mod.type === "shelf") {
    const shelfD = mod.depthCm === 20 ? 0.2 : 0.29;
    const shelfZ = BACK_WALL_Z + 0.022 + shelfD / 2;
    const shelfMat = isGhost
      ? ghostMat
      : mod.finishId === "matte_black"
        ? mats.matteBlack
        : mod.finishId === "brushed_silver"
          ? mats.brushedSilver
          : mod.finishId === "warm_white"
            ? mats.warmWhite
            : mod.finishId === "birch"
              ? mats.woodFace.birch
              : mod.finishId === "oak"
                ? mats.woodFace.oak
                : mod.finishId === "walnut"
                  ? mats.woodFace.walnut
                  : mats.woodFace[woodFinish];

    return (
      <group
        ref={modGroupRef}
        position={[centerX, yM, 0]}
        userData={dragUserData}
        onClick={handleClick}
      >
        {/* U-Shelf folded steel deck + crisp side return wings */}
        <RoundedBox
          position={[0, 0, shelfZ]}
          args={[innerW, 0.018, shelfD]}
          radius={0.0028}
          smoothness={2}
          castShadow={!isGhost}
          receiveShadow={!isGhost}
          material={shelfMat}
        />
        {/* U-Shelf upturned left/right side flanges */}
        {[-innerW / 2 + 0.004, innerW / 2 - 0.004].map((fx, i) => (
          <RoundedBox
            key={`uwing-${i}`}
            position={[fx, 0.024, shelfZ]}
            args={[0.006, 0.056, shelfD - 0.004]}
            radius={0.0018}
            smoothness={2}
            castShadow={!isGhost}
            receiveShadow={!isGhost}
            material={shelfMat}
          />
        ))}
        {/* Folded rear lip */}
        <mesh
          position={[0, 0.022, BACK_WALL_Z + 0.025]}
          castShadow={!isGhost}
          material={shelfMat}
        >
          <boxGeometry args={[innerW, 0.048, 0.006]} />
        </mesh>

        {isSelected && (
          <Html position={[0, 0.24, shelfZ + shelfD / 2]} center zIndexRange={[12, 0]}>
            <div className="pointer-events-none flex items-center gap-1.5 rounded-full border border-[#181A18]/10 bg-[#FAF8F4]/94 backdrop-blur-md px-2.5 py-1.5 shadow-[0_8px_22px_rgba(24,26,24,0.12)]">
              {(
                [
                  { id: "warm_white", hex: "#F3EFE6", label: "Pure White" },
                  { id: "walnut", hex: "#805536", label: "Walnut" },
                  { id: "birch", hex: "#D4C1A5", label: "Birch" },
                  { id: "matte_black", hex: "#282A27", label: "Matte Black" },
                ] as const
              ).map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  data-inline-swatch={sw.id}
                  aria-label={`Set shelf finish ${sw.label}`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    useDeskStore.getState().updateWallModuleFinish(mod.id, sw.id);
                  }}
                  className={`cursor-pointer pointer-events-auto w-5 h-5 rounded-full border border-black/18 transition-transform hover:scale-110 ${
                    (mod.finishId ?? woodFinish) === sw.id
                      ? "ring-2 ring-offset-1 ring-[#2F3E30] scale-105"
                      : ""
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </Html>
        )}

        {/* Warm 2700K under-shelf concealed aluminum LED channel + ultra-soft wall bounce wash (zero pointLight hotspot) */}
        {!isGhost && (
          <group position={[0, -0.0136, BACK_WALL_Z + 0.042]}>
            {/* Slim anodized aluminum profile tucked against rear underside */}
            <mesh material={mats.matteBlack} raycast={() => null}>
              <boxGeometry args={[innerW - 0.08, 0.0032, 0.011]} />
            </mesh>
            <mesh position={[0, -0.0016, 0.0008]} raycast={() => null}>
              <boxGeometry args={[innerW - 0.09, 0.0014, 0.0085]} />
              <meshStandardMaterial
                color="#FFE4B5"
                emissive="#FFE4B5"
                emissiveIntensity={0.72}
                roughness={0.5}
                toneMapped={false}
              />
            </mesh>
            {/* Soft warm bounce halo on the wall below the shelf (radial alpha gradient, never a white spot) */}
            {wallWashTex && (
              <mesh
                position={[0, -0.245, -BACK_WALL_Z - 0.042 + 0.003]}
                raycast={() => null}
              >
                <planeGeometry args={[innerW * 1.32, 0.56]} />
                <meshBasicMaterial
                  map={wallWashTex}
                  color="#FFF3DC"
                  transparent
                  opacity={0.46}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        )}

        <group ref={bracketsRef}>
          {[-innerW / 2 + 0.012, innerW / 2 - 0.012].map((bx, i) => (
            <group key={i} position={[bx, -0.022, BACK_WALL_Z + 0.095]}>
              <mesh castShadow={!isGhost} material={metalMat}>
                <boxGeometry args={[0.006, 0.02, 0.16]} />
              </mesh>
              <mesh position={[0, -0.032, -0.068]} castShadow={!isGhost} material={metalMat}>
                <boxGeometry args={[0.008, 0.075, 0.022]} />
              </mesh>
            </group>
          ))}
        </group>

        <SelectedWireframe
          visible={isSelected || isColliding}
          position={[0, 0, shelfZ]}
          size={[innerW + 0.01, 0.036, shelfD + 0.01]}
          color={isColliding ? "#B93829" : "#2F3E30"}
          opacity={isColliding ? 0.92 : 0.78}
        />
      </group>
    );
  }

  if (mod.type === "drawer_cabinet") {
    const cabH = 0.24;
    const cabD = 0.31;
    const cabZ = BACK_WALL_Z + 0.022 + cabD / 2;
    const boardT = 0.018;
    const innerH = cabH - boardT * 2;
    const drawerH = innerH / 2 - 0.004;

    return (
      <group
        ref={modGroupRef}
        position={[centerX, yM, 0]}
        userData={dragUserData}
        onClick={handleClick}
      >
        <group position={[0, 0, cabZ]}>
          {/* 柜体顶/底/左/右/背板 */}
          <mesh position={[0, cabH / 2 - boardT / 2, 0]} castShadow receiveShadow material={woodBoxMats}>
            <boxGeometry args={[innerW, boardT, cabD]} />
          </mesh>
          <mesh position={[0, -cabH / 2 + boardT / 2, 0]} castShadow receiveShadow material={woodBoxMats}>
            <boxGeometry args={[innerW, boardT, cabD]} />
          </mesh>
          <mesh position={[-innerW / 2 + boardT / 2, 0, 0]} castShadow receiveShadow material={woodVertMats}>
            <boxGeometry args={[boardT, innerH, cabD]} />
          </mesh>
          <mesh position={[innerW / 2 - boardT / 2, 0, 0]} castShadow receiveShadow material={woodVertMats}>
            <boxGeometry args={[boardT, innerH, cabD]} />
          </mesh>
          <mesh position={[0, 0, -cabD / 2 + 0.006]} receiveShadow material={woodFaceMat}>
            <boxGeometry args={[innerW - boardT * 2, innerH, 0.01]} />
          </mesh>

          {/* 上层可抽拉抽屉 */}
          <group ref={drawerTopRef} position={[0, drawerH / 2 + 0.003, 0]}>
            <mesh position={[0, 0, cabD / 2 - 0.012]} castShadow receiveShadow material={woodFaceMat}>
              <boxGeometry args={[innerW - boardT * 2 - 0.006, drawerH, 0.018]} />
            </mesh>
            <mesh position={[0, -0.006, 0.02]} castShadow material={mats.creamLeather}>
              <boxGeometry args={[innerW - boardT * 2 - 0.016, drawerH - 0.02, cabD - 0.04]} />
            </mesh>
            {/* 极简金属暗拉手 */}
            <mesh position={[0, drawerH / 2 - 0.014, cabD / 2 + 0.002]} material={metalMat}>
              <boxGeometry args={[0.14, 0.008, 0.012]} />
            </mesh>
          </group>

          {/* 下层抽屉 */}
          <group position={[0, -drawerH / 2 - 0.003, 0]}>
            <mesh position={[0, 0, cabD / 2 - 0.012]} castShadow receiveShadow material={woodFaceMat}>
              <boxGeometry args={[innerW - boardT * 2 - 0.006, drawerH, 0.018]} />
            </mesh>
            <mesh position={[0, drawerH / 2 - 0.014, cabD / 2 + 0.002]} material={metalMat}>
              <boxGeometry args={[0.14, 0.008, 0.012]} />
            </mesh>
          </group>
        </group>

        <SelectedWireframe
          visible={isSelected || isColliding}
          position={[0, 0, cabZ]}
          size={[innerW + 0.012, cabH + 0.012, cabD + 0.012]}
          color={isColliding ? "#B93829" : "#2F3E30"}
          opacity={isColliding ? 0.92 : 0.78}
        />
      </group>
    );
  }

  if (mod.type === "glass_cabinet") {
    const cabH = 0.32;
    const cabD = 0.29;
    const cabZ = BACK_WALL_Z + 0.022 + cabD / 2;
    const boardT = 0.018;
    const innerH = cabH - boardT * 2;
    const doorW = (innerW - boardT * 2) / 2 + 0.012;

    return (
      <group
        ref={modGroupRef}
        position={[centerX, yM, 0]}
        userData={dragUserData}
        onClick={handleClick}
      >
        <group position={[0, 0, cabZ]}>
          <mesh position={[0, cabH / 2 - boardT / 2, 0]} castShadow receiveShadow material={woodBoxMats}>
            <boxGeometry args={[innerW, boardT, cabD]} />
          </mesh>
          <mesh position={[0, -cabH / 2 + boardT / 2, 0]} castShadow receiveShadow material={woodBoxMats}>
            <boxGeometry args={[innerW, boardT, cabD]} />
          </mesh>
          <mesh position={[-innerW / 2 + boardT / 2, 0, 0]} castShadow receiveShadow material={woodVertMats}>
            <boxGeometry args={[boardT, innerH, cabD]} />
          </mesh>
          <mesh position={[innerW / 2 - boardT / 2, 0, 0]} castShadow receiveShadow material={woodVertMats}>
            <boxGeometry args={[boardT, innerH, cabD]} />
          </mesh>
          <mesh position={[0, 0, -cabD / 2 + 0.006]} receiveShadow material={woodFaceMat}>
            <boxGeometry args={[innerW - boardT * 2, innerH, 0.01]} />
          </mesh>
          {/* 内部中层隔板 */}
          <mesh position={[0, 0, -0.01]} receiveShadow material={woodBoxMats}>
            <boxGeometry args={[innerW - boardT * 2, 0.014, cabD - 0.05]} />
          </mesh>
          {/* 内部器皿剪影 */}
          <mesh position={[-0.12, 0.045, -0.02]} castShadow material={mats.terracotta}>
            <cylinderGeometry args={[0.036, 0.028, 0.075, 16]} />
          </mesh>
          <mesh position={[0.12, -0.095, -0.02]} castShadow material={mats.creamLeather}>
            <boxGeometry args={[0.14, 0.08, 0.14]} />
          </mesh>

          {/* 后片磨砂玻璃推拉门 */}
          <mesh
            position={[widthM / 4 - 0.008, 0, cabD / 2 - 0.024]}
            material={mats.frostedGlass}
          >
            <boxGeometry args={[doorW, innerH - 0.008, 0.006]} />
          </mesh>
          {/* 前片可滑开磨砂玻璃门 */}
          <mesh
            ref={glassDoorRef}
            position={[-widthM / 4 + 0.008, 0, cabD / 2 - 0.012]}
            material={mats.frostedGlass}
          >
            <boxGeometry args={[doorW, innerH - 0.008, 0.006]} />
          </mesh>
        </group>

        <SelectedWireframe
          visible={isSelected || isColliding}
          position={[0, 0, cabZ]}
          size={[innerW + 0.012, cabH + 0.012, cabD + 0.012]}
          color={isColliding ? "#B93829" : "#2F3E30"}
          opacity={isColliding ? 0.92 : 0.78}
        />
      </group>
    );
  }

  if (mod.type === "slanted_shelf") {
    const slatZ = BACK_WALL_Z + 0.072;
    const slantMat = isGhost
      ? ghostMat
      : mod.finishId === "matte_black"
        ? mats.matteBlack
        : mod.finishId === "brushed_silver"
          ? mats.brushedSilver
          : mod.finishId === "warm_white"
            ? mats.warmWhite
            : mod.finishId === "birch"
              ? mats.woodFace.birch
              : mod.finishId === "oak"
                ? mats.woodFace.oak
                : mod.finishId === "walnut"
                  ? mats.woodFace.walnut
                  : mats.woodFace[woodFinish];

    return (
      <group
        ref={modGroupRef}
        position={[centerX, yM, 0]}
        userData={dragUserData}
        onClick={handleClick}
      >
        {/* Angled gallery backplate for vinyl / art monographs */}
        <group position={[0, 0.01, slatZ]} rotation={[-0.24, 0, 0]}>
          <RoundedBox
            args={[innerW, 0.25, 0.008]}
            radius={0.002}
            smoothness={2}
            castShadow={!isGhost}
            receiveShadow={!isGhost}
            material={slantMat}
          />
          {/* Front retention lip */}
          <RoundedBox
            position={[0, -0.118, 0.026]}
            args={[innerW, 0.022, 0.052]}
            radius={0.002}
            smoothness={2}
            castShadow={!isGhost}
            material={slantMat}
          />
          {/* Editorial vinyl / art book display silhouettes */}
          {!isGhost && (
            <>
              <mesh position={[-innerW * 0.21, 0.02, 0.018]} castShadow material={mats.creamLeather}>
                <boxGeometry args={[Math.min(0.24, innerW * 0.36), 0.24, 0.012]} />
              </mesh>
              <mesh position={[-innerW * 0.21, 0.04, 0.026]} material={mats.terracotta}>
                <boxGeometry args={[Math.min(0.14, innerW * 0.22), 0.06, 0.002]} />
              </mesh>
              <mesh position={[innerW * 0.2, 0.0, 0.018]} castShadow material={mats.bookCovers[2]}>
                <boxGeometry args={[Math.min(0.2, innerW * 0.3), 0.2, 0.014]} />
              </mesh>
            </>
          )}
        </group>

        {/* Side slot mounting brackets */}
        {[-innerW / 2 + 0.012, innerW / 2 - 0.012].map((bx, i) => (
          <mesh key={i} position={[bx, -0.02, BACK_WALL_Z + 0.04]} castShadow={!isGhost} material={metalMat}>
            <boxGeometry args={[0.008, 0.14, 0.05]} />
          </mesh>
        ))}

        <SelectedWireframe
          visible={isSelected || isColliding}
          position={[0, 0, slatZ]}
          size={[innerW + 0.012, 0.29, 0.12]}
          color={isColliding ? "#B93829" : "#2F3E30"}
          opacity={isColliding ? 0.92 : 0.8}
        />
      </group>
    );
  }

  if (mod.type === "rail_bar") {
    const barZ = BACK_WALL_Z + 0.12;
    const barMat = isGhost
      ? ghostMat
      : mod.finishId === "matte_black"
        ? mats.matteBlack
        : mod.finishId === "warm_white"
          ? mats.warmWhite
          : mats.brushedSilver;

    return (
      <group
        ref={modGroupRef}
        position={[centerX, yM, 0]}
        userData={dragUserData}
        onClick={handleClick}
      >
        {/* Horizontal brushed stainless rail bar */}
        <mesh
          position={[0, 0, barZ]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow={!isGhost}
          material={barMat}
        >
          <cylinderGeometry args={[0.009, 0.009, innerW - 0.01, 20]} />
        </mesh>
        {/* Left & right wall-track cantilever arms */}
        {[-innerW / 2 + 0.012, innerW / 2 - 0.012].map((bx, i) => (
          <group key={i}>
            <mesh position={[bx, 0, BACK_WALL_Z + 0.072]} castShadow={!isGhost} material={barMat}>
              <boxGeometry args={[0.01, 0.018, 0.105]} />
            </mesh>
            <mesh position={[bx, 0, BACK_WALL_Z + 0.024]} castShadow={!isGhost} material={barMat}>
              <boxGeometry args={[0.014, 0.056, 0.012]} />
            </mesh>
          </group>
        ))}
        {/* Minimalist S-hooks */}
        {!isGhost &&
          [-innerW * 0.24, 0, innerW * 0.24].map((hx, hi) => (
            <mesh key={`shook-${hi}`} position={[hx, -0.022, barZ]} material={mats.brushedSilver}>
              <torusGeometry args={[0.012, 0.0022, 8, 16, Math.PI * 1.4]} />
            </mesh>
          ))}
        <SelectedWireframe
          visible={isSelected || isColliding}
          position={[0, -0.01, barZ - 0.04]}
          size={[innerW + 0.012, 0.09, 0.12]}
          color={isColliding ? "#B93829" : "#2F3E30"}
          opacity={isColliding ? 0.92 : 0.8}
        />
      </group>
    );
  }

  // Pegboard (60×60cm / 80×60cm vertical-slot magnetic steel pegboard)
  const pegH = 0.6;
  const pegD = 0.022;
  const pegZ = BACK_WALL_Z + 0.018 + pegD / 2;
  const pegMat = isGhost
    ? ghostMat
    : mod.finishId === "warm_white"
      ? mats.warmWhite
      : mod.finishId === "matte_black"
        ? mats.matteBlack
        : mod.finishId === "oak"
          ? mats.woodFace.oak
          : mod.finishId === "walnut"
            ? mats.woodFace.walnut
            : mod.finishId === "birch"
              ? mats.woodFace.birch
              : mats.brushedSilver;

  return (
    <group
      ref={modGroupRef}
      position={[centerX, yM, 0]}
      userData={dragUserData}
      onClick={handleClick}
    >
      <group position={[0, 0, pegZ]}>
        <RoundedBox args={[innerW, pegH, pegD]} radius={0.004} smoothness={2} castShadow={!isGhost} receiveShadow={!isGhost}>
          <primitive object={pegMat} attach="material" />
        </RoundedBox>
        {!isGhost && (
          <>
            <PegboardHoles3D widthM={innerW} heightM={pegH} zFront={pegD / 2 + 0.001} />
            <mesh position={[-innerW * 0.22, -pegH * 0.25, pegD / 2 + 0.018]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.brushedSilver}>
              <cylinderGeometry args={[0.006, 0.006, innerW * 0.42, 12]} />
            </mesh>
          </>
        )}
      </group>
      <SelectedWireframe
        visible={isSelected || isColliding}
        position={[0, 0, pegZ]}
        size={[innerW + 0.01, pegH + 0.01, pegD + 0.01]}
        color={isColliding ? "#B93829" : "#2F3E30"}
        opacity={isColliding ? 0.92 : 0.78}
      />
      {isSelected && (
        <Html position={[0, pegH / 2 + 0.2, pegZ + 0.03]} center zIndexRange={[12, 0]}>
          <div className="pointer-events-none flex items-center gap-1.5 rounded-full border border-[#181A18]/10 bg-[#FAF8F4]/94 backdrop-blur-md px-2.5 py-1.5 shadow-[0_8px_22px_rgba(24,26,24,0.12)]">
            {(
              [
                { id: "warm_white", hex: "#F2ECE1", label: "Matte Cream" },
                { id: "brushed_silver", hex: "#C9CDD1", label: "Brushed Silver" },
                { id: "matte_black", hex: "#282A27", label: "Matte Black" },
              ] as const
            ).map((sw) => (
              <button
                key={sw.id}
                type="button"
                data-inline-swatch={sw.id}
                aria-label={`Set pegboard finish ${sw.label}`}
                onClick={(ev) => {
                  ev.stopPropagation();
                  useDeskStore.getState().updateWallModuleFinish(mod.id, sw.id);
                }}
                className={`cursor-pointer pointer-events-auto w-5 h-5 rounded-full border border-black/18 transition-transform hover:scale-110 ${
                  (mod.finishId ?? "warm_white") === sw.id
                    ? "ring-2 ring-offset-1 ring-[#2F3E30] scale-105"
                    : ""
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </Html>
      )}
    </group>
  );
}

export function WallTrackSystem3D() {
  const mats = useStudioMaterials();
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const metalFinish = useDeskStore((s) => s.deskFrameVariantId);
  const explodedView = useDeskStore((s) => s.explodedView);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const setActiveBayIndex = useDeskStore((s) => s.setActiveBayIndex);

  const metalMat =
    metalFinish === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;

  const { pillarXs, bayCenters } = useMemo(
    () => computeBayLayout(wallBays),
    [wallBays]
  );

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

  if (wallBays.length === 0) return null;

  const bayZoneBottom = mountMode === "floor_tension" ? 0.05 : hasDesk ? 0.86 : 0.22;
  const bayZoneH =
    mountMode === "floor_tension"
      ? ceilingHeightCm / 100 - 0.1
      : hasDesk
        ? pillarHeightCm / 100
        : Math.max(pillarHeightCm / 100, 1.92);
  const bayZoneY = bayZoneBottom + bayZoneH / 2;

  return (
    <group>
      {/* Clickable Bay Column Zones (click a column directly to select active target bay) */}
      {bayCenters.map((bay, bi) => {
        const isActive = activeBayIndex === bi;
        return (
          <group
            key={`bay-zone-${bi}`}
            position={[bay.centerX, bayZoneY, BACK_WALL_Z + 0.008]}
            userData={{ ignoreRaycastDrag: true }}
          >
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                if (wasJustDragging()) return;
                setActiveBayIndex(bi);
              }}
            >
              <planeGeometry args={[bay.widthM - 0.05, bayZoneH]} />
              <meshBasicMaterial
                color="#2F3E30"
                transparent
                opacity={isActive ? 0.035 : 0.0}
                depthWrite={false}
              />
            </mesh>
            <SelectedWireframe
              visible={isActive}
              size={[bay.widthM - 0.04, bayZoneH - 0.02, 0.008]}
              color="#2F3E30"
              opacity={0.35}
            />
          </group>
        );
      })}

      {pillarXs.map((px, i) => (
        <SlottedPillar3D
          key={i}
          x={px}
          pillarHeightM={pillarHeightCm / 100}
          ceilingHeightM={ceilingHeightCm / 100}
          hasDesk={hasDesk}
          mountMode={mountMode}
          metalMat={metalMat}
          explodedView={explodedView}
        />
      ))}

      {wallModules.map((mod) => {
        const bay = bayCenters[mod.bayIndex];
        if (!bay) return null;
        return (
          <WallModuleMesh3D
            key={mod.id}
            mod={mod}
            centerX={bay.centerX}
            widthM={bay.widthM}
            isColliding={collision.collidingModuleIds.includes(mod.id)}
          />
        );
      })}
    </group>
  );
}

export function RoomObstacles3D() {
  const mats = useStudioMaterials();
  const obstacles = useDeskStore((s) => s.obstacles);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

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

  if (obstacles.length === 0) return null;

  return (
    <group>
      {obstacles.map((obs) => {
        const wM = obs.widthCm / 100;
        const hM = obs.heightCm / 100;
        const xM = obs.xCm / 100;
        const yM = obs.yCm / 100 + hM / 2;
        const isCol = collision.collidingObstacleIds.includes(obs.id);
        const isSel =
          selectedTarget?.type === "obstacle" && selectedTarget.obstacleId === obs.id;

        const obsDragData = {
          dragTarget: {
            kind: "obstacle" as const,
            id: obs.id,
            skuId: `obstacle:${obs.type}`,
          },
        };

        if (obs.type === "outlet") {
          return (
            <group
              key={obs.id}
              position={[xM, yM, BACK_WALL_Z + 0.008]}
              userData={obsDragData}
              onClick={(e) => {
                e.stopPropagation();
                if (wasJustDragging()) return;
                setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
              }}
            >
              <mesh material={mats.warmWhite} castShadow>
                <boxGeometry args={[wM, hM, 0.012]} />
              </mesh>
              <mesh position={[0, 0.022, 0.007]} material={mats.holeDark}>
                <boxGeometry args={[0.045, 0.026, 0.003]} />
              </mesh>
              <mesh position={[0, -0.022, 0.007]} material={mats.holeDark}>
                <boxGeometry args={[0.045, 0.026, 0.003]} />
              </mesh>
              <SelectedWireframe
                visible={isCol || isSel}
                size={[wM + 0.02, hM + 0.02, 0.022]}
                color={isCol ? "#B93829" : "#2F3E30"}
                opacity={0.9}
              />
            </group>
          );
        }

        if (obs.type === "door") {
          return (
            <group
              key={obs.id}
              position={[xM, yM, BACK_WALL_Z + 0.02]}
              userData={obsDragData}
              onClick={(e) => {
                e.stopPropagation();
                if (wasJustDragging()) return;
                setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
              }}
            >
              {/* Architectural door slab + trim frame */}
              <mesh material={mats.woodFace.oak} castShadow receiveShadow>
                <boxGeometry args={[wM, hM, 0.036]} />
              </mesh>
              <mesh position={[0, 0, 0.014]} material={mats.creamLeather}>
                <boxGeometry args={[wM - 0.09, hM - 0.09, 0.016]} />
              </mesh>
              <mesh position={[wM / 2 - 0.11, -0.05, 0.034]} material={mats.brass}>
                <boxGeometry args={[0.085, 0.016, 0.028]} />
              </mesh>
              {isCol && (
                <mesh position={[0, 0, 0.028]}>
                  <boxGeometry args={[wM + 0.02, hM + 0.02, 0.01]} />
                  <meshBasicMaterial color="#B93829" transparent opacity={0.18} depthWrite={false} />
                </mesh>
              )}
              <SelectedWireframe
                visible={isCol || isSel}
                size={[wM + 0.02, hM + 0.02, 0.06]}
                color={isCol ? "#B93829" : "#2F3E30"}
                opacity={0.92}
              />
            </group>
          );
        }

        // Window & Bay Window
        const sillDepth = obs.type === "bay_window" ? 0.16 : 0.06;
        return (
          <group
            key={obs.id}
            position={[xM, yM, BACK_WALL_Z + 0.02]}
            userData={obsDragData}
            onClick={(e) => {
              e.stopPropagation();
              if (wasJustDragging()) return;
              setSelectedTarget({ type: "obstacle", obstacleId: obs.id });
            }}
          >
            {/* Outer architectural casing */}
            <mesh material={mats.matteBlack}>
              <boxGeometry args={[wM, hM, 0.028]} />
            </mesh>
            {/* Frosted daylight glass */}
            <mesh position={[0, 0, 0.008]}>
              <planeGeometry args={[wM - 0.07, hM - 0.07]} />
              <meshStandardMaterial
                color="#DCE5E8"
                roughness={0.14}
                metalness={0.08}
                emissive="#E8EFF2"
                emissiveIntensity={0.28}
              />
            </mesh>
            {/* Center mullion */}
            <mesh position={[0, 0, 0.015]} material={mats.matteBlack}>
              <boxGeometry args={[0.026, hM - 0.05, 0.012]} />
            </mesh>
            {/* Stone/birch sill */}
            <mesh position={[0, -hM / 2 - 0.015, sillDepth / 2]} castShadow receiveShadow material={mats.warmWhite}>
              <boxGeometry args={[wM + 0.06, 0.03, sillDepth]} />
            </mesh>
            {isCol && (
              <mesh position={[0, 0, 0.024]}>
                <boxGeometry args={[wM + 0.02, hM + 0.02, 0.01]} />
                <meshBasicMaterial color="#B93829" transparent opacity={0.18} depthWrite={false} />
              </mesh>
            )}
            <SelectedWireframe
              visible={isCol || isSel}
              size={[wM + 0.02, hM + 0.02, sillDepth + 0.02]}
              color={isCol ? "#B93829" : "#2F3E30"}
              opacity={0.92}
            />
          </group>
        );
      })}
    </group>
  );
}

function DesktopSingleItem3D({
  item,
  hasRiser,
  hasDesk,
  wallModules,
  pegboardAnchor,
}: {
  item: PlacedItem;
  hasRiser: boolean;
  hasDesk: boolean;
  wallModules: WallModule[];
  pegboardAnchor: { x: number; y: number } | null;
}) {
  const mats = useStudioMaterials();
  const ghostMat = useGhostMaterial();
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const lampOn = useDeskStore((s) => s.lampOn);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const dragSession = useDeskStore((s) => s.dragSession);
  const lastPlacedTarget = useDeskStore((s) => s.lastPlacedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const screenTex = useMemo(() => getMonitorScreenTexture(), []);
  const outerGroupRef = useRef<THREE.Group>(null);
  const settleYRef = useRef(0);
  const lastSettleAtRef = useRef(0);

  useEffect(() => {
    if (
      lastPlacedTarget?.id === item.instanceId &&
      lastPlacedTarget.at !== lastSettleAtRef.current &&
      !prefersReducedMotion()
    ) {
      lastSettleAtRef.current = lastPlacedTarget.at;
      settleYRef.current = 0.018;
    }
  }, [lastPlacedTarget, item.instanceId]);

  useFrame((state, delta) => {
    if (settleYRef.current <= 0.0004) {
      if (outerGroupRef.current && outerGroupRef.current.position.y !== 0) {
        outerGroupRef.current.position.y = 0;
      }
      return;
    }
    const dt = Math.min(delta, 0.05);
    settleYRef.current *= Math.exp(-16 * dt);
    if (outerGroupRef.current) {
      outerGroupRef.current.position.y = settleYRef.current;
    }
    state.invalidate();
  });

  useEffect(() => {
    return () => {
      screenTex?.dispose();
    };
  }, [screenTex]);

  const isSelected =
    selectedTarget?.type === "instance" &&
    selectedTarget.instanceId === item.instanceId;
  const isBeingDragged =
    dragSession?.mode === "dragging_existing" &&
    dragSession.draggingTargetId === item.instanceId;
  const isGhost = item.buyPhase === "phase_2" || isBeingDragged;

  const isShelfMounted = item.mountZone === "shelf";
  const isFloorMounted = item.mountZone === "floor";
  const hostMod =
    isShelfMounted && item.wallModuleId
      ? wallModules.find((m) => m.id === item.wallModuleId)
      : null;

  const isPegAcc =
    item.skuId === "RND-HOK-01" ||
    item.skuId === "RND-HK-SMALL" ||
    item.skuId === "RND-BOX-ORG";

  const dragUserData = useMemo(
    () => ({
      dragTarget: {
        kind: isPegAcc
          ? ("pegboard_accessory" as const)
          : ("placed_item" as const),
        id: item.instanceId,
        skuId: item.skuId,
      },
    }),
    [isPegAcc, item.instanceId, item.skuId]
  );

  const woodFinish: WoodFinishId =
    item.variantId === "birch" || item.variantId === "oak" || item.variantId === "walnut"
      ? item.variantId
      : "walnut";

  if (!hasDesk && !isShelfMounted && !isPegAcc && !isFloorMounted) {
    return null;
  }

  const shelfBaseY = hostMod
    ? getHostSurfaceYCm(hostMod) / 100
    : (item.yCm ?? 146) / 100;

  const hostDepthM = hostMod?.type === "drawer_cabinet" ? 0.31 : 0.29;
  const surfaceY = isFloorMounted
    ? 0.007
    : isShelfMounted
      ? shelfBaseY
      : hasRiser && item.skuId !== "RND-RSR-120"
        ? DESK_HEIGHT + 0.1
        : DESK_HEIGHT;
  const xM =
    isShelfMounted || isFloorMounted || isPegAcc
      ? item.xCm / 100
      : (deskOffsetXCm + item.xCm) / 100;
  const zM = isShelfMounted
    ? BACK_WALL_Z + 0.022 + hostDepthM / 2
    : DESK_Z + item.zCm / 100;
  const rotRad = ((item.rotationDeg ?? 0) * Math.PI) / 180;

  const onClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (wasJustDragging()) return;
    setSelectedTarget({ type: "instance", instanceId: item.instanceId });
  };

  const metalMat = isGhost
    ? ghostMat
    : item.variantId === "brushed_silver"
      ? mats.brushedSilver
      : mats.matteBlack;

  const renderItemBody = () => {
    switch (item.skuId) {
    case "RND-RSR-120": {
      const riserH = 0.1;
      return (
        <group position={[xM, surfaceY, zM]} onClick={onClick}>
          <RoundedBox
            position={[0, riserH - 0.011, 0]}
            args={[1.18, 0.022, 0.24]}
            radius={0.003}
            smoothness={2}
            castShadow={!isGhost}
            receiveShadow={!isGhost}
            material={isGhost ? ghostMat : mats.woodFace[woodFinish]}
          />
          {[-0.5, 0.5].map((lx, i) => (
            <mesh key={i} position={[lx, (riserH - 0.022) / 2, 0]} castShadow={!isGhost} material={isGhost ? ghostMat : mats.matteBlack}>
              <boxGeometry args={[0.024, riserH - 0.022, 0.21]} />
            </mesh>
          ))}
          <SelectedWireframe
            visible={isSelected}
            position={[0, riserH / 2, 0]}
            size={[1.2, riserH + 0.01, 0.25]}
            color="#2F3E30"
          />
        </group>
      );
    }

    case "RND-OWN-MONITOR": {
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          <mesh position={[0, 0.006, 0.02]} castShadow receiveShadow material={metalMat}>
            <boxGeometry args={[0.24, 0.012, 0.18]} />
          </mesh>
          <mesh position={[0, 0.14, -0.04]} rotation={[0.12, 0, 0]} castShadow material={metalMat}>
            <boxGeometry args={[0.045, 0.26, 0.018]} />
          </mesh>
          <group position={[0, 0.27, 0.01]}>
            <mesh castShadow material={metalMat}>
              <boxGeometry args={[0.61, 0.35, 0.016]} />
            </mesh>
            <mesh position={[0, 0, 0.009]}>
              <planeGeometry args={[0.59, 0.33]} />
              <meshStandardMaterial
                map={screenTex}
                emissiveMap={screenTex ?? undefined}
                emissive="#D8C3A4"
                emissiveIntensity={0.22}
                roughness={0.58}
                metalness={0.04}
              />
            </mesh>
          </group>
          <SelectedWireframe visible={isSelected} position={[0, 0.23, 0]} size={[0.63, 0.45, 0.2]} color="#2F3E30" />
        </group>
      );
    }

    case "RND-PROP-PS5": {
      const shellMat = item.variantId === "matte_black" ? mats.matteBlack : mats.warmWhite;
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          {/* Base circular pedestal */}
          <mesh position={[0, 0.006, 0]} castShadow material={mats.matteBlack}>
            <cylinderGeometry args={[0.065, 0.072, 0.012, 20]} />
          </mesh>
          {/* Central glossy spine */}
          <mesh position={[0, 0.185, 0]} castShadow material={mats.holeDark}>
            <boxGeometry args={[0.064, 0.35, 0.2]} />
          </mesh>
          {/* Left & Right matte contoured faceplates */}
          <mesh position={[-0.04, 0.195, 0]} rotation={[0, 0, 0.025]} castShadow material={shellMat}>
            <boxGeometry args={[0.014, 0.365, 0.215]} />
          </mesh>
          <mesh position={[0.04, 0.195, 0]} rotation={[0, 0, -0.025]} castShadow material={shellMat}>
            <boxGeometry args={[0.014, 0.365, 0.215]} />
          </mesh>
          {/* Subtle architectural LED strip */}
          <mesh position={[-0.033, 0.26, 0.085]}>
            <boxGeometry args={[0.004, 0.14, 0.006]} />
            <meshStandardMaterial color="#5885B5" emissive="#5885B5" emissiveIntensity={0.45} roughness={0.2} />
          </mesh>
          <SelectedWireframe visible={isSelected} position={[0, 0.19, 0]} size={[0.14, 0.4, 0.25]} color="#2F3E30" />
        </group>
      );
    }

    case "RND-PROP-PC": {
      const chassisMat = item.variantId === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          <RoundedBox position={[0, 0.2, 0]} args={[0.19, 0.38, 0.24]} radius={0.008} smoothness={3} castShadow receiveShadow>
            <primitive object={chassisMat} attach="material" />
          </RoundedBox>
          {/* Tinted glass side showcase window */}
          <mesh position={[-0.096, 0.21, 0]}>
            <planeGeometry args={[0.2, 0.28]} />
            <meshStandardMaterial color="#181917" roughness={0.14} metalness={0.25} />
          </mesh>
          {/* Walnut lower front accent strip */}
          <mesh position={[0, 0.045, 0.121]} material={mats.woodFace.walnut}>
            <boxGeometry args={[0.16, 0.055, 0.006]} />
          </mesh>
          <mesh position={[0.06, 0.34, 0.122]}>
            <sphereGeometry args={[0.005, 10, 10]} />
            <meshStandardMaterial color="#C77D5B" emissive="#C77D5B" emissiveIntensity={0.5} />
          </mesh>
          <SelectedWireframe visible={isSelected} position={[0, 0.2, 0]} size={[0.22, 0.42, 0.27]} color="#2F3E30" />
        </group>
      );
    }

    case "RND-PROP-TURNTABLE": {
      const plinthMat = item.variantId === "matte_black" ? mats.matteBlack : mats.woodFace.walnut;
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          <RoundedBox position={[0, 0.032, 0]} args={[0.38, 0.064, 0.23]} radius={0.006} smoothness={2} castShadow receiveShadow>
            <primitive object={plinthMat} attach="material" />
          </RoundedBox>
          {/* Aluminum platter & black vinyl LP */}
          <mesh position={[-0.04, 0.068, 0]} material={mats.brushedSilver}>
            <cylinderGeometry args={[0.095, 0.095, 0.008, 28]} />
          </mesh>
          <mesh position={[-0.04, 0.074, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.09, 0.09, 0.003, 28]} />
          </mesh>
          <mesh position={[-0.04, 0.076, 0]} material={mats.terracotta}>
            <cylinderGeometry args={[0.026, 0.026, 0.003, 18]} />
          </mesh>
          {/* Tonearm gimbal + arm */}
          <mesh position={[0.12, 0.075, -0.05]} material={mats.brushedSilver}>
            <cylinderGeometry args={[0.016, 0.018, 0.022, 14]} />
          </mesh>
          <mesh position={[0.08, 0.086, 0]} rotation={[0.04, -0.35, Math.PI / 2]} material={mats.brushedSilver}>
            <cylinderGeometry args={[0.0035, 0.0035, 0.14, 10]} />
          </mesh>
          <SelectedWireframe visible={isSelected} position={[0, 0.05, 0]} size={[0.4, 0.11, 0.25]} color="#2F3E30" />
        </group>
      );
    }

    case "RND-PROP-BOOKS": {
      const sp1 = item.variantId === "moss_neutral" ? mats.oliveLeaf : mats.terracotta;
      const sp2 = item.variantId === "moss_neutral" ? mats.woodFace.walnut : mats.bookCovers[0];
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          <mesh position={[0, 0.016, 0]} castShadow receiveShadow material={sp2}>
            <boxGeometry args={[0.24, 0.032, 0.17]} />
          </mesh>
          <mesh position={[0.005, 0.046, 0]} rotation={[0, 0.06, 0]} castShadow material={sp1}>
            <boxGeometry args={[0.22, 0.028, 0.16]} />
          </mesh>
          <mesh position={[-0.006, 0.072, 0]} rotation={[0, -0.04, 0]} castShadow material={mats.warmWhite}>
            <boxGeometry args={[0.2, 0.024, 0.15]} />
          </mesh>
          <SelectedWireframe visible={isSelected} position={[0, 0.05, 0]} size={[0.27, 0.11, 0.2]} color="#2F3E30" />
        </group>
      );
    }

    case "RND-LMP-WARM": {
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, 0.35 + rotRad, 0]} onClick={onClick}>
          {/* 圆形加重底座 */}
          <mesh position={[0, 0.012, 0]} castShadow={!isGhost} receiveShadow={!isGhost} material={metalMat}>
            <cylinderGeometry args={[0.085, 0.09, 0.024, 24]} />
          </mesh>
          {/* 下灯臂 */}
          <mesh position={[-0.02, 0.17, -0.02]} rotation={[0.14, 0, 0.16]} castShadow={!isGhost} material={metalMat}>
            <cylinderGeometry args={[0.007, 0.007, 0.32, 12]} />
          </mesh>
          {/* 关节黄铜轴 */}
          <mesh position={[-0.048, 0.32, -0.04]} rotation={[0, 0, Math.PI / 2]} material={isGhost ? ghostMat : mats.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.024, 12]} />
          </mesh>
          {/* 上灯臂 */}
          <mesh position={[0.04, 0.41, 0.01]} rotation={[-0.25, 0, -0.58]} castShadow={!isGhost} material={metalMat}>
            <cylinderGeometry args={[0.006, 0.006, 0.26, 12]} />
          </mesh>
          {/* 锥形金属灯罩 */}
          <group position={[0.14, 0.46, 0.04]} rotation={[0.12, 0, -0.45]}>
            <mesh castShadow={!isGhost} material={metalMat}>
              <coneGeometry args={[0.075, 0.11, 24, 1, true]} />
            </mesh>
            {!isGhost && (
              <mesh position={[0, -0.045, 0]}>
                <sphereGeometry args={[0.024, 16, 16]} />
                <meshStandardMaterial
                  color="#FFE5BA"
                  emissive="#FFB866"
                  emissiveIntensity={lampOn ? 2.6 : 0.05}
                />
              </mesh>
            )}
            {lampOn && !isGhost && (
              <pointLight
                position={[0, -0.08, 0]}
                color="#FFD9A0"
                intensity={0.92}
                distance={2.1}
                decay={2}
              />
            )}
          </group>
          <SelectedWireframe visible={isSelected || isGhost} position={[0, 0.25, 0]} size={[0.28, 0.52, 0.24]} color={isGhost ? "#2F3E30" : "#C7A47C"} />
        </group>
      );
    }

    case "RND-OWN-MARSHALL": {
      const bodyMat =
        item.variantId === "black_brass" ? mats.matteBlack : mats.creamLeather;
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, -0.22 + rotRad, 0]} onClick={onClick}>
          <RoundedBox position={[0, 0.075, 0]} args={[0.26, 0.15, 0.14]} radius={0.01} smoothness={3} castShadow receiveShadow>
            <primitive object={bodyMat} attach="material" />
          </RoundedBox>
          <mesh position={[0, 0.075, 0.068]} material={mats.speakerCloth}>
            <boxGeometry args={[0.23, 0.125, 0.01]} />
          </mesh>
          <mesh position={[0, 0.151, 0.03]} material={mats.brass}>
            <boxGeometry args={[0.22, 0.005, 0.045]} />
          </mesh>
          {[-0.06, -0.02, 0.02, 0.06].map((kx, ki) => (
            <mesh key={ki} position={[kx, 0.159, 0.03]} material={mats.brass}>
              <cylinderGeometry args={[0.008, 0.008, 0.012, 12]} />
            </mesh>
          ))}
          <SelectedWireframe visible={isSelected} position={[0, 0.08, 0]} size={[0.28, 0.17, 0.16]} />
        </group>
      );
    }

    case "RND-TRY-01": {
      const trayMat = isGhost ? ghostMat : item.variantId === "matte_black" ? mats.matteBlack : mats.woodFace.walnut;
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          <mesh position={[0, 0.009, 0]} castShadow={!isGhost} receiveShadow={!isGhost} material={trayMat}>
            <boxGeometry args={[0.26, 0.018, 0.16]} />
          </mesh>
          <mesh position={[0, 0.019, 0]} material={isGhost ? ghostMat : mats.charcoalPot}>
            <boxGeometry args={[0.23, 0.004, 0.13]} />
          </mesh>
          <mesh position={[-0.04, 0.024, 0]} rotation={[0, 0.2, Math.PI / 2]} material={isGhost ? ghostMat : mats.brass}>
            <cylinderGeometry args={[0.004, 0.004, 0.11, 10]} />
          </mesh>
          <SelectedWireframe visible={isSelected || isGhost} position={[0, 0.015, 0]} size={[0.28, 0.04, 0.18]} color={isGhost ? "#2F3E30" : "#C7A47C"} />
        </group>
      );
    }

    case "RND-PLT-MINI": {
      const potMat =
        item.variantId === "charcoal_pot" ? mats.charcoalPot : mats.terracotta;
      // Natural tapered potted olive/ficus tree with woody stems + sculpted leaf blades
      const leafClusters: Array<[number, number, number, number, number, number, number]> = [
        [0.022, 0.145, 0.012, 0.35, 0.4, 0.65, 1.0],
        [-0.024, 0.155, 0.018, -0.45, 1.9, 0.55, 0.95],
        [0.012, 0.175, -0.02, -0.35, 3.2, -0.5, 1.05],
        [-0.018, 0.19, -0.012, 0.45, 4.5, -0.4, 0.9],
        [0.034, 0.165, -0.008, 0.6, 5.4, 0.35, 0.92],
        [-0.036, 0.135, -0.012, -0.6, 2.5, -0.3, 0.85],
        [0.004, 0.21, 0.01, 0.25, 1.1, 0.25, 0.9],
        [0.028, 0.195, 0.018, 0.42, 0.75, 0.48, 0.88],
        [-0.012, 0.165, 0.03, 0.55, 2.8, 0.3, 0.84],
        [0.014, 0.13, -0.028, -0.5, 4.0, -0.35, 0.82],
        [-0.028, 0.2, 0.008, -0.38, 1.5, -0.42, 0.86],
        [0.0, 0.225, -0.004, 0.18, 2.2, 0.15, 0.88],
      ];
      return (
        <group position={[xM, surfaceY, zM]} rotation={[0, rotRad, 0]} onClick={onClick}>
          {/* Sculpted ceramic pot + rim */}
          <mesh position={[0, 0.046, 0]} castShadow receiveShadow material={potMat}>
            <cylinderGeometry args={[0.056, 0.042, 0.092, 24]} />
          </mesh>
          <mesh position={[0, 0.088, 0]} castShadow material={potMat}>
            <torusGeometry args={[0.054, 0.005, 10, 24]} />
          </mesh>
          <mesh position={[0, 0.089, 0]} material={mats.charcoalPot}>
            <cylinderGeometry args={[0.05, 0.05, 0.008, 20]} />
          </mesh>
          {/* Asymmetrical main + secondary woody branches */}
          <mesh position={[0, 0.145, 0]} rotation={[0.08, 0, -0.07]} castShadow material={mats.woodFace.walnut}>
            <cylinderGeometry args={[0.0032, 0.0065, 0.125, 10]} />
          </mesh>
          <mesh position={[0.016, 0.15, 0.006]} rotation={[0.25, 0.2, -0.42]} castShadow material={mats.woodFace.walnut}>
            <cylinderGeometry args={[0.0022, 0.004, 0.065, 8]} />
          </mesh>
          <mesh position={[-0.014, 0.148, -0.005]} rotation={[-0.22, -0.2, 0.45]} castShadow material={mats.woodFace.walnut}>
            <cylinderGeometry args={[0.0022, 0.004, 0.06, 8]} />
          </mesh>
          {/* Slender lanceolate leaf blades */}
          {leafClusters.map(([lx, ly, lz, rx, ry, rz, sc], li) => (
            <mesh
              key={li}
              position={[lx, ly, lz]}
              rotation={[rx, ry, rz]}
              scale={[0.024 * sc, 0.004, 0.0095 * sc]}
              castShadow
              material={mats.oliveLeaf}
            >
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
          <SelectedWireframe visible={isSelected} position={[0, 0.11, 0]} size={[0.14, 0.24, 0.14]} />
        </group>
      );
    }

    case "RND-HOK-01": {
      const hasExplicitPos =
        item.mountZone === "pegboard" && typeof item.yCm === "number";
      const px = hasExplicitPos
        ? xM
        : pegboardAnchor
          ? pegboardAnchor.x - 0.18
          : xM;
      const py = hasExplicitPos
        ? (item.yCm as number) / 100
        : pegboardAnchor
          ? pegboardAnchor.y - 0.06
          : 1.24;
      const pz = BACK_WALL_Z + 0.046;
      return (
        <group position={[px, py, pz]} onClick={onClick}>
          <mesh castShadow={!isGhost} material={metalMat}>
            <boxGeometry args={[0.035, 0.03, 0.07]} />
          </mesh>
          <mesh position={[0, -0.04, 0.035]} rotation={[0, 0, 0]} material={isGhost ? ghostMat : mats.matteBlack}>
            <torusGeometry args={[0.055, 0.009, 10, 24, Math.PI]} />
          </mesh>
          {[-0.055, 0.055].map((ex, ei) => (
            <mesh key={ei} position={[ex, -0.055, 0.035]} rotation={[0, 0, Math.PI / 2]} material={isGhost ? ghostMat : mats.creamLeather}>
              <cylinderGeometry args={[0.026, 0.026, 0.022, 16]} />
            </mesh>
          ))}
          <SelectedWireframe visible={isSelected || isGhost} position={[0, -0.03, 0.02]} size={[0.14, 0.12, 0.09]} color={isGhost ? "#2F3E30" : "#C7A47C"} />
        </group>
      );
    }

    case "RND-BOX-ORG": {
      const hasExplicitPos =
        item.mountZone === "pegboard" && typeof item.yCm === "number";
      const px = hasExplicitPos
        ? xM
        : pegboardAnchor
          ? pegboardAnchor.x + 0.16
          : xM;
      const py = hasExplicitPos
        ? (item.yCm as number) / 100
        : pegboardAnchor
          ? pegboardAnchor.y + 0.04
          : 1.34;
      const pz = BACK_WALL_Z + 0.09;
      const boxMat = isGhost ? ghostMat : item.variantId === "matte_black" ? mats.matteBlack : mats.warmWhite;
      return (
        <group position={[px, py, pz]} onClick={onClick}>
          <mesh castShadow={!isGhost} receiveShadow={!isGhost} material={boxMat}>
            <boxGeometry args={[0.16, 0.1, 0.09]} />
          </mesh>
          <mesh position={[0, 0.045, 0]} material={isGhost ? ghostMat : mats.holeDark}>
            <boxGeometry args={[0.145, 0.015, 0.075]} />
          </mesh>
          <SelectedWireframe visible={isSelected || isGhost} size={[0.18, 0.12, 0.11]} color={isGhost ? "#2F3E30" : "#C7A47C"} />
        </group>
      );
    }

    default: {
      const hasExplicitPos =
        item.mountZone === "pegboard" && typeof item.yCm === "number";
      const px = hasExplicitPos
        ? xM
        : pegboardAnchor
          ? pegboardAnchor.x
          : xM;
      const py = hasExplicitPos
        ? (item.yCm as number) / 100
        : pegboardAnchor
          ? pegboardAnchor.y - 0.08
          : 1.24;
      return (
        <group position={[px, py, BACK_WALL_Z + 0.06]} onClick={onClick}>
          <mesh castShadow={!isGhost} material={metalMat}>
            <boxGeometry args={[0.03, 0.05, 0.05]} />
          </mesh>
          <SelectedWireframe visible={isSelected || isGhost} size={[0.06, 0.08, 0.08]} color={isGhost ? "#2F3E30" : "#C7A47C"} />
        </group>
      );
    }
    }
  };

  return (
    <group ref={outerGroupRef} userData={dragUserData}>
      {renderItemBody()}
    </group>
  );
}

export function DesktopItems3D() {
  const placedItems = useDeskStore((s) => s.placedItems);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const explodedView = useDeskStore((s) => s.explodedView);

  const desktopGroupRef = useRef<THREE.Group>(null);
  const pegAccGroupRef = useRef<THREE.Group>(null);
  const explodeRef = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetExplode = explodedView ? 1 : 0;
    const settled = Math.abs(explodeRef.current - targetExplode) < 0.001;
    explodeRef.current = settled
      ? targetExplode
      : THREE.MathUtils.lerp(
          explodeRef.current,
          targetExplode,
          prefersReducedMotion() ? 1 : 1 - Math.exp(-8.5 * dt)
        );
    if (!settled) state.invalidate();
    const e = explodeRef.current;
    if (desktopGroupRef.current) {
      desktopGroupRef.current.position.y = e * 0.28;
    }
    if (pegAccGroupRef.current) {
      pegAccGroupRef.current.position.z = e * 0.34;
      pegAccGroupRef.current.position.y = e * 0.025;
    }
  });

  const risers = placedItems.filter((p) => p.skuId === "RND-RSR-120");
  const { bayCenters } = useMemo(() => computeBayLayout(wallBays), [wallBays]);
  const pegMod = wallModules.find((m) => m.type === "pegboard");
  const pegBay = pegMod ? bayCenters[pegMod.bayIndex] : null;
  const pegboardAnchor =
    pegMod && pegBay ? { x: pegBay.centerX, y: pegMod.yCm / 100 } : null;

  const isPegboardAccSku = (skuId: string) =>
    skuId === "RND-HOK-01" ||
    skuId === "RND-HK-SMALL" ||
    skuId === "RND-BOX-ORG";

  return (
    <group>
      <group ref={desktopGroupRef}>
        {placedItems
          .filter((item) => !isPegboardAccSku(item.skuId))
          .map((item) => (
            <DesktopSingleItem3D
              key={item.instanceId}
              item={item}
              hasRiser={
                (item.mountZone ?? "desktop") === "desktop" &&
                item.skuId !== "RND-RSR-120" &&
                risers.some(
                  (r) =>
                    (r.mountZone ?? "desktop") === "desktop" &&
                    Math.abs(item.xCm - r.xCm) < 58 &&
                    Math.abs(item.zCm - r.zCm) < 16
                )
              }
              hasDesk={hasDesk}
              wallModules={wallModules}
              pegboardAnchor={pegboardAnchor}
            />
          ))}
      </group>
      <group ref={pegAccGroupRef}>
        {placedItems
          .filter((item) => isPegboardAccSku(item.skuId))
          .map((item) => (
            <DesktopSingleItem3D
              key={item.instanceId}
              item={item}
              hasRiser={false}
              hasDesk={hasDesk}
              wallModules={wallModules}
              pegboardAnchor={pegboardAnchor}
            />
          ))}
      </group>
    </group>
  );
}

export function computeCadAnchors(
  deskLength: number,
  deskDepthCm: number,
  wallBays: WallBaySpec[],
  pillarHeightCm: number,
  mountMode: "wall_track" | "floor_tension",
  hasDesk: boolean = true,
  wallWidthCm: number = 240,
  ceilingHeightCm: number = 260,
  deskOffsetXCm: number = 0
) {
  const { totalWidthM } = computeBayLayout(wallBays);
  const deskW = hasDesk ? deskLength / 100 : 0;
  const deskCenterM = deskOffsetXCm / 100;
  const depthM = deskDepthCm / 100;
  const wallM = wallWidthCm / 100;
  const overallWidthM = Math.max(deskW, totalWidthM, wallBays.length === 0 && !hasDesk ? wallM : 0);
  const overallWidthCm = Math.round(overallWidthM * 100);
  const overallHeightM =
    wallBays.length > 0
      ? mountMode === "floor_tension"
        ? ceilingHeightCm / 100
        : hasDesk
          ? 0.86 + pillarHeightCm / 100
          : Math.max(2.14, 0.22 + pillarHeightCm / 100)
      : hasDesk
        ? DESK_HEIGHT
        : ceilingHeightCm / 100;
  const overallHeightCm = Math.round(overallHeightM * 100);

  const widthY = Math.min(overallHeightM + 0.08, 2.64);
  const heightX = Math.min(-totalWidthM / 2, hasDesk ? deskCenterM - deskW / 2 : -overallWidthM / 2) - 0.2;
  const depthX = (hasDesk ? deskCenterM + deskW / 2 : overallWidthM / 2) + 0.16;
  const rulerZ = BACK_WALL_Z + 0.07;

  return {
    totalWidthM,
    deskW,
    depthM,
    overallWidthM,
    overallWidthCm,
    overallHeightM,
    overallHeightCm,
    widthY,
    heightX,
    depthX,
    rulerZ,
    hasDesk,
    widthAnchor: [0, widthY + 0.02, rulerZ] as const,
    heightAnchor: [heightX - 0.02, overallHeightM / 2, rulerZ] as const,
    depthAnchor: [depthX + 0.03, 0.72, DESK_Z] as const,
  };
}

export function CadRulers3D() {
  const showRulers = useDeskStore((s) => s.showRulers);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);

  const anchors = useMemo(
    () =>
      computeCadAnchors(
        deskLength,
        deskDepthCm,
        wallBays,
        pillarHeightCm,
        mountMode,
        hasDesk,
        wallWidthCm,
        ceilingHeightCm,
        deskOffsetXCm
      ),
    [deskLength, deskDepthCm, deskOffsetXCm, wallBays, pillarHeightCm, mountMode, hasDesk, wallWidthCm, ceilingHeightCm]
  );

  if (!showRulers || posterModalOpen || bomDrawerOpen) return null;

  const {
    overallWidthM,
    overallHeightM,
    depthM,
    widthY,
    heightX,
    depthX,
    rulerZ,
  } = anchors;

  // Also disable raycasting on Rulers so dimension lines never intercept clicks
  return (
    <group userData={{ ignoreRaycastDrag: true }}>
      <Line
        points={[
          [-overallWidthM / 2, widthY, rulerZ],
          [overallWidthM / 2, widthY, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
        transparent
        opacity={0.78}
      />
      <Line
        points={[
          [-overallWidthM / 2, widthY - 0.035, rulerZ],
          [-overallWidthM / 2, widthY + 0.02, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
      />
      <Line
        points={[
          [overallWidthM / 2, widthY - 0.035, rulerZ],
          [overallWidthM / 2, widthY + 0.02, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
      />

      <Line
        points={[
          [heightX, 0.005, rulerZ],
          [heightX, overallHeightM, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
        transparent
        opacity={0.78}
      />
      <Line
        points={[
          [heightX - 0.025, 0.005, rulerZ],
          [heightX + 0.03, 0.005, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
      />
      <Line
        points={[
          [heightX - 0.025, overallHeightM, rulerZ],
          [heightX + 0.03, overallHeightM, rulerZ],
        ]}
        color="#77766F"
        lineWidth={1}
      />

      {hasDesk && (
        <>
          <Line
            points={[
              [depthX, 0.02, DESK_Z - depthM / 2],
              [depthX, 0.02, DESK_Z + depthM / 2],
            ]}
            color="#805536"
            lineWidth={1}
            transparent
            opacity={0.75}
          />
          <Line
            points={[
              [depthX - 0.03, 0.02, DESK_Z - depthM / 2],
              [depthX + 0.025, 0.02, DESK_Z - depthM / 2],
            ]}
            color="#805536"
            lineWidth={1}
          />
          <Line
            points={[
              [depthX - 0.03, 0.02, DESK_Z + depthM / 2],
              [depthX + 0.025, 0.02, DESK_Z + depthM / 2],
            ]}
            color="#805536"
            lineWidth={1}
          />
        </>
      )}
    </group>
  );
}

export function SmartSnapGuides3D() {
  const dragPreview = useDeskStore((s) => s.dragPreview);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);

  if (!dragPreview) return null;

  const snap = evaluateStageDropTarget({
    skuId: dragPreview.skuId,
    normX: dragPreview.normX,
    normY: dragPreview.normY,
    deskLength,
    deskDepthCm,
    wallBays,
    wallModules,
    hasDesk,
    wallWidthCm,
    ceilingHeightCm,
  });

  const guideColor = snap.valid ? "#2F3E30" : "#C77D5B";
  const { pillarXs } = computeBayLayout(wallBays);

  const wM = Math.max(0.12, snap.widthCm / 100);
  const dM = Math.max(0.06, snap.depthCm / 100);
  const hM = Math.max(0.06, snap.heightCm / 100);
  const xM = snap.xCm / 100;
  const yM =
    snap.kind === "wall_module" || snap.kind === "pegboard_accessory"
      ? snap.yCm / 100
      : snap.kind === "obstacle"
        ? snap.yCm / 100 + hM / 2
        : snap.kind === "shelf_prop"
          ? snap.yCm / 100 + hM / 2
          : DESK_HEIGHT + hM / 2 + 0.005;
  const zM =
    snap.kind === "wall_module"
      ? BACK_WALL_Z + dM / 2 + 0.025
      : snap.kind === "pegboard_accessory"
        ? BACK_WALL_Z + 0.065
        : snap.kind === "obstacle"
          ? BACK_WALL_Z + 0.03
          : snap.kind === "shelf_prop"
            ? BACK_WALL_Z + 0.175
            : DESK_Z + snap.zCm / 100;

  return (
    <group>
      {hasDesk && snap.kind !== "obstacle" && (
        <gridHelper
          args={[Math.max(2.4, deskLength / 100 + 0.2), 18, "#4A5D4B", "#C8C1B4"]}
          position={[0, DESK_HEIGHT + 0.003, DESK_Z]}
        />
      )}

      {snap.kind === "wall_module" && wallBays[snap.bayIndex] && (
        <>
          {[pillarXs[snap.bayIndex], pillarXs[snap.bayIndex + 1]].map(
            (px, pi) => (
              <mesh key={pi} position={[px, yM, BACK_WALL_Z + 0.032]}>
                <boxGeometry args={[0.044, hM + 0.16, 0.018]} />
                <meshBasicMaterial
                  color={guideColor}
                  transparent
                  opacity={0.45}
                />
              </mesh>
            )
          )}
        </>
      )}

      {snap.kind !== "base" && (
        <group position={[xM, yM, zM]}>
          <mesh>
            <boxGeometry args={[wM, hM, dM]} />
            <meshBasicMaterial
              color={guideColor}
              transparent
              opacity={snap.valid ? 0.22 : 0.26}
            />
          </mesh>
          <SelectedWireframe visible size={[wM + 0.01, hM + 0.01, dM + 0.01]} color={guideColor} opacity={0.85} />
        </group>
      )}
    </group>
  );
}
