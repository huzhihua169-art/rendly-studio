"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrbitControls,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { getRoomPreset } from "@/lib/catalog";
import { getRoomTextures } from "@/lib/pbrTextures";
import { MaterialsProvider } from "@/components/studio3d/MaterialsContext";
import {
  CadRulers3D,
  computeCadAnchors,
  DeskAssembly3D,
  DesktopItems3D,
  RoomObstacles3D,
  WallTrackSystem3D,
} from "@/components/studio3d/DeskAndWallModules3D";
import { BuildingController3D } from "@/components/studio3d/interaction/BuildingController3D";
import { GhostPreview3D } from "@/components/studio3d/interaction/GhostPreview3D";
import { SnapGuides3D } from "@/components/studio3d/interaction/SnapGuides3D";
import { PlacementSpots3D } from "@/components/studio3d/interaction/PlacementSpots3D";
import { useDeskStore, type CameraPreset } from "@/store/useDeskStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { formatLength } from "@/lib/units";
import { useMobileLayout } from "@/lib/useMobileLayout";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [0.44, 1.28, 4.35], target: [0, 1.18, -0.05] },
  front: { pos: [0, 1.26, 4.35], target: [0, 1.18, -0.05] },
  top: { pos: [0, 3.85, 0.25], target: [0, 0.78, -0.05] },
  detail: { pos: [0.78, 1.34, 1.48], target: [-0.22, 1.3, -0.22] },
  wide: { pos: [1.8, 1.54, 4.55], target: [0, 1.14, -0.08] },
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const TOUCH_ONE_TWO = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

function CameraRig({
  controlsRef,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const cameraPreset = useDeskStore((s) => s.cameraPreset);
  const cameraActionSeq = useDeskStore((s) => s.cameraActionSeq);
  const orbitTool = useDeskStore((s) => s.orbitTool);
  const zoomRequest = useDeskStore((s) => s.zoomRequest);
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const wallBays = useDeskStore((s) => s.wallBays);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const { isTouchUi } = useMobileLayout();

  const mountedRef = useRef(false);
  const animatingRef = useRef(false);
  const lastZoomSeqRef = useRef(0);
  const { camera, invalidate, size } = useThree();

  const aspect = size.width / Math.max(1, size.height);
  const adaptPortrait = isTouchUi || aspect < 1;
  const aspectBucket = adaptPortrait ? Math.round(aspect * 25) / 25 : 0;
  const totalBayM = wallBays.reduce((a, b) => a + b.widthCm, 0) / 100;

  const viewCfg = useMemo(() => {
    const cfg = CAMERA_PRESETS[cameraPreset];
    if (!adaptPortrait) {
      return {
        pos: cfg.pos,
        target: cfg.target,
        rotateSpeed: 1,
        zoomSpeed: 1,
        dampingFactor: 0.08,
        minDistance: 1.05,
        maxDistance: 6.6,
        minPolarAngle: 0.08,
        maxPolarAngle: Math.PI * 0.495,
        minAzimuthAngle: -Math.PI * 0.45,
        maxAzimuthAngle: Math.PI * 0.45,
        enablePan: true,
        minLimit: 1.05,
        maxLimit: 6.6,
      };
    }

    // Mobile / portrait framing: pull hero camera back so full shelf track and desk stay inside frame
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(35 / 2));
    const subjectSpanM = Math.max(totalBayM, hasDesk ? deskLength / 100 : 0, 1.6);
    const minLimit = Math.max(1.8, Math.min(3.0, subjectSpanM * 0.92));

    if (
      cameraPreset === "hero" ||
      cameraPreset === "front" ||
      cameraPreset === "wide"
    ) {
      const targetY = cameraPreset === "hero" ? 1.08 : cfg.target[1];
      const target: [number, number, number] = [
        cameraPreset === "hero" ? 0 : cfg.target[0],
        targetY,
        cfg.target[2],
      ];
      const spanNeed = subjectSpanM + 0.25;
      const dHoriz = spanNeed / 0.95 / (2 * tanHalf * Math.max(0.3, aspect));
      const dVert = 2.5 / 0.56 / (2 * tanHalf);
      let dist = Math.max(4.42, dHoriz, dVert);
      if (cameraPreset === "wide") dist *= 1.12;

      const baseOffset = new THREE.Vector3(
        cfg.pos[0] - cfg.target[0],
        cfg.pos[1] - cfg.target[1],
        cfg.pos[2] - cfg.target[2]
      ).normalize();
      const posVec = new THREE.Vector3(...target).add(
        baseOffset.multiplyScalar(dist)
      );
      return {
        pos: [posVec.x, posVec.y, posVec.z] as [number, number, number],
        target,
        rotateSpeed: 0.45,
        zoomSpeed: 0.65,
        dampingFactor: 0.1,
        minDistance: minLimit,
        maxDistance: Math.min(14, Math.max(7.2, dist * 1.3)),
        minPolarAngle: 0.4,
        maxPolarAngle: Math.PI * 0.47,
        minAzimuthAngle: -Math.PI * 0.34,
        maxAzimuthAngle: Math.PI * 0.34,
        enablePan: false,
        minLimit,
        maxLimit: Math.min(14, Math.max(7.2, dist * 1.3)),
      };
    }

    // Top and Detail presets: gently pull back on narrow portrait viewports
    const target: [number, number, number] = [...cfg.target];
    const baseOffset = new THREE.Vector3(
      cfg.pos[0] - cfg.target[0],
      cfg.pos[1] - cfg.target[1],
      cfg.pos[2] - cfg.target[2]
    );
    const baseDist = baseOffset.length();
    const scale =
      cameraPreset === "top"
        ? Math.max(1, (subjectSpanM + 0.4) / (2 * tanHalf * Math.max(0.3, aspect)) / baseDist / 0.95)
        : aspect < 0.8
          ? 1.2
          : 1.05;
    const posVec = new THREE.Vector3(...target).add(baseOffset.multiplyScalar(scale));
    return {
      pos: [posVec.x, posVec.y, posVec.z] as [number, number, number],
      target,
      rotateSpeed: 0.45,
      zoomSpeed: 0.65,
      dampingFactor: 0.1,
      minDistance: minLimit,
      maxDistance: Math.max(7.2, baseDist * scale * 1.4),
      minPolarAngle: cameraPreset === "top" ? 0.08 : 0.4,
      maxPolarAngle: Math.PI * 0.47,
      minAzimuthAngle: -Math.PI * 0.34,
      maxAzimuthAngle: Math.PI * 0.34,
      enablePan: false,
      minLimit,
      maxLimit: Math.max(7.2, baseDist * scale * 1.4),
    };
  }, [
    cameraPreset,
    adaptPortrait,
    aspect,
    totalBayM,
    hasDesk,
    deskLength,
  ]);

  const desiredPosRef = useRef(new THREE.Vector3(...viewCfg.pos));
  const desiredTargetRef = useRef(new THREE.Vector3(...viewCfg.target));

  const { pos: cfgPos, target: cfgTarget, minLimit, maxLimit } = viewCfg;

  useEffect(() => {
    desiredPosRef.current.set(...cfgPos);
    desiredTargetRef.current.set(...cfgTarget);

    if (!mountedRef.current || prefersReducedMotion()) {
      mountedRef.current = true;
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      animatingRef.current = false;
      invalidate();
      return;
    }
    animatingRef.current = true;
    invalidate();
  }, [
    cameraPreset,
    cameraActionSeq,
    cfgPos,
    cfgTarget,
    aspectBucket,
    roomSetupId,
    camera,
    invalidate,
    controlsRef,
  ]);

  useEffect(() => {
    if (!zoomRequest || zoomRequest.seq === lastZoomSeqRef.current) return;
    lastZoomSeqRef.current = zoomRequest.seq;
    const ctrl = controlsRef.current;
    const target = ctrl ? ctrl.target : desiredTargetRef.current;
    const offset = camera.position.clone().sub(target);
    const currentDist = offset.length();
    const nextDist = THREE.MathUtils.clamp(
      currentDist * zoomRequest.factor,
      minLimit,
      maxLimit
    );
    offset.setLength(nextDist);
    desiredTargetRef.current.copy(target);
    desiredPosRef.current.copy(target).add(offset);

    if (prefersReducedMotion()) {
      camera.position.copy(desiredPosRef.current);
      ctrl?.update();
      animatingRef.current = false;
      invalidate();
      return;
    }
    animatingRef.current = true;
    invalidate();
  }, [zoomRequest, camera, invalidate, controlsRef, minLimit, maxLimit]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-8.2 * dt);
    camera.position.lerp(desiredPosRef.current, alpha);
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.008 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.008
    ) {
      camera.position.copy(desiredPosRef.current);
      controlsRef.current.target.copy(desiredTargetRef.current);
      controlsRef.current.update();
      animatingRef.current = false;
    } else {
      invalidate();
    }
  });

  const mouseButtons = useMemo(
    () =>
      orbitTool === "pan"
        ? {
            LEFT: THREE.MOUSE.PAN,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE,
          }
        : {
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE,
          },
    [orbitTool]
  );

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={viewCfg.target}
      mouseButtons={mouseButtons}
      touches={isTouchUi ? TOUCH_ONE_TWO : undefined}
      enablePan={viewCfg.enablePan}
      rotateSpeed={viewCfg.rotateSpeed}
      zoomSpeed={viewCfg.zoomSpeed}
      enableDamping
      dampingFactor={viewCfg.dampingFactor}
      minDistance={viewCfg.minDistance}
      maxDistance={viewCfg.maxDistance}
      minPolarAngle={viewCfg.minPolarAngle}
      maxPolarAngle={viewCfg.maxPolarAngle}
      minAzimuthAngle={viewCfg.minAzimuthAngle}
      maxAzimuthAngle={viewCfg.maxAzimuthAngle}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

function SnapshotCapturer() {
  const { gl, scene, camera } = useThree();
  const captureRequestedAt = useDeskStore((s) => s.captureRequestedAt);
  const completePosterCapture = useDeskStore(
    (s) => s.completePosterCapture
  );
  const lastHandledRef = useRef(0);

  useEffect(() => {
    if (!captureRequestedAt || captureRequestedAt === lastHandledRef.current) {
      return;
    }
    lastHandledRef.current = captureRequestedAt;
    gl.render(scene, camera);
    try {
      const dataUrl = gl.domElement.toDataURL("image/png");
      completePosterCapture(dataUrl);
    } catch {
      completePosterCapture(null);
    }
  }, [
    captureRequestedAt,
    gl,
    scene,
    camera,
    completePosterCapture,
  ]);

  return null;
}

function RoomBackdrop3D({
  dragCommitTimestampRef,
}: {
  dragCommitTimestampRef: React.RefObject<number>;
}) {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskLength = useDeskStore((s) => s.deskLength);
  const wallBays = useDeskStore((s) => s.wallBays);
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const showEditGrid = useDeskStore((s) => s.showEditGrid);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

  const wallW = wallWidthCm / 100;
  const ceilH = ceilingHeightCm / 100;
  const totalBayW = wallBays.reduce((a, b) => a + b.widthCm / 100, 0);
  const activeSetupW = Math.max(hasDesk ? deskLength / 100 : 0, totalBayW, 1.6);
  const rugW = Math.min(3.5, Math.max(2.35, activeSetupW + 0.55));
  const rugD = hasDesk ? 1.92 : 1.52;

  const preset = getRoomPreset(roomPresetId);
  const wallHex = customWallHex ?? preset.wallHex;
  const isStudioBackdrop = roomPresetId === "limewash" && !customRoomImageUrl;

  const roomTex = useMemo(
    () => getRoomTextures(preset.floorHex, preset.floorPlankHex),
    [preset.floorHex, preset.floorPlankHex]
  );

  const customPhotoTex = useMemo(() => {
    if (!customRoomImageUrl || typeof document === "undefined") return null;
    const tex = new THREE.TextureLoader().load(customRoomImageUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [customRoomImageUrl]);

  useEffect(() => {
    return () => {
      customPhotoTex?.dispose();
    };
  }, [customPhotoTex]);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (Date.now() - dragCommitTimestampRef.current < 160) return;
        setSelectedTarget(null);
      }}
    >
      {/* Photographic Studio Floor (wide seamless surface matching #F5F2EB backdrop) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 1.4]}
        receiveShadow
      >
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial
          map={roomTex.floorMap}
          bumpMap={roomTex.floorBump}
          bumpScale={isStudioBackdrop ? 0.0005 : 0.0012}
          color={preset.floorHex}
          roughness={isStudioBackdrop ? 0.9 : 0.78}
          metalness={0.01}
        />
      </mesh>

      {/* Low-saturation woven architectural area rug grounding furniture */}
      <mesh position={[0, 0.004, hasDesk ? 0.48 : 0.34]} receiveShadow>
        <boxGeometry args={[rugW, 0.007, rugD]} />
        <meshStandardMaterial
          map={roomTex.rugMap}
          bumpMap={roomTex.rugBump}
          bumpScale={0.0015}
          color="#E5DFD3"
          roughness={0.96}
          metalness={0.0}
        />
      </mesh>

      {/* Main Architectural Studio Back Wall */}
      <mesh position={[0, 2.2, -0.45]} receiveShadow>
        <planeGeometry args={[14, 5.2]} />
        <meshStandardMaterial
          map={customPhotoTex ?? undefined}
          bumpMap={customPhotoTex ? undefined : roomTex.plasterBump}
          bumpScale={isStudioBackdrop ? 0.0009 : 0.0022}
          color={customPhotoTex ? "#FFFFFF" : wallHex}
          emissive={isStudioBackdrop ? "#F5F2EB" : "#000000"}
          emissiveIntensity={isStudioBackdrop ? 0.2 : 0}
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* Subtle architectural plaster panel joints on studio wall (P1 look) */}
      {isStudioBackdrop && (
        <>
          {[-2.2, -1.1, 0, 1.1, 2.2].map((vx) => (
            <Line
              key={`v-${vx}`}
              points={[
                [vx, 0.08, -0.446],
                [vx, 3.6, -0.446],
              ]}
              color="#DDD7CB"
              lineWidth={0.8}
              transparent
              opacity={0.7}
            />
          ))}
          {[0.92, 1.84, 2.76].map((hy) => (
            <Line
              key={`h-${hy}`}
              points={[
                [-4.5, hy, -0.446],
                [4.5, hy, -0.446],
              ]}
              color="#DDD7CB"
              lineWidth={0.8}
              transparent
              opacity={0.65}
            />
          ))}
        </>
      )}

      {/* Room Wall Span & Ceiling Elevation Boundary Guides */}
      <Line
        points={[
          [-wallW / 2, 0.01, -0.445],
          [-wallW / 2, ceilH, -0.445],
          [wallW / 2, ceilH, -0.445],
          [wallW / 2, 0.01, -0.445],
        ]}
        color="#BDB5A5"
        lineWidth={1.1}
        dashed
        dashSize={0.08}
        gapSize={0.05}
        transparent
        opacity={0.78}
      />

      {/* Side corner wall & baseboard only in enclosed room presets */}
      {!isStudioBackdrop && (
        <>
          <mesh
            position={[-2.25, 1.45, 0.8]}
            rotation={[0, Math.PI / 2, 0]}
            receiveShadow
          >
            <planeGeometry args={[2.8, 2.95]} />
            <meshStandardMaterial
              color={preset.wallSecondaryHex}
              bumpMap={roomTex.plasterBump}
              bumpScale={0.002}
              roughness={0.94}
            />
          </mesh>
          <mesh position={[0, 0.04, -0.443]} receiveShadow>
            <boxGeometry args={[5.8, 0.08, 0.014]} />
            <meshStandardMaterial color={preset.wallSecondaryHex} roughness={0.8} />
          </mesh>
        </>
      )}

      {/* Subtle baseboard line in studio mode */}
      {isStudioBackdrop && (
        <mesh position={[0, 0.032, -0.444]} receiveShadow>
          <boxGeometry args={[12, 0.064, 0.01]} />
          <meshStandardMaterial color="#DFD9CC" roughness={0.88} />
        </mesh>
      )}

      {/* Optional subtle alignment grid (hidden by default for clean studio shot) */}
      {showEditGrid && (
        <gridHelper
          args={[4.4, 22, "#4A5D4B", "#CFC8BA"]}
          position={[0, 0.003, 0.1]}
        />
      )}
    </group>
  );
}

const projVec = new THREE.Vector3();
const projCamDir = new THREE.Vector3();
const projDelta = new THREE.Vector3();

function projectBadge(
  el: HTMLDivElement | null,
  point: readonly [number, number, number],
  visible: boolean,
  camera: THREE.Camera,
  size: { width: number; height: number }
) {
  if (!el) return;
  if (!visible || size.width === 0 || size.height === 0) {
    el.style.display = "none";
    return;
  }
  projVec.set(point[0], point[1], point[2]);
  projDelta.copy(projVec).sub(camera.position);
  camera.getWorldDirection(projCamDir);
  if (projDelta.dot(projCamDir) <= 0.05) {
    el.style.display = "none";
    return;
  }
  projVec.project(camera);
  const x = (projVec.x * 0.5 + 0.5) * size.width;
  const y = (-projVec.y * 0.5 + 0.5) * size.height;
  el.style.display = "block";
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
}

function CadRulerProjector({
  widthLabelRef,
  heightLabelRef,
  depthLabelRef,
}: {
  widthLabelRef: React.RefObject<HTMLDivElement | null>;
  heightLabelRef: React.RefObject<HTMLDivElement | null>;
  depthLabelRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
  const showRulers = useDeskStore((s) => s.showRulers);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);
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

  useFrame(() => {
    const active = showRulers && !posterModalOpen && !bomDrawerOpen && !onboardingOpen;
    projectBadge(
      widthLabelRef.current,
      anchors.widthAnchor,
      active && !selectedTarget,
      camera,
      size
    );
    projectBadge(
      heightLabelRef.current,
      anchors.heightAnchor,
      active,
      camera,
      size
    );
    projectBadge(depthLabelRef.current, anchors.depthAnchor, active && hasDesk, camera, size);
  });

  return null;
}

function DemandInvalidator() {
  const { invalidate } = useThree();
  const roomSetupId = useDeskStore((s) => s.roomSetupId);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const deskPhase = useDeskStore((s) => s.deskPhase);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const deskTopVariantId = useDeskStore((s) => s.deskTopVariantId);
  const deskFrameVariantId = useDeskStore((s) => s.deskFrameVariantId);
  const mountMode = useDeskStore((s) => s.mountMode);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const activeBayIndex = useDeskStore((s) => s.activeBayIndex);
  const wallModules = useDeskStore((s) => s.wallModules);
  const obstacles = useDeskStore((s) => s.obstacles);
  const placedItems = useDeskStore((s) => s.placedItems);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const explodedView = useDeskStore((s) => s.explodedView);
  const dragPreview = useDeskStore((s) => s.dragPreview);
  const dragSession = useDeskStore((s) => s.dragSession);
  const pendingDragPlacement = useDeskStore((s) => s.pendingDragPlacement);
  const lastPlacedTarget = useDeskStore((s) => s.lastPlacedTarget);
  const showRulers = useDeskStore((s) => s.showRulers);
  const showEditGrid = useDeskStore((s) => s.showEditGrid);
  const lampOn = useDeskStore((s) => s.lampOn);
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);

  useEffect(() => {
    invalidate();
  }, [
    invalidate,
    roomSetupId,
    wallWidthCm,
    ceilingHeightCm,
    hasDesk,
    deskPhase,
    deskLength,
    deskDepthCm,
    deskOffsetXCm,
    deskTopVariantId,
    deskFrameVariantId,
    mountMode,
    pillarHeightCm,
    wallBays,
    activeBayIndex,
    wallModules,
    obstacles,
    placedItems,
    selectedTarget,
    explodedView,
    dragPreview,
    dragSession,
    pendingDragPlacement,
    lastPlacedTarget,
    showRulers,
    showEditGrid,
    lampOn,
    roomPresetId,
    customRoomImageUrl,
    customWallHex,
    posterModalOpen,
    bomDrawerOpen,
  ]);

  return null;
}

class CanvasErrorBoundary extends React.Component<
  { onError?: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function StudioCanvas({
  onReady,
  onFallback,
}: {
  onReady?: () => void;
  onFallback?: (reason: string) => void;
}) {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const showRulers = useDeskStore((s) => s.showRulers);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const selectedTarget = useDeskStore((s) => s.selectedTarget);
  const onboardingOpen = useDeskStore((s) => s.onboardingOpen);
  const deskLength = useDeskStore((s) => s.deskLength);
  const deskDepthCm = useDeskStore((s) => s.deskDepthCm);
  const deskOffsetXCm = useDeskStore((s) => s.deskOffsetXCm);
  const wallBays = useDeskStore((s) => s.wallBays);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);
  const hasDesk = useDeskStore((s) => s.hasDesk);
  const wallWidthCm = useDeskStore((s) => s.wallWidthCm);
  const ceilingHeightCm = useDeskStore((s) => s.ceilingHeightCm);

  const widthLabelRef = useRef<HTMLDivElement>(null);
  const heightLabelRef = useRef<HTMLDivElement>(null);
  const depthLabelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const dragCommitTimestampRef = useRef<number>(0);

  const preset = getRoomPreset(roomPresetId);
  const bgHex = customWallHex ?? preset.wallHex;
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
  const { isMobile } = useMobileLayout();
  const unit = useLocaleStore((s) => s.unit);
  const rulersVisible =
    showRulers &&
    !isMobile &&
    !posterModalOpen &&
    !bomDrawerOpen &&
    !onboardingOpen &&
    !selectedTarget;

  return (
    <div className="relative w-full h-full">
      <CanvasErrorBoundary
        onError={() =>
          onFallback?.("WebGL renderer error — switched to interactive 2D view")
        }
      >
        <Canvas
          frameloop="demand"
          shadows
          dpr={[1, 2]}
          camera={{
            position: CAMERA_PRESETS.hero.pos,
            fov: 35,
            near: 0.1,
            far: 35,
          }}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ invalidate, raycaster }) => {
            if (raycaster.params.Line) {
              raycaster.params.Line.threshold = 0.02;
            }
            invalidate();
            onReady?.();
          }}
          className="w-full h-full touch-none"
        >
          <color attach="background" args={[bgHex]} />
          <fog attach="fog" args={[bgHex, 7.2, 16]} />

          {/* Architectural daylight softboxes & edge rim reflections (anodized charcoal catchlights) */}
          <Environment frames={1} resolution={256}>
            <Lightformer
              form="rect"
              intensity={2.45}
              color="#FFF6E6"
              position={[-3.0, 2.6, 2.6]}
              scale={[3.8, 3.0, 1]}
              target={[0, 1, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.55}
              color="#FAF8F4"
              position={[0, 4.4, 0.8]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[5.6, 3.8, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.45}
              color="#EFF2F5"
              position={[3.4, 2.0, 2.2]}
              scale={[3.2, 2.6, 1]}
              target={[0, 1, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.25}
              color="#FFEAD0"
              position={[2.4, 2.2, -1.6]}
              scale={[2.8, 2.2, 1]}
              target={[0, 1.1, -0.3]}
            />
          </Environment>

          {/* Diagonal window sunlight key + warm interior bounce */}
          <ambientLight intensity={0.34} color="#FFFBF4" />
          <hemisphereLight args={["#FFFDF9", "#D7CCBA", 0.84]} />
          <directionalLight
            position={[-3.1, 4.1, 2.9]}
            intensity={1.68}
            color="#FFF5E4"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0003}
            shadow-radius={5.5}
            shadow-camera-near={0.5}
            shadow-camera-far={12}
            shadow-camera-left={-2.6}
            shadow-camera-right={2.6}
            shadow-camera-top={2.8}
            shadow-camera-bottom={-0.5}
          />

          <MaterialsProvider>
            <RoomBackdrop3D dragCommitTimestampRef={dragCommitTimestampRef} />
            <RoomObstacles3D />
            <DeskAssembly3D />
            <WallTrackSystem3D />
            <DesktopItems3D />
            <GhostPreview3D />
            <SnapGuides3D />
            <PlacementSpots3D />
            {!isMobile && <CadRulers3D />}
          </MaterialsProvider>

          <ContactShadows
            position={[0, 0.0085, 0.1]}
            opacity={0.32}
            scale={6.0}
            blur={2.5}
            far={1.6}
            color="#26282B"
          />

          <DemandInvalidator />
          <CameraRig controlsRef={controlsRef} />
          <BuildingController3D
            controlsRef={controlsRef}
            onDragCommitTimestamp={dragCommitTimestampRef}
          />
          <SnapshotCapturer />
          <CadRulerProjector
            widthLabelRef={widthLabelRef}
            heightLabelRef={heightLabelRef}
            depthLabelRef={depthLabelRef}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Projected Architectural W / H / D Dimension Labels */}
      {rulersVisible && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          <div
            ref={widthLabelRef}
            style={{ display: "none" }}
            className="absolute top-0 left-0 px-2 py-0.5 rounded-[4px] bg-[#F5F2EB]/92 text-[#282A27] text-[11px] font-medium whitespace-nowrap tabular-nums"
          >
            {formatLength(anchors.overallWidthCm, unit, { compact: true })}
          </div>

          <div
            ref={heightLabelRef}
            style={{ display: "none" }}
            className="absolute top-0 left-0 px-1.5 py-0.5 rounded-[4px] bg-[#F5F2EB]/92 text-[#282A27] text-[11px] font-medium whitespace-nowrap tabular-nums"
          >
            {formatLength(anchors.overallHeightCm, unit, { compact: true })}
          </div>

          <div
            ref={depthLabelRef}
            style={{ display: "none" }}
            className="absolute top-0 left-0 px-1.5 py-0.5 rounded-[4px] bg-[#F5F2EB]/92 text-[#805536] text-[10.5px] font-medium whitespace-nowrap tabular-nums"
          >
            {formatLength(deskDepthCm, unit, { compact: true })}
          </div>
        </div>
      )}
    </div>
  );
}
