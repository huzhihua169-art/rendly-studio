"use client";

import React, { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { playSnapSound } from "@/lib/audio";
import {
  buildingDragState,
  evaluateRayDrag3D,
  type DragSession3D,
  type SnapEngineInputState,
} from "@/lib/building/snapEngine3D";
import { useDeskStore } from "@/store/useDeskStore";

export interface DraggableTargetMeta {
  kind: "wall_module" | "obstacle" | "placed_item" | "pegboard_accessory" | "desk";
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
    deskOffsetXCm: s.deskOffsetXCm,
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

  const cancelExistingDragRef = useRef<() => void>(() => {});

  const computeSessionAt = useCallback((
    clientX: number,
    clientY: number,
    mode: "placing_new" | "dragging_existing",
    sourceSkuId: string,
    draggingTargetId?: string,
    grabOffsetXCm?: number
  ): { session: DragSession3D | null; insideStage: boolean } => {
    const rect = gl.domElement.getBoundingClientRect();
    const insideStage =
      rect.width > 0 &&
      rect.height > 0 &&
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom;

    if (!insideStage) {
      return { session: null, insideStage: false };
    }

    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    camera.updateMatrixWorld();
    raycasterRef.current.setFromCamera(ndc, camera);

    return {
      session: evaluateRayDrag3D({
        ray: raycasterRef.current.ray,
        mode,
        sourceSkuId,
        draggingTargetId,
        grabOffsetXCm,
        state: getSnapStateSnapshot(),
      }),
      insideStage: true,
    };
  }, [camera, gl]);

  // 1. Handle dragging new item from BottomComponentLibrary over 3D Canvas
  useEffect(() => {
    let lastPlacement = useDeskStore.getState().pendingDragPlacement;
    let lastLibrarySlotKey = "";
    let lastLibraryTickAt = 0;

    return useDeskStore.subscribe((state) => {
      const placement = state.pendingDragPlacement;
      if (placement === lastPlacement) return;
      lastPlacement = placement;

      if (!placement) {
        buildingDragState.draggingFromLibrary = false;
        lastLibrarySlotKey = "";
        if (
          controlsRef.current &&
          !buildingDragState.draggingExisting
        ) {
          controlsRef.current.enabled = true;
        }
        if (useDeskStore.getState().dragSession?.mode === "placing_new") {
          setDragSession(null);
        }
        invalidate();
        return;
      }

      buildingDragState.draggingFromLibrary = true;
      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }

      const { session } = computeSessionAt(
        placement.clientX,
        placement.clientY,
        "placing_new",
        placement.skuId
      );
      setDragSession(session);

      if (session?.isValid) {
        const key = `${session.targetKind}:${session.snappedBayIndex}:${session.snappedYCm}:${session.snappedXCm}:${session.willAutoExtendBay}:${session.willWidenBayIndex}`;
        const now = Date.now();
        if (key !== lastLibrarySlotKey && now - lastLibraryTickAt > 85) {
          lastLibrarySlotKey = key;
          lastLibraryTickAt = now;
          playSnapSound("snap");
        }
      }

      invalidate();
    });
  }, [controlsRef, setDragSession, invalidate, computeSessionAt]);

  // 2. Handle direct dragging of existing 3D modules, props, and obstacles
  useEffect(() => {
    const dom = gl.domElement;
    const controlsAtMount = controlsRef.current;

    let activeMeta: DraggableTargetMeta | null = null;
    let startX = 0;
    let startY = 0;
    let grabOffsetXCm = 0;
    let hasMovedBeyondThreshold = false;
    let lastOutsideStage = false;
    let lastExistingSlotKey = "";
    let lastExistingTickAt = 0;

    const cleanupListeners = () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowCancel);
      window.removeEventListener("keydown", onKeyDown);
    };

    const unlockCameraAndClear = (cancelOnly: boolean) => {
      if (!activeMeta && !hasMovedBeyondThreshold) {
        cleanupListeners();
        if (controlsRef.current && !buildingDragState.draggingFromLibrary) {
          controlsRef.current.enabled = true;
        }
        return;
      }

      const wasDragging = hasMovedBeyondThreshold;
      buildingDragState.draggingExisting = false;
      cleanupListeners();

      if (controlsRef.current && !buildingDragState.draggingFromLibrary) {
        controlsRef.current.enabled = true;
      }

      if (wasDragging) {
        const now = Date.now();
        buildingDragState.lastDragEndAt = now;
        onDragCommitTimestamp.current = now;
        if (cancelOnly) {
          setDragSession(null);
        } else {
          commitDragSession3D();
        }
        invalidate();
      } else if (cancelOnly) {
        setDragSession(null);
      }

      activeMeta = null;
      hasMovedBeyondThreshold = false;
      lastOutsideStage = false;
      lastExistingSlotKey = "";
    };

    cancelExistingDragRef.current = () => unlockCameraAndClear(true);

    const onWindowPointerMove = (ev: PointerEvent) => {
      if (!activeMeta) return;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!hasMovedBeyondThreshold) {
        if (dist < 5) return;
        hasMovedBeyondThreshold = true;
      }
      const { session, insideStage } = computeSessionAt(
        ev.clientX,
        ev.clientY,
        "dragging_existing",
        activeMeta.skuId,
        activeMeta.id,
        grabOffsetXCm
      );
      lastOutsideStage = !insideStage;

      if (!insideStage) {
        // Outside stage: hide ghost so release outside clearly cancels instead of committing stale spot
        if (useDeskStore.getState().dragSession) {
          setDragSession(null);
          invalidate();
        }
        return;
      }

      if (session) {
        setDragSession(session);
        if (session.isValid) {
          const key = `${session.targetKind}:${session.snappedBayIndex}:${session.snappedYCm}:${session.snappedXCm}:${session.willAutoExtendBay}:${session.willWidenBayIndex}`;
          const now = Date.now();
          if (key !== lastExistingSlotKey && now - lastExistingTickAt > 85) {
            lastExistingSlotKey = key;
            lastExistingTickAt = now;
            playSnapSound("snap");
          }
        }
        invalidate();
      }
    };

    const onWindowPointerUp = (ev: PointerEvent) => {
      let commit = hasMovedBeyondThreshold && !lastOutsideStage;
      if (commit) {
        const rect = dom.getBoundingClientRect();
        const insideNow =
          ev.clientX >= rect.left &&
          ev.clientX <= rect.right &&
          ev.clientY >= rect.top &&
          ev.clientY <= rect.bottom;
        commit = insideNow;
      }
      unlockCameraAndClear(!commit);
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
      if (
        storeState.bomDrawerOpen ||
        storeState.posterModalOpen ||
        storeState.onboardingOpen ||
        storeState.viewDimension !== "3d"
      ) {
        return;
      }

      // Clean up any stale prior drag session safely (prevents stuck pointer locks)
      if (activeMeta) {
        cleanupListeners();
        activeMeta = null;
        hasMovedBeyondThreshold = false;
        buildingDragState.draggingExisting = false;
        if (controlsRef.current && !buildingDragState.draggingFromLibrary) {
          controlsRef.current.enabled = true;
        }
      }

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
      let matchedPointX = 0;
      for (const hit of hits) {
        if (!hit.object.visible || shouldIgnoreHit(hit.object)) continue;
        matchedMeta = findDragTargetMeta(hit.object);
        matchedPointX = hit.point.x;
        break;
      }

      if (!matchedMeta) return;

      // Lock OrbitControls immediately so dragging a module never rotates the room
      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }
      buildingDragState.draggingExisting = true;

      activeMeta = matchedMeta;
      grabOffsetXCm =
        matchedMeta.kind === "desk"
          ? matchedPointX * 100 - storeState.deskOffsetXCm
          : 0;
      startX = ev.clientX;
      startY = ev.clientY;
      hasMovedBeyondThreshold = false;
      lastOutsideStage = false;

      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowCancel);
      window.addEventListener("keydown", onKeyDown);
    };

    dom.addEventListener("pointerdown", onDomPointerDown, { capture: true });

    const onWindowBlur = () => {
      if (activeMeta) unlockCameraAndClear(true);
    };
    window.addEventListener("blur", onWindowBlur);

    return () => {
      dom.removeEventListener("pointerdown", onDomPointerDown, { capture: true });
      window.removeEventListener("blur", onWindowBlur);
      cleanupListeners();
      buildingDragState.draggingExisting = false;
      cancelExistingDragRef.current = () => {};
      if (controlsAtMount && !buildingDragState.draggingFromLibrary) {
        controlsAtMount.enabled = true;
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
    computeSessionAt,
    onDragCommitTimestamp,
  ]);

  // 3. Global Escape & window blur safety net for placing_new sessions
  useEffect(() => {
    const cancelPlacingNew = () => {
      const st = useDeskStore.getState();
      if (
        st.pendingDragPlacement ||
        st.dragSession?.mode === "placing_new"
      ) {
        const now = Date.now();
        buildingDragState.lastDragEndAt = now;
        onDragCommitTimestamp.current = now;
        st.setPendingDragPlacement(null);
        st.setDragSession(null);
        if (controlsRef.current) {
          controlsRef.current.enabled = true;
        }
        invalidate();
        return true;
      }
      return false;
    };

    const onKeyDownCapture = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      if (buildingDragState.draggingExisting) {
        ev.preventDefault();
        cancelExistingDragRef.current();
      } else if (cancelPlacingNew()) {
        ev.preventDefault();
      }
    };

    const onBlur = () => {
      if (buildingDragState.draggingExisting) {
        cancelExistingDragRef.current();
      }
      cancelPlacingNew();
    };

    window.addEventListener("keydown", onKeyDownCapture, { capture: true });
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDownCapture, { capture: true });
      window.removeEventListener("blur", onBlur);
    };
  }, [controlsRef, invalidate, onDragCommitTimestamp]);

  return null;
}
