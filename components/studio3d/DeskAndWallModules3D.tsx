"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html, Line, RoundedBox } from "@react-three/drei";
import { useStudioMaterials } from "@/components/studio3d/MaterialsContext";
import { useDeskStore, type PlacedItem } from "@/store/useDeskStore";
import type { WallBaySpec, WallModule } from "@/lib/supply-chain";
import type { MetalFinishId, WoodFinishId } from "@/types/catalog";

const DESK_HEIGHT = 0.75;
const DESK_TOP_THICK = 0.03;
const BACK_WALL_Z = -0.45;
const DESK_Z = -0.02;
const DESK_DEPTH = 0.76;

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
  const deskLength = useDeskStore((s) => s.deskLength);
  const woodFinish = useDeskStore((s) => s.deskTopVariantId);
  const metalFinish = useDeskStore((s) => s.deskFrameVariantId);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);

  const topGroupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const crossBeamRef = useRef<THREE.Mesh>(null);
  const currentWidthRef = useRef(deskLength / 100);

  const targetWidth = deskLength / 100;
  const woodBoxMats = mats.woodMultiBox[woodFinish];
  const frameMat =
    metalFinish === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    currentWidthRef.current = THREE.MathUtils.lerp(
      currentWidthRef.current,
      targetWidth,
      1 - Math.exp(-10 * dt)
    );
    const w = currentWidthRef.current;
    if (topGroupRef.current) {
      topGroupRef.current.scale.x = w;
    }
    const legX = w / 2 - 0.14;
    if (leftLegRef.current) leftLegRef.current.position.x = -legX;
    if (rightLegRef.current) rightLegRef.current.position.x = legX;
    if (crossBeamRef.current) {
      crossBeamRef.current.scale.x = Math.max(0.4, w - 0.32);
    }
  });

  const isTopSelected = selectedTarget?.type === "desk_top";
  const isFrameSelected = selectedTarget?.type === "desk_frame";
  const legH = DESK_HEIGHT - DESK_TOP_THICK;

  return (
    <group position={[0, 0, DESK_Z]}>
      {/* 实木/桦木海洋板长桌面（支持实时平滑伸缩 + 多层夹板切边） */}
      <group
        ref={topGroupRef}
        position={[0, DESK_HEIGHT - DESK_TOP_THICK / 2, 0]}
        scale={[targetWidth, 1, 1]}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedTarget({ type: "desk_top" });
        }}
      >
        <mesh castShadow receiveShadow material={woodBoxMats}>
          <boxGeometry args={[1, DESK_TOP_THICK, DESK_DEPTH]} />
        </mesh>
        {isTopSelected && (
          <mesh>
            <boxGeometry args={[1.004, DESK_TOP_THICK + 0.004, DESK_DEPTH + 0.004]} />
            <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.55} />
          </mesh>
        )}
      </group>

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
              setSelectedTarget({ type: "desk_frame" });
            }}
          >
            {/* 前后双立柱 */}
            <mesh
              position={[0, legH / 2, -DESK_DEPTH / 2 + 0.08]}
              castShadow
              receiveShadow
              material={frameMat}
            >
              <boxGeometry args={[0.045, legH, 0.045]} />
            </mesh>
            <mesh
              position={[0, legH / 2, DESK_DEPTH / 2 - 0.08]}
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
              <boxGeometry args={[0.048, 0.036, DESK_DEPTH - 0.12]} />
            </mesh>
            {/* 顶部承重托梁 */}
            <mesh
              position={[0, legH - 0.018, 0]}
              castShadow
              material={frameMat}
            >
              <boxGeometry args={[0.06, 0.032, DESK_DEPTH - 0.12]} />
            </mesh>
            {/* 中腰斜撑横档 */}
            <mesh position={[0, legH * 0.62, 0]} castShadow material={frameMat}>
              <boxGeometry args={[0.032, 0.028, DESK_DEPTH - 0.18]} />
            </mesh>
            {/* 底部黄铜调平脚垫 */}
            {[-DESK_DEPTH / 2 + 0.08, DESK_DEPTH / 2 - 0.08].map((fz, fi) => (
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
        position={[0, legH - 0.075, -DESK_DEPTH / 2 + 0.14]}
        scale={[Math.max(0.4, targetWidth - 0.32), 1, 1]}
        castShadow
        material={frameMat}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedTarget({ type: "desk_frame" });
        }}
      >
        <boxGeometry args={[1, 0.05, 0.04]} />
      </mesh>

      {isFrameSelected && !posterModalOpen && !bomDrawerOpen && (
        <Html position={[0, 0.38, DESK_DEPTH / 2]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none px-2.5 py-1 rounded-full bg-[#24211E] text-[#FBF8F2] text-[10.5px] whitespace-nowrap shadow-md">
            承重钢架 · {metalFinish === "matte_black" ? "哑光黑烤漆" : "拉丝银铝"}
          </div>
        </Html>
      )}
    </group>
  );
}

function SlottedPillar3D({
  x,
  pillarHeightM,
  mountMode,
  metalMat,
}: {
  x: number;
  pillarHeightM: number;
  mountMode: "wall_track" | "floor_tension";
  metalMat: THREE.MeshStandardMaterial;
}) {
  const mats = useStudioMaterials();
  const slotsRef = useRef<THREE.InstancedMesh>(null);

  const bottomY = mountMode === "floor_tension" ? 0 : 0.86;
  const actualHeight = mountMode === "floor_tension" ? 2.58 : pillarHeightM;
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

  return (
    <group position={[x, 0, 0]}>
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
          <mesh position={[0, 2.565, BACK_WALL_Z + 0.016]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.032, 0.026, 0.03, 20]} />
          </mesh>
          <mesh position={[0, 2.535, BACK_WALL_Z + 0.016]} material={mats.brass}>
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

  const cols = Math.max(8, Math.floor((widthM - 0.06) / 0.042));
  const rows = Math.max(4, Math.floor((heightM - 0.05) / 0.042));
  const total = cols * rows;

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    const startX = -((cols - 1) * 0.042) / 2;
    const startY = -((rows - 1) * 0.042) / 2;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(startX + c * 0.042, startY + r * 0.042, zFront);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [cols, rows, zFront]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, total]}
      material={mats.holeDark}
    >
      <cylinderGeometry args={[0.0045, 0.0045, 0.003, 10]} />
    </instancedMesh>
  );
}

function WallModuleMesh3D({
  mod,
  centerX,
  widthM,
}: {
  mod: WallModule;
  centerX: number;
  widthM: number;
}) {
  const mats = useStudioMaterials();
  const globalWood = useDeskStore((s) => s.deskTopVariantId);
  const globalMetal = useDeskStore((s) => s.deskFrameVariantId);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const toggleWallModuleOpen = useDeskStore((s) => s.toggleWallModuleOpen);

  const drawerTopRef = useRef<THREE.Group>(null);
  const glassDoorRef = useRef<THREE.Mesh>(null);
  const openProgressRef = useRef(0);

  const isSelected =
    selectedTarget?.type === "wall_module" && selectedTarget.moduleId === mod.id;

  const woodFinish: WoodFinishId =
    mod.finishId === "walnut" || mod.finishId === "birch" || mod.finishId === "oak"
      ? mod.finishId
      : globalWood;
  const metalFinish: MetalFinishId =
    mod.finishId === "matte_black" || mod.finishId === "brushed_silver"
      ? mod.finishId
      : globalMetal;

  const woodBoxMats = mats.woodMultiBox[woodFinish];
  const woodVertMats = mats.woodVerticalPanelBox[woodFinish];
  const woodFaceMat = mats.woodFace[woodFinish];
  const metalMat =
    metalFinish === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = mod.isOpen ? 1 : 0;
    openProgressRef.current = THREE.MathUtils.lerp(
      openProgressRef.current,
      target,
      1 - Math.exp(-9 * dt)
    );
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
    if (isSelected && (mod.type === "drawer_cabinet" || mod.type === "glass_cabinet")) {
      toggleWallModuleOpen(mod.id);
    } else {
      setSelectedTarget({ type: "wall_module", moduleId: mod.id });
    }
  };

  if (mod.type === "shelf") {
    const shelfD = 0.29;
    const shelfZ = BACK_WALL_Z + 0.022 + shelfD / 2;
    return (
      <group position={[centerX, yM, 0]} onClick={handleClick}>
        {/* 多层夹板/实木层板 */}
        <mesh position={[0, 0, shelfZ]} castShadow receiveShadow material={woodBoxMats}>
          <boxGeometry args={[innerW, 0.024, shelfD]} />
        </mesh>

        {/* 左右两端 3mm 碳钢支撑托片（真实铝创 LC 配件结构） */}
        {[-innerW / 2 + 0.012, innerW / 2 - 0.012].map((bx, i) => (
          <group key={i} position={[bx, -0.022, BACK_WALL_Z + 0.095]}>
            <mesh castShadow material={metalMat}>
              <boxGeometry args={[0.006, 0.02, 0.16]} />
            </mesh>
            <mesh position={[0, -0.032, -0.068]} castShadow material={metalMat}>
              <boxGeometry args={[0.008, 0.075, 0.022]} />
            </mesh>
          </group>
        ))}

        {/* 层板上的精致书籍装饰物（按 bay index 变化位置） */}
        <group position={[-innerW * 0.25, 0.012, shelfZ - 0.02]}>
          {[0, 1, 2].map((bi) => (
            <mesh
              key={bi}
              position={[bi * 0.028, 0.085 - bi * 0.006, 0]}
              rotation={[0, 0, bi === 2 ? -0.08 : 0]}
              castShadow
              material={mats.bookCovers[(mod.bayIndex + bi) % mats.bookCovers.length]}
            >
              <boxGeometry args={[0.022, 0.17 - bi * 0.012, 0.14]} />
            </mesh>
          ))}
        </group>

        {isSelected && (
          <mesh position={[0, 0, shelfZ]}>
            <boxGeometry args={[innerW + 0.008, 0.032, shelfD + 0.008]} />
            <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.75} />
          </mesh>
        )}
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
      <group position={[centerX, yM, 0]} onClick={handleClick}>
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

        {isSelected && (
          <mesh position={[0, 0, cabZ]}>
            <boxGeometry args={[innerW + 0.01, cabH + 0.01, cabD + 0.01]} />
            <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.75} />
          </mesh>
        )}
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
      <group position={[centerX, yM, 0]} onClick={handleClick}>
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

        {isSelected && (
          <mesh position={[0, 0, cabZ]}>
            <boxGeometry args={[innerW + 0.01, cabH + 0.01, cabD + 0.01]} />
            <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.75} />
          </mesh>
        )}
      </group>
    );
  }

  // Pegboard (极简汇拉丝不锈铁可磁吸洞洞板)
  const pegH = 0.4;
  const pegD = 0.022;
  const pegZ = BACK_WALL_Z + 0.018 + pegD / 2;
  const pegMat =
    mod.finishId === "warm_white"
      ? mats.warmWhite
      : mod.finishId === "matte_black"
        ? mats.matteBlack
        : mod.finishId === "brushed_silver"
          ? mats.brushedSilver
          : mats.brushedSilver;

  return (
    <group position={[centerX, yM, 0]} onClick={handleClick}>
      <group position={[0, 0, pegZ]}>
        <RoundedBox args={[innerW, pegH, pegD]} radius={0.004} smoothness={2} castShadow receiveShadow>
          <primitive object={pegMat} attach="material" />
        </RoundedBox>
        <PegboardHoles3D widthM={innerW} heightM={pegH} zFront={pegD / 2 + 0.001} />
        {/* 配套 25 圆杆挂杆样本 */}
        <mesh position={[-innerW * 0.22, -pegH * 0.25, pegD / 2 + 0.018]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.brushedSilver}>
          <cylinderGeometry args={[0.006, 0.006, innerW * 0.42, 12]} />
        </mesh>
      </group>
      {isSelected && (
        <mesh position={[0, 0, pegZ]}>
          <boxGeometry args={[innerW + 0.008, pegH + 0.008, pegD + 0.008]} />
          <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.75} />
        </mesh>
      )}
    </group>
  );
}

export function WallTrackSystem3D() {
  const mats = useStudioMaterials();
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const metalFinish = useDeskStore((s) => s.deskFrameVariantId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);

  const metalMat =
    metalFinish === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;

  const { pillarXs, bayCenters } = useMemo(
    () => computeBayLayout(wallBays),
    [wallBays]
  );

  if (wallBays.length === 0) return null;

  return (
    <group>
      {pillarXs.map((px, i) => (
        <SlottedPillar3D
          key={i}
          x={px}
          pillarHeightM={pillarHeightCm / 100}
          mountMode={mountMode}
          metalMat={metalMat}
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
          />
        );
      })}
    </group>
  );
}

function DesktopSingleItem3D({
  item,
  hasRiser,
  pegboardAnchor,
}: {
  item: PlacedItem;
  hasRiser: boolean;
  pegboardAnchor: { x: number; y: number } | null;
}) {
  const mats = useStudioMaterials();
  const lampOn = useDeskStore((s) => s.lampOn);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);
  const screenTex = useMemo(() => getMonitorScreenTexture(), []);

  const isSelected =
    selectedTarget?.type === "instance" &&
    selectedTarget.instanceId === item.instanceId;

  const xM = item.xCm / 100;
  const zM = DESK_Z + item.zCm / 100;

  const onClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setSelectedTarget({ type: "instance", instanceId: item.instanceId });
  };

  const woodFinish: WoodFinishId =
    item.variantId === "birch" || item.variantId === "oak" || item.variantId === "walnut"
      ? item.variantId
      : "walnut";
  const woodMats = mats.woodMultiBox[woodFinish];
  const metalMat =
    item.variantId === "brushed_silver" ? mats.brushedSilver : mats.matteBlack;

  switch (item.skuId) {
    case "RND-RSR-120": {
      const riserH = 0.1;
      return (
        <group position={[xM, DESK_HEIGHT, zM]} onClick={onClick}>
          <mesh position={[0, riserH - 0.011, 0]} castShadow receiveShadow material={woodMats}>
            <boxGeometry args={[1.18, 0.022, 0.24]} />
          </mesh>
          {[-0.5, 0.5].map((lx, i) => (
            <mesh key={i} position={[lx, (riserH - 0.022) / 2, 0]} castShadow material={mats.matteBlack}>
              <boxGeometry args={[0.024, riserH - 0.022, 0.21]} />
            </mesh>
          ))}
          {isSelected && (
            <mesh position={[0, riserH / 2, 0]}>
              <boxGeometry args={[1.2, riserH + 0.01, 0.25]} />
              <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.75} />
            </mesh>
          )}
        </group>
      );
    }

    case "RND-OWN-MONITOR": {
      const baseY = hasRiser ? DESK_HEIGHT + 0.1 : DESK_HEIGHT;
      return (
        <group position={[xM, baseY, zM]} onClick={onClick}>
          {/* 底座 */}
          <mesh position={[0, 0.006, 0.02]} castShadow receiveShadow material={metalMat}>
            <boxGeometry args={[0.24, 0.012, 0.18]} />
          </mesh>
          {/* 支架立臂 */}
          <mesh position={[0, 0.14, -0.04]} rotation={[0.12, 0, 0]} castShadow material={metalMat}>
            <boxGeometry args={[0.045, 0.26, 0.018]} />
          </mesh>
          {/* 超薄 27寸显示器机身 */}
          <group position={[0, 0.27, 0.01]}>
            <mesh castShadow material={metalMat}>
              <boxGeometry args={[0.61, 0.35, 0.016]} />
            </mesh>
            {/* 极窄边框暖调屏幕 */}
            <mesh position={[0, 0, 0.009]}>
              <planeGeometry args={[0.59, 0.33]} />
              <meshStandardMaterial
                map={screenTex}
                emissiveMap={screenTex ?? undefined}
                emissive="#D8C3A4"
                emissiveIntensity={0.28}
                roughness={0.3}
              />
            </mesh>
          </group>
          {isSelected && (
            <mesh position={[0, 0.23, 0]}>
              <boxGeometry args={[0.63, 0.45, 0.2]} />
              <meshBasicMaterial color="#C7A47C" wireframe transparent opacity={0.65} />
            </mesh>
          )}
        </group>
      );
    }

    case "RND-LMP-WARM": {
      return (
        <group position={[xM, DESK_HEIGHT, zM]} rotation={[0, 0.35, 0]} onClick={onClick}>
          {/* 圆形加重底座 */}
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow material={metalMat}>
            <cylinderGeometry args={[0.085, 0.09, 0.024, 24]} />
          </mesh>
          {/* 下灯臂 */}
          <mesh position={[-0.02, 0.17, -0.02]} rotation={[0.14, 0, 0.16]} castShadow material={metalMat}>
            <cylinderGeometry args={[0.007, 0.007, 0.32, 12]} />
          </mesh>
          {/* 关节黄铜轴 */}
          <mesh position={[-0.048, 0.32, -0.04]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.024, 12]} />
          </mesh>
          {/* 上灯臂 */}
          <mesh position={[0.04, 0.41, 0.01]} rotation={[-0.25, 0, -0.58]} castShadow material={metalMat}>
            <cylinderGeometry args={[0.006, 0.006, 0.26, 12]} />
          </mesh>
          {/* 锥形金属灯罩 */}
          <group position={[0.14, 0.46, 0.04]} rotation={[0.12, 0, -0.45]}>
            <mesh castShadow material={metalMat}>
              <coneGeometry args={[0.075, 0.11, 24, 1, true]} />
            </mesh>
            <mesh position={[0, -0.045, 0]}>
              <sphereGeometry args={[0.024, 16, 16]} />
              <meshStandardMaterial
                color="#FFE5BA"
                emissive="#FFB866"
                emissiveIntensity={lampOn ? 2.6 : 0.05}
              />
            </mesh>
            {lampOn && (
              <pointLight
                position={[0, -0.08, 0]}
                color="#FFD9A0"
                intensity={1.35}
                distance={1.6}
                decay={2}
              />
            )}
          </group>
        </group>
      );
    }

    case "RND-OWN-MARSHALL": {
      const bodyMat =
        item.variantId === "black_brass" ? mats.matteBlack : mats.creamLeather;
      return (
        <group position={[xM, DESK_HEIGHT, zM]} rotation={[0, -0.22, 0]} onClick={onClick}>
          <RoundedBox position={[0, 0.075, 0]} args={[0.26, 0.15, 0.14]} radius={0.01} smoothness={3} castShadow receiveShadow>
            <primitive object={bodyMat} attach="material" />
          </RoundedBox>
          <mesh position={[0, 0.075, 0.068]} material={mats.speakerCloth}>
            <boxGeometry args={[0.23, 0.125, 0.01]} />
          </mesh>
          {/* 顶部黄铜控制面板 */}
          <mesh position={[0, 0.151, 0.03]} material={mats.brass}>
            <boxGeometry args={[0.22, 0.005, 0.045]} />
          </mesh>
          {[-0.06, -0.02, 0.02, 0.06].map((kx, ki) => (
            <mesh key={ki} position={[kx, 0.159, 0.03]} material={mats.brass}>
              <cylinderGeometry args={[0.008, 0.008, 0.012, 12]} />
            </mesh>
          ))}
        </group>
      );
    }

    case "RND-TRY-01": {
      const trayMat = item.variantId === "matte_black" ? mats.matteBlack : mats.woodFace.walnut;
      return (
        <group position={[xM, DESK_HEIGHT, zM]} onClick={onClick}>
          <mesh position={[0, 0.009, 0]} castShadow receiveShadow material={trayMat}>
            <boxGeometry args={[0.26, 0.018, 0.16]} />
          </mesh>
          <mesh position={[0, 0.019, 0]} material={mats.charcoalPot}>
            <boxGeometry args={[0.23, 0.004, 0.13]} />
          </mesh>
          <mesh position={[-0.04, 0.024, 0]} rotation={[0, 0.2, Math.PI / 2]} material={mats.brass}>
            <cylinderGeometry args={[0.004, 0.004, 0.11, 10]} />
          </mesh>
        </group>
      );
    }

    case "RND-PLT-MINI": {
      const potMat =
        item.variantId === "charcoal_pot" ? mats.charcoalPot : mats.terracotta;
      return (
        <group position={[xM, DESK_HEIGHT, zM]} onClick={onClick}>
          <mesh position={[0, 0.048, 0]} castShadow receiveShadow material={potMat}>
            <cylinderGeometry args={[0.052, 0.04, 0.096, 20]} />
          </mesh>
          <mesh position={[0, 0.092, 0]} material={mats.charcoalPot}>
            <cylinderGeometry args={[0.046, 0.046, 0.01, 18]} />
          </mesh>
          {/* 枝干与极简橄榄绿叶簇 */}
          <mesh position={[0, 0.135, 0]} rotation={[0.08, 0, -0.06]} castShadow material={mats.woodFace.walnut}>
            <cylinderGeometry args={[0.004, 0.007, 0.09, 8]} />
          </mesh>
          {[
            [0.025, 0.17, 0.015, 0.4, 0.3],
            [-0.028, 0.16, 0.02, -0.5, -0.2],
            [0.01, 0.19, -0.022, -0.3, 0.5],
            [-0.018, 0.185, -0.015, 0.5, -0.4],
            [0.032, 0.145, -0.01, 0.7, 0.2],
          ].map(([lx, ly, lz, rx, rz], li) => (
            <mesh
              key={li}
              position={[lx, ly, lz]}
              rotation={[rx, li * 0.9, rz]}
              castShadow
              material={mats.oliveLeaf}
            >
              <sphereGeometry args={[0.026, 10, 8]} />
            </mesh>
          ))}
        </group>
      );
    }

    case "RND-HOK-01": {
      const px = pegboardAnchor ? pegboardAnchor.x - 0.18 : xM;
      const py = pegboardAnchor ? pegboardAnchor.y - 0.06 : 1.24;
      const pz = BACK_WALL_Z + 0.046;
      return (
        <group position={[px, py, pz]} onClick={onClick}>
          <mesh castShadow material={metalMat}>
            <boxGeometry args={[0.035, 0.03, 0.07]} />
          </mesh>
          {/* 悬挂头戴式耳机 */}
          <mesh position={[0, -0.04, 0.035]} rotation={[0, 0, 0]} material={mats.matteBlack}>
            <torusGeometry args={[0.055, 0.009, 10, 24, Math.PI]} />
          </mesh>
          {[-0.055, 0.055].map((ex, ei) => (
            <mesh key={ei} position={[ex, -0.055, 0.035]} rotation={[0, 0, Math.PI / 2]} material={mats.creamLeather}>
              <cylinderGeometry args={[0.026, 0.026, 0.022, 16]} />
            </mesh>
          ))}
        </group>
      );
    }

    case "RND-BOX-ORG": {
      const px = pegboardAnchor ? pegboardAnchor.x + 0.16 : xM;
      const py = pegboardAnchor ? pegboardAnchor.y + 0.04 : 1.34;
      const pz = BACK_WALL_Z + 0.09;
      const boxMat = item.variantId === "matte_black" ? mats.matteBlack : mats.warmWhite;
      return (
        <group position={[px, py, pz]} onClick={onClick}>
          <mesh castShadow receiveShadow material={boxMat}>
            <boxGeometry args={[0.16, 0.1, 0.09]} />
          </mesh>
          <mesh position={[0, 0.045, 0]} material={mats.holeDark}>
            <boxGeometry args={[0.145, 0.015, 0.075]} />
          </mesh>
        </group>
      );
    }

    default: {
      const px = pegboardAnchor ? pegboardAnchor.x : xM;
      const py = pegboardAnchor ? pegboardAnchor.y - 0.08 : 1.24;
      return (
        <mesh position={[px, py, BACK_WALL_Z + 0.06]} castShadow material={metalMat} onClick={onClick}>
          <boxGeometry args={[0.03, 0.05, 0.05]} />
        </mesh>
      );
    }
  }
}

export function DesktopItems3D() {
  const placedItems = useDeskStore((s) => s.placedItems);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallModules = useDeskStore((s) => s.wallModules);

  const hasRiser = placedItems.some((p) => p.skuId === "RND-RSR-120");
  const { bayCenters } = useMemo(() => computeBayLayout(wallBays), [wallBays]);
  const pegMod = wallModules.find((m) => m.type === "pegboard");
  const pegBay = pegMod ? bayCenters[pegMod.bayIndex] : null;
  const pegboardAnchor =
    pegMod && pegBay ? { x: pegBay.centerX, y: pegMod.yCm / 100 } : null;

  return (
    <group>
      {placedItems.map((item) => (
        <DesktopSingleItem3D
          key={item.instanceId}
          item={item}
          hasRiser={hasRiser}
          pegboardAnchor={pegboardAnchor}
        />
      ))}
    </group>
  );
}

export function computeCadAnchors(
  deskLength: number,
  wallBays: WallBaySpec[],
  pillarHeightCm: number,
  mountMode: "wall_track" | "floor_tension"
) {
  const { totalWidthM } = computeBayLayout(wallBays);
  const deskW = deskLength / 100;
  const deskRulerY = DESK_HEIGHT - 0.065;
  const deskRulerZ = DESK_Z + DESK_DEPTH / 2 + 0.06;
  const wallTopY =
    mountMode === "floor_tension" ? 2.42 : 0.86 + pillarHeightCm / 100;
  const wallRulerY = Math.min(wallTopY + 0.05, 2.22);

  return {
    totalWidthM,
    deskW,
    deskRulerY,
    deskRulerZ,
    wallRulerY,
    deskAnchor: [0, deskRulerY, deskRulerZ] as const,
    wallAnchor: [0, wallRulerY + 0.015, BACK_WALL_Z + 0.07] as const,
    pillarAnchor: [
      -totalWidthM / 2 - 0.1,
      0.86 + pillarHeightCm / 200,
      BACK_WALL_Z + 0.05,
    ] as const,
  };
}

export function CadRulers3D() {
  const showRulers = useDeskStore((s) => s.showRulers);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const deskLength = useDeskStore((s) => s.deskLength);
  const wallBays = useDeskStore((s) => s.wallBays);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);

  const anchors = useMemo(
    () => computeCadAnchors(deskLength, wallBays, pillarHeightCm, mountMode),
    [deskLength, wallBays, pillarHeightCm, mountMode]
  );

  if (!showRulers || posterModalOpen || bomDrawerOpen) return null;

  const { totalWidthM, deskW, deskRulerY, deskRulerZ, wallRulerY } = anchors;

  return (
    <group>
      {/* 桌板前缘 CAD 跨度标尺 */}
      <Line
        points={[
          [-deskW / 2, deskRulerY, deskRulerZ],
          [deskW / 2, deskRulerY, deskRulerZ],
        ]}
        color="#6E4B35"
        lineWidth={1.3}
        transparent
        opacity={0.85}
      />
      <Line
        points={[
          [-deskW / 2, deskRulerY - 0.025, deskRulerZ],
          [-deskW / 2, deskRulerY + 0.045, deskRulerZ],
        ]}
        color="#6E4B35"
        lineWidth={1.3}
      />
      <Line
        points={[
          [deskW / 2, deskRulerY - 0.025, deskRulerZ],
          [deskW / 2, deskRulerY + 0.045, deskRulerZ],
        ]}
        color="#6E4B35"
        lineWidth={1.3}
      />

      {/* 墙面轨道总跨 & 梯柱高度 CAD 标尺 */}
      {wallBays.length > 0 && (
        <>
          <Line
            points={[
              [-totalWidthM / 2, wallRulerY, BACK_WALL_Z + 0.07],
              [totalWidthM / 2, wallRulerY, BACK_WALL_Z + 0.07],
            ]}
            color="#24211E"
            lineWidth={1.15}
            transparent
            opacity={0.78}
          />
          <Line
            points={[
              [-totalWidthM / 2, wallRulerY - 0.03, BACK_WALL_Z + 0.07],
              [-totalWidthM / 2, wallRulerY + 0.02, BACK_WALL_Z + 0.07],
            ]}
            color="#24211E"
            lineWidth={1.15}
          />
          <Line
            points={[
              [totalWidthM / 2, wallRulerY - 0.03, BACK_WALL_Z + 0.07],
              [totalWidthM / 2, wallRulerY + 0.02, BACK_WALL_Z + 0.07],
            ]}
            color="#24211E"
            lineWidth={1.15}
          />

          {/* 左侧立柱高度标尺 */}
          <Line
            points={[
              [-totalWidthM / 2 - 0.08, 0.86, BACK_WALL_Z + 0.05],
              [
                -totalWidthM / 2 - 0.08,
                0.86 + pillarHeightCm / 100,
                BACK_WALL_Z + 0.05,
              ],
            ]}
            color="#7A746C"
            lineWidth={1}
            transparent
            opacity={0.75}
          />
        </>
      )}
    </group>
  );
}
