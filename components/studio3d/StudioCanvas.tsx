"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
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
  WallTrackSystem3D,
} from "@/components/studio3d/DeskAndWallModules3D";
import { useDeskStore, type CameraPreset } from "@/store/useDeskStore";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [1.7, 1.6, 3.22], target: [0, 1.15, -0.15] },
  front: { pos: [0, 1.28, 3.15], target: [0, 1.14, -0.15] },
  detail: { pos: [0.85, 1.52, 1.32], target: [-0.28, 1.44, -0.25] },
  wide: { pos: [2.25, 1.82, 3.65], target: [0, 1.08, -0.12] },
};

function CameraRig() {
  const cameraPreset = useDeskStore((s) => s.cameraPreset);
  const panelOpen = useDeskStore((s) => s.panelOpen);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const mountedRef = useRef(false);
  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(2.06, 1.6, 3.22));
  const desiredTargetRef = useRef(new THREE.Vector3(0.36, 1.15, -0.15));
  const { camera } = useThree();

  useEffect(() => {
    const cfg = CAMERA_PRESETS[cameraPreset];
    const xShift = panelOpen && cameraPreset !== "detail" ? 0.36 : 0;
    desiredPosRef.current.set(cfg.pos[0] + xShift, cfg.pos[1], cfg.pos[2]);
    desiredTargetRef.current.set(
      cfg.target[0] + xShift,
      cfg.target[1],
      cfg.target[2]
    );
    if (!mountedRef.current) {
      mountedRef.current = true;
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      animatingRef.current = false;
      return;
    }
    animatingRef.current = true;
  }, [cameraPreset, panelOpen, camera]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(desiredPosRef.current, alpha);
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.015 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.015
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0.36, 1.15, -0.15]}
      enableDamping
      dampingFactor={0.07}
      minDistance={0.95}
      maxDistance={4.8}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.495}
      minAzimuthAngle={-Math.PI * 0.42}
      maxAzimuthAngle={Math.PI * 0.42}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

function SnapshotCapturer() {
  const { gl, scene, camera } = useThree();
  const captureRequestedAt = useDeskStore((s) => s.captureRequestedAt);
  const setPosterSnapshotDataUrl = useDeskStore(
    (s) => s.setPosterSnapshotDataUrl
  );
  const setPosterModalOpen = useDeskStore((s) => s.setPosterModalOpen);
  const lastHandledRef = useRef(0);

  useEffect(() => {
    if (!captureRequestedAt || captureRequestedAt === lastHandledRef.current) {
      return;
    }
    lastHandledRef.current = captureRequestedAt;
    gl.render(scene, camera);
    try {
      const dataUrl = gl.domElement.toDataURL("image/png");
      setPosterSnapshotDataUrl(dataUrl);
    } catch {
      setPosterSnapshotDataUrl(null);
    }
    setPosterModalOpen(true);
  }, [
    captureRequestedAt,
    gl,
    scene,
    camera,
    setPosterSnapshotDataUrl,
    setPosterModalOpen,
  ]);

  return null;
}

function RoomBackdrop3D() {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customRoomImageUrl = useDeskStore((s) => s.customRoomImageUrl);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const setSelectedTarget = useDeskStore((s) => s.setSelectedTarget);

  const preset = getRoomPreset(roomPresetId);
  const wallHex = customWallHex ?? preset.wallHex;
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

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        setSelectedTarget(null);
      }}
    >
      {/* 地板 */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0.9]}
        receiveShadow
      >
        <planeGeometry args={[5.8, 4.4]} />
        <meshStandardMaterial
          map={roomTex.floorMap}
          bumpMap={roomTex.floorBump}
          bumpScale={0.002}
          color={preset.floorHex}
          roughness={0.76}
          metalness={0.02}
        />
      </mesh>

      {/* 主背墙 */}
      <mesh position={[0, 1.45, -0.45]} receiveShadow>
        <planeGeometry args={[5.8, 2.95]} />
        <meshStandardMaterial
          map={customPhotoTex ?? undefined}
          bumpMap={customPhotoTex ? undefined : roomTex.plasterBump}
          bumpScale={0.0022}
          color={customPhotoTex ? "#FFFFFF" : wallHex}
          roughness={0.92}
          metalness={0.01}
        />
      </mesh>

      {/* 左侧建筑转角墙体（带窗光阴影层次） */}
      <mesh
        position={[-2.15, 1.45, 0.8]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[2.6, 2.95]} />
        <meshStandardMaterial
          color={preset.wallSecondaryHex}
          bumpMap={roomTex.plasterBump}
          bumpScale={0.002}
          roughness={0.94}
        />
      </mesh>

      {/* 极简实木踢脚线 */}
      <mesh position={[0, 0.04, -0.443]} receiveShadow>
        <boxGeometry args={[5.8, 0.08, 0.014]} />
        <meshStandardMaterial color={preset.wallSecondaryHex} roughness={0.8} />
      </mesh>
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
  deskLabelRef,
  wallLabelRef,
  pillarLabelRef,
}: {
  deskLabelRef: React.RefObject<HTMLDivElement | null>;
  wallLabelRef: React.RefObject<HTMLDivElement | null>;
  pillarLabelRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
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

  useFrame(() => {
    const active = showRulers && !posterModalOpen && !bomDrawerOpen;
    const hasWall = active && wallBays.length > 0;
    projectBadge(deskLabelRef.current, anchors.deskAnchor, active, camera, size);
    projectBadge(
      wallLabelRef.current,
      anchors.wallAnchor,
      hasWall,
      camera,
      size
    );
    projectBadge(
      pillarLabelRef.current,
      anchors.pillarAnchor,
      hasWall,
      camera,
      size
    );
  });

  return null;
}

export function StudioCanvas() {
  const roomPresetId = useDeskStore((s) => s.roomPresetId);
  const customWallHex = useDeskStore((s) => s.customWallHex);
  const showRulers = useDeskStore((s) => s.showRulers);
  const posterModalOpen = useDeskStore((s) => s.posterModalOpen);
  const bomDrawerOpen = useDeskStore((s) => s.bomDrawerOpen);
  const deskLength = useDeskStore((s) => s.deskLength);
  const wallBays = useDeskStore((s) => s.wallBays);
  const pillarHeightCm = useDeskStore((s) => s.pillarHeightCm);
  const mountMode = useDeskStore((s) => s.mountMode);

  const deskLabelRef = useRef<HTMLDivElement>(null);
  const wallLabelRef = useRef<HTMLDivElement>(null);
  const pillarLabelRef = useRef<HTMLDivElement>(null);

  const preset = getRoomPreset(roomPresetId);
  const bgHex = customWallHex ?? preset.wallHex;
  const totalWidthMm = Math.round(
    wallBays.reduce((acc, b) => acc + b.widthCm * 10, 0)
  );
  const rulersVisible = showRulers && !posterModalOpen && !bomDrawerOpen;

  return (
    <div className="relative w-full h-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2.06, 1.6, 3.22], fov: 38, near: 0.1, far: 30 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        className="w-full h-full touch-none"
      >
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 5.2, 11]} />

        {/* 纯本地棚拍软箱 HDRI 环境反射（零外部网络请求，稳定出高光质感） */}
        <Environment frames={1} resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF3DF"
            position={[-3.2, 2.6, 2.2]}
            scale={[3.2, 2.4, 1]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#F6F1E7"
            position={[0, 4.2, 0.4]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[4.5, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#E4E9F0"
            position={[3.4, 1.8, 2]}
            scale={[2.6, 2.2, 1]}
            target={[0, 1, 0]}
          />
        </Environment>

        {/* 主自然侧光 + 暖色地面反弹光 */}
        <hemisphereLight args={["#FFF8EC", "#C2AD94", 0.55]} />
        <directionalLight
          position={[-2.6, 3.6, 2.8]}
          intensity={1.75}
          color="#FFF4E2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-near={0.5}
          shadow-camera-far={10}
          shadow-camera-left={-2.2}
          shadow-camera-right={2.2}
          shadow-camera-top={2.5}
          shadow-camera-bottom={-0.5}
        />

        <MaterialsProvider>
          <RoomBackdrop3D />
          <DeskAssembly3D />
          <WallTrackSystem3D />
          <DesktopItems3D />
          <CadRulers3D />
        </MaterialsProvider>

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.34}
          scale={5.2}
          blur={2.1}
          far={1.5}
          color="#24211E"
        />

        <CameraRig />
        <SnapshotCapturer />
        <CadRulerProjector
          deskLabelRef={deskLabelRef}
          wallLabelRef={wallLabelRef}
          pillarLabelRef={pillarLabelRef}
        />
      </Canvas>

      {/* Projected 3D CAD 标尺数字标签（与 Modal/Header 分层，绝不穿透遮挡） */}
      {rulersVisible && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          <div
            ref={deskLabelRef}
            style={{ display: "none" }}
            className="absolute top-0 left-0 px-2.5 py-0.5 rounded-full bg-[#FBF8F2]/94 border border-[#C7A47C] text-[#6E4B35] font-mono text-[10px] font-medium whitespace-nowrap shadow-sm"
          >
            {deskLength * 10} mm · 桌面跨度
          </div>

          {wallBays.length > 0 && (
            <>
              <div
                ref={wallLabelRef}
                style={{ display: "none" }}
                className="absolute top-0 left-0 px-2.5 py-0.5 rounded-full bg-[#FBF8F2]/94 border border-[#DFD7C8] text-[#24211E] font-mono text-[10px] whitespace-nowrap shadow-sm"
              >
                {totalWidthMm} mm 轨道 ({wallBays.map((b) => b.widthCm).join("+")}
                cm)
              </div>

              <div
                ref={pillarLabelRef}
                style={{ display: "none" }}
                className="absolute top-0 left-0 px-1.5 py-0.5 rounded bg-[#FBF8F2]/92 border border-[#DFD7C8] text-[#5B544C] font-mono text-[9.5px] whitespace-nowrap shadow-sm"
              >
                {mountMode === "floor_tension"
                  ? "2580mm 顶天立地"
                  : `${pillarHeightCm * 10}mm 梯柱`}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
