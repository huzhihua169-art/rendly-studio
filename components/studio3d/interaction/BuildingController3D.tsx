"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  evaluateRayDrag3D,
  type DragSession3D,
  type SnapEngineInputState,
} from "@/lib/building/snapEngine3D";
import { useDeskStore } from "@/store/useDeskStore";

export interface DraggableTargetMeta {
  kind: "wall_module" | "obstacle" | "placed_item" | "pegboard_accessory";
  id: string;
  skuId: string;
}

function findDragTargetMeta(obj: THREE.Object3D | null): DraggableTargetMeta | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.dragTarget) {
      return cur.userData.dragTarget as DraggableTargetMeta;
    }
    cur = cur.parent;
  }
  return null;
}

function shouldIgnoreHit(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.ignoreRaycastDrag) return true;
    cur = cur.parent;
  }
  if (
    obj &&
    (obj.type === "Line" ||
      obj.type === "LineSegments" ||
      obj.type === "Line2" ||
      obj.type === "GridHelper")
  ) {
    return true;
  }
  return false;
}

function getSnapStateSnapshot(): SnapEngineInputState {
  const s = useDeskStore.getState();
  return {
    wallWidthCm: s.wallWidthCm,
    ceilingHeightCm: s.ceilingHeightCm,
    hasDesk: s.hasDesk,
    deskLength: s.deskLength,
    deskDepthCm: s.deskDepthCm,
    mountMode: s.mountMode,
    pillarHeightCm: s.pillarHeightCm,
    wallBays: s.wallBays,
    wallModules: s.wallModules,
    obstacles: s.obstacles,
    placedItems: s.placedItems,
  };
}

export function BuildingController3D({
  controlsRef,
  onDragCommitTimestamp,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onDragCommitTimestamp: React.MutableRefObject<number>;
}) {
  const { camera, gl, scene, invalidate } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const setDragSession = useDeskStore((s) => s.setDragSession);
  const commitDragSession3D = useDeskStore((s) => s.commitDragSession3D);

  // Compute DragSession3D from client pointer coordinates
  const evaluateFromClient = useRef(
    (
      clientX: number,
      clientY: number,
      mode: "placing_new" | "dragging_existing",
      sourceSkuId: string,
      draggingTargetId?: string
    ): DragSession3D | null => {
      const rect = gl.domElement.getBoundingClientRect();
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }

      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      camera.updateMatrixWorld();
      raycasterRef.current.setFromCamera(ndc, camera);

      return evaluateRayDrag3D({
        ray: raycasterRef.current.ray,
        mode,
        sourceSkuId,
        draggingTargetId,
        state: getSnapStateSnapshot(),
      });
    }
  );

  useEffect(() => {
    evaluateFromClient.current = (
      clientX: number,
      clientY: number,
      mode: "placing_new" | "dragging_existing",
      sourceSkuId: string,
      draggingTargetId?: string
    ) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      camera.updateMatrixWorld();
      raycasterRef.current.setFromCamera(ndc, camera);
      return evaluateRayDrag3D({
        ray: raycasterRef.current.ray,
        mode,
        sourceSkuId,
        draggingTargetId,
        state: getSnapStateSnapshot(),
      });
    };
  }, [camera, gl]);

  // 1. Handle dragging new item from BottomComponentLibrary over 3D Canvas (synchronous via Zustand subscribe)
  useEffect(() => {
    let lastPlacement = useDeskStore.getState().pendingDragPlacement;
    return useDeskStore.subscribe((state) => {
      const placement = state.pendingDragPlacement;
      if (placement === lastPlacement) return;
      lastPlacement = placement;

      if (!placement) {
        if (useDeskStore.getState().dragSession?.mode === "placing_new") {
          setDragSession(null);
          if (controlsRef.current) controlsRef.current.enabled = true;
          invalidate();
        }
        return;
      }

      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }

      const session = evaluateFromClient.current(
        placement.clientX,
        placement.clientY,
        "placing_new",
        placement.skuId
      );
      setDragSession(session);
      invalidate();
    });
  }, [controlsRef, setDragSession, invalidate]);

  // 2. Handle direct dragging of existing 3D modules, props, and obstacles
  useEffect(() => {
    const dom = gl.domElement;

    let activeMeta: DraggableTargetMeta | null = null;
    let startX = 0;
    let startY = 0;
    let hasMovedBeyondThreshold = false;

    const unlockCameraAndClear = (cancelOnly: boolean) => {
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowCancel);
      window.removeEventListener("blur", onWindowCancel);
      window.removeEventListener("keydown", onKeyDown);

      if (hasMovedBeyondThreshold) {
        if (cancelOnly) {
          setDragSession(null);
        } else {
          onDragCommitTimestamp.current = Date.now();
          commitDragSession3D();
        }
        invalidate();
      }

      activeMeta = null;
      hasMovedBeyondThreshold = false;
    };

    const onWindowPointerMove = (ev: PointerEvent) => {
      if (!activeMeta) return;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!hasMovedBeyondThreshold) {
        if (dist < 5) return;
        hasMovedBeyondThreshold = true;
      }
      const nextSession = evaluateFromClient.current(
        ev.clientX,
        ev.clientY,
        "dragging_existing",
        activeMeta.skuId,
        activeMeta.id
      );
      if (nextSession) {
        setDragSession(nextSession);
        invalidate();
      }
    };

    const onWindowPointerUp = () => {
      unlockCameraAndClear(false);
    };

    const onWindowCancel = () => {
      unlockCameraAndClear(true);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        unlockCameraAndClear(true);
      }
    };

    const onDomPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const storeState = useDeskStore.getState();
      if (storeState.bomDrawerOpen || storeState.posterModalOpen) return;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
      camera.updateMatrixWorld();
      raycasterRef.current.setFromCamera(ndc, camera);
      const hits = raycasterRef.current.intersectObjects(scene.children, true);

      let matchedMeta: DraggableTargetMeta | null = null;
      for (const hit of hits) {
        if (!hit.object.visible || shouldIgnoreHit(hit.object)) continue;
        matchedMeta = findDragTargetMeta(hit.object);
        break;
      }

      if (!matchedMeta) return;

      // Immediately lock OrbitControls before OrbitControls processes pointerdown
      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }

      activeMeta = matchedMeta;
      startX = ev.clientX;
      startY = ev.clientY;
      hasMovedBeyondThreshold = false;

      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowCancel);
      window.addEventListener("blur", onWindowCancel);
      window.addEventListener("keydown", onKeyDown);
    };

    dom.addEventListener("pointerdown", onDomPointerDown, { capture: true });
    const controls = controlsRef.current;

    return () => {
      dom.removeEventListener("pointerdown", onDomPointerDown, { capture: true });
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowCancel);
      window.removeEventListener("blur", onWindowCancel);
      window.removeEventListener("keydown", onKeyDown);
      if (controls) {
        controls.enabled = true;
      }
    };
  }, [
    gl,
    camera,
    scene,
    controlsRef,
    setDragSession,
    commitDragSession3D,
    invalidate,
    onDragCommitTimestamp,
  ]);

  return null;
}
