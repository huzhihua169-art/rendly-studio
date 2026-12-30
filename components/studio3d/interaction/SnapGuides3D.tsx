"use client";

import React, { useMemo } from "react";
import { Line } from "@react-three/drei";
import { BACK_WALL_Z_M, DESK_HEIGHT_M, DESK_Z_M } from "@/lib/building/snapEngine3D";
import { computeBayBoundsCm } from "@/lib/sandbox";
import { useDeskStore } from "@/store/useDeskStore";

export function SnapGuides3D() {
  const dragSession = useDeskStore((s) => s.dragSession);
  const wallBays = useDeskStore((s) => s.wallBays);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const wallModules = useDeskStore((s) => s.wallModules);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);

  const bounds = useMemo(() => computeBayBoundsCm(wallBays), [wallBays]);

  if (!dragSession) return null;

  const guideColor = dragSession.isValid ? "#2F3E30" : "#C75B4B";

  // Pillar slot highlights for target existing section
  const targetBay =
    dragSession.targetKind === "wall_module" &&
    dragSession.willAutoExtendBay === null &&
    dragSession.snappedBayIndex !== null
      ? bounds.bays[dragSession.snappedBayIndex]
      : null;

  const guideSpanHalfM = Math.max(
    bounds.totalWidthCm / 200 + 0.35,
    wallWidthCm / 200
  );

  return (
    <group userData={{ ignoreRaycastDrag: true }}>
      {/* Desktop 5cm alignment grid during desktop prop or desk drag */}
      {hasDesk &&
        dragSession.targetKind === "placed_item" &&
        dragSession.mountZone === "desktop" && (
          <gridHelper
            args={[
              Math.max(2.4, deskLength / 100 + 0.2),
              Math.max(16, Math.round(deskLength / 10)),
              "#4A5D4B",
              "#CFC8BA",
            ]}
            position={[deskOffsetXCm / 100, DESK_HEIGHT_M + 0.003, DESK_Z_M]}
          />
        )}

      {/* Subtle landing pad highlight on target shelf / cabinet top */}
      {dragSession.targetKind === "placed_item" &&
        dragSession.mountZone === "shelf" &&
        dragSession.hostWallModuleId && (() => {
          const hostMod = wallModules.find((m) => m.id === dragSession.hostWallModuleId);
          const hostBay = hostMod ? bounds.bays[hostMod.bayIndex] : null;
          if (!hostMod || !hostBay) return null;
          const depthM = hostMod.type === "drawer_cabinet" ? 0.31 : 0.29;
          return (
            <mesh
              position={[
                hostBay.centerCm / 100,
                (dragSession.snappedYCm ?? hostMod.yCm) / 100 + 0.003,
                BACK_WALL_Z_M + 0.022 + depthM / 2,
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={() => null}
            >
              <planeGeometry args={[Math.max(0.2, hostBay.widthCm / 100 - 0.03), depthM]} />
              <meshBasicMaterial
                color={guideColor}
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
          );
        })()}

      {/* Floor subtle placement halo when dropping a prop on Y=0 */}
      {dragSession.targetKind === "placed_item" &&
        dragSession.mountZone === "floor" &&
        dragSession.snappedYCm === 0 && (
          <mesh
            position={[
              dragSession.snappedXCm / 100,
              0.011,
              DESK_Z_M + dragSession.snappedZCm / 100,
            ]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => null}
          >
            <ringGeometry args={[0.12, 0.16, 28]} />
            <meshBasicMaterial
              color={guideColor}
              transparent
              opacity={0.65}
              depthWrite={false}
            />
          </mesh>
        )}

      {/* Target Section Left/Right Pillar Slot Markers + 5cm Hole Socket Dots */}
      {targetBay && dragSession.snappedYCm !== null && (
        <>
          {[targetBay.leftCm / 100, targetBay.rightCm / 100].map((px, i) => {
            const cy = (dragSession.snappedYCm ?? 150) / 100;
            return (
              <group key={`slot-hi-${i}`}>
                <mesh
                  position={[px, cy, BACK_WALL_Z_M + 0.032]}
                  raycast={() => null}
                >
                  <boxGeometry
                    args={[
                      0.044,
                      Math.max(0.16, dragSession.snappedHeightCm / 100 + 0.12),
                      0.018,
                    ]}
                  />
                  <meshBasicMaterial
                    color={guideColor}
                    transparent
                    opacity={0.32}
                    depthWrite={false}
                  />
                </mesh>
                {[-0.1, -0.05, 0, 0.05, 0.1].map((dy, di) => (
                  <mesh
                    key={`slot-dot-${di}`}
                    position={[px, cy + dy, BACK_WALL_Z_M + 0.042]}
                    raycast={() => null}
                  >
                    <circleGeometry args={[0.0065, 14]} />
                    <meshBasicMaterial
                      color={dragSession.isValid ? "#2F3E30" : "#C75B4B"}
                      transparent
                      opacity={0.95}
                      depthWrite={false}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}
        </>
      )}

      {/* SketchUp-style Horizontal Alignment Inference Guide Line */}
      {dragSession.targetKind === "wall_module" &&
        dragSession.alignmentGuideYCm != null && (
          <group>
            <Line
              points={[
                [
                  -guideSpanHalfM,
                  dragSession.alignmentGuideYCm / 100,
                  BACK_WALL_Z_M + 0.045,
                ],
                [
                  guideSpanHalfM,
                  dragSession.alignmentGuideYCm / 100,
                  BACK_WALL_Z_M + 0.045,
                ],
              ]}
              color="#4A5D4B"
              lineWidth={1.6}
              dashed
              dashSize={0.045}
              gapSize={0.025}
              transparent
              opacity={0.92}
            />
          </group>
        )}
    </group>
  );
}
