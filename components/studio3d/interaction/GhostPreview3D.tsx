"use client";

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BACK_WALL_Z_M, DESK_Z_M } from "@/lib/building/snapEngine3D";
import { useDeskStore } from "@/store/useDeskStore";

function GhostEdges({
  size,
  color,
}: {
  size: [number, number, number];
  color: string;
}) {
  const geo = useMemo(() => {
    const b = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, [size]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={0.92} />
    </lineSegments>
  );
}

export function GhostPreview3D() {
  const dragSession = useDeskStore((s) => s.dragSession);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);

  if (!dragSession) return null;

  const color = dragSession.isValid ? "#34483A" : "#C75B4B";
  const wM = Math.max(0.08, dragSession.snappedWidthCm / 100);
  const dM = Math.max(0.04, dragSession.snappedDepthCm / 100);
  const hM = Math.max(0.03, dragSession.snappedHeightCm / 100);

  let pos: [number, number, number] = dragSession.worldPos;

  if (dragSession.targetKind === "wall_module") {
    const yM = (dragSession.snappedYCm ?? 150) / 100;
    const zM =
      dragSession.wallModuleType === "pegboard"
        ? BACK_WALL_Z_M + 0.018 + 0.011
        : BACK_WALL_Z_M + 0.022 + dM / 2;
    pos = [dragSession.snappedXCm / 100, yM, zM];
  } else if (dragSession.targetKind === "desk") {
    pos = [0, hM / 2, DESK_Z_M];
  }

  // Pillar geometry bounds matching SlottedPillar3D
  const pillarBottomY =
    mountMode === "floor_tension" ? 0 : hasDesk ? 0.86 : 0.22;
  const pillarActualH =
    mountMode === "floor_tension"
      ? ceilingHeightCm / 100
      : hasDesk
        ? pillarHeightCm / 100
        : Math.max(pillarHeightCm / 100, 1.92);
  const pillarCenterY = pillarBottomY + pillarActualH / 2;

  return (
    <group userData={{ ignoreRaycastDrag: true }}>
      {/* Main Ghost Module / Prop / Obstacle Preview */}
      <group position={pos}>
        <mesh>
          <boxGeometry args={[wM, hM, dM]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={dragSession.isValid ? 0.28 : 0.32}
            depthWrite={false}
          />
        </mesh>
        <GhostEdges size={[wM + 0.006, hM + 0.006, dM + 0.006]} color={color} />
      </group>

      {/* Auto-Extended or Widened Slotted Pillar Ghost Previews */}
      {dragSession.newPillarXsCm.map((pxCm, idx) => (
        <group
          key={`ghost-pillar-${idx}`}
          position={[pxCm / 100, pillarCenterY, BACK_WALL_Z_M + 0.016]}
        >
          <mesh>
            <boxGeometry args={[0.036, pillarActualH, 0.028]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.34}
              depthWrite={false}
            />
          </mesh>
          <GhostEdges
            size={[0.04, pillarActualH + 0.006, 0.032]}
            color={color}
          />
        </group>
      ))}
    </group>
  );
}
