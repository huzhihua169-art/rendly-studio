"use client";

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BACK_WALL_Z_M, DESK_Z_M } from "@/lib/building/snapEngine3D";
import { getPillarVerticalSpanCm } from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";

function GhostEdges({
  size,
  color,
}: {
  size: [number, number, number];
  color: string;
}) {
  const key = `${size[0].toFixed(4)}:${size[1].toFixed(4)}:${size[2].toFixed(4)}`;
  const geo = useMemo(() => {
    const [w, h, d] = key.split(":").map(Number);
    const b = new THREE.BoxGeometry(w, h, d);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, [key]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <lineSegments geometry={geo} raycast={() => null}>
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

  const color = dragSession.isValid ? "#2F3E30" : "#C75B4B";
  let wM = Math.max(0.08, dragSession.snappedWidthCm / 100);
  let dM = Math.max(0.04, dragSession.snappedDepthCm / 100);
  let hM = Math.max(0.03, dragSession.snappedHeightCm / 100);

  let pos: [number, number, number] = dragSession.worldPos;

  if (dragSession.targetKind === "wall_module") {
    const yM = (dragSession.snappedYCm ?? 150) / 100;
    // Match physical module body (innerW = bayW - 2.4cm) for faithful preview
    wM = Math.max(0.2, (dragSession.snappedWidthCm - 2.4) / 100);
    if (dragSession.wallModuleType === "pegboard") {
      hM = 0.6;
      dM = 0.022;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.018 + dM / 2,
      ];
    } else if (dragSession.wallModuleType === "slanted_shelf") {
      hM = 0.28;
      dM = 0.1;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.022 + dM / 2,
      ];
    } else if (dragSession.wallModuleType === "rail_bar") {
      hM = 0.08;
      dM = 0.12;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.022 + dM / 2,
      ];
    } else if (dragSession.wallModuleType === "shelf") {
      hM = 0.032;
      dM = dragSession.snappedDepthCm === 20 ? 0.2 : 0.29;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.022 + dM / 2,
      ];
    } else if (dragSession.wallModuleType === "drawer_cabinet") {
      hM = 0.24;
      dM = 0.31;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.022 + dM / 2,
      ];
    } else {
      hM = 0.32;
      dM = 0.29;
      pos = [
        dragSession.snappedXCm / 100,
        yM,
        BACK_WALL_Z_M + 0.022 + dM / 2,
      ];
    }
  } else if (dragSession.targetKind === "desk") {
    pos = [dragSession.snappedXCm / 100, hM / 2, DESK_Z_M];
  }

  const pillarSpan = getPillarVerticalSpanCm({
    mountMode,
    hasDesk,
    pillarHeightCm,
    ceilingHeightCm,
  });
  const pillarActualH = Math.max(0.2, (pillarSpan.topCm - pillarSpan.bottomCm) / 100);
  const pillarCenterY = (pillarSpan.bottomCm + pillarSpan.topCm) / 200;

  return (
    <group userData={{ ignoreRaycastDrag: true }}>
      {/* Main Ghost Module / Prop / Obstacle Preview */}
      <group position={pos}>
        <mesh raycast={() => null}>
          <boxGeometry
            args={[
              Math.max(0.01, wM - 0.006),
              Math.max(0.01, hM - 0.006),
              Math.max(0.01, dM - 0.006),
            ]}
          />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={dragSession.isValid ? 0.24 : 0.32}
            depthWrite={false}
          />
        </mesh>
        <GhostEdges size={[wM + 0.004, hM + 0.004, dM + 0.004]} color={color} />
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
              opacity={0.3}
              depthWrite={false}
            />
          </mesh>
          <GhostEdges
            size={[0.04, pillarActualH + 0.004, 0.032]}
            color={color}
          />
        </group>
      ))}
    </group>
  );
}
