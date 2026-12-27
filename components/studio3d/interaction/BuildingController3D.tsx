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
import { isMobileTouchDevice } from "@/lib/useMobileLayout";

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

      // Mobile / coarse touch: never start direct module drag on the 3D canvas.
      // Single finger purely orbits, two fingers pinch-zoom via OrbitControls; taps select via effect #4.
      if (isMobileTouchDevice()) return;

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

  // 4. Mobile / coarse-pointer single-tap raycast selection (tolerant to ~12px finger wobble).
  // Runs independently of OrbitControls so thumb taps always select or deselect cleanly,
  // while swipes orbit the room and two-finger pinches only zoom.
  useEffect(() => {
    const dom = gl.domElement;
    const activePointers = new Set<number>();
    let tapStart: {
      id: number;
      x: number;
      y: number;
      t: number;
      multi: boolean;
    } | null = null;

    const onPointerDown = (ev: PointerEvent) => {
      if (!isMobileTouchDevice()) return;
      activePointers.add(ev.pointerId);
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      tapStart = {
        id: ev.pointerId,
        x: ev.clientX,
        y: ev.clientY,
        t: performance.now(),
        multi: activePointers.size > 1,
      };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const start = tapStart;
      const hadMulti = activePointers.size > 1 || Boolean(start?.multi);
      activePointers.delete(ev.pointerId);

      if (!start || start.id !== ev.pointerId) return;
      tapStart = null;

      if (!isMobileTouchDevice()) return;
      if (hadMulti) return;
      const elapsed = performance.now() - start.t;
      const dist = Math.hypot(ev.clientX - start.x, ev.clientY - start.y);
      if (elapsed > 550 || dist > 12) return;

      // Ignore taps on HTML overlays (islands, bottom bar, bottom sheet, modals)
      if (ev.target !== dom) return;

      const st = useDeskStore.getState();
      if (st.bomDrawerOpen || st.posterModalOpen || st.onboardingOpen) return;
      if (st.viewDimension !== "3d") return;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
      camera.updateMatrixWorld();
      const rectW = rect.width;
      const rectH = rect.height;
      const raycastMetaAt = (px: number, py: number): DraggableTargetMeta | null => {
        raycasterRef.current.setFromCamera(new THREE.Vector2(px, py), camera);
        const hits = raycasterRef.current.intersectObjects(scene.children, true);
        for (const hit of hits) {
          if (!hit.object.visible || shouldIgnoreHit(hit.object)) continue;
          return findDragTargetMeta(hit.object);
        }
        return null;
      };

      // Direct hit first; if it landed on bare background, try thumb-sized neighborhood
      // offsets so slim 2.4cm shelf boards are easy to tap with a finger on phones.
      let meta: DraggableTargetMeta | null = raycastMetaAt(ndc.x, ndc.y);
      if (!meta) {
        const pxToNdcX = 2 / rectW;
        const pxToNdcY = 2 / rectH;
        const offsets: Array<[number, number]> = [
          [0, -9], [0, 9], [0, -14], [0, 14],
          [-10, -7], [10, -7], [-10, 7], [10, 7],
          [0, -20], [0, 20], [-16, 0], [16, 0],
        ];
        for (const [dx, dy] of offsets) {
          const found = raycastMetaAt(ndc.x + dx * pxToNdcX, ndc.y - dy * pxToNdcY);
          if (found) {
            meta = found;
            break;
          }
        }
      }

      // Mark tap timestamp so R3F's trailing click event does not toggle/deselect again
      const now = Date.now();
      buildingDragState.lastDragEndAt = now;
      onDragCommitTimestamp.current = now;

      if (!meta) {
        if (st.selectedTarget) {
          st.setSelectedTarget(null);
          invalidate();
        }
        return;
      }

      if (meta.kind === "wall_module") {
        const mod = st.wallModules.find((m) => m.id === meta!.id);
        if (mod) st.setActiveBayIndex(mod.bayIndex);
        st.setSelectedTarget({ type: "wall_module", moduleId: meta.id });
      } else if (meta.kind === "obstacle") {
        st.setSelectedTarget({ type: "obstacle", obstacleId: meta.id });
      } else if (meta.kind === "desk") {
        st.setSelectedTarget({
          type: meta.id === "desk_frame" ? "desk_frame" : "desk_top",
        });
      } else {
        st.setSelectedTarget({ type: "instance", instanceId: meta.id });
      }
      playSnapSound("snap");
      invalidate();
    };

    const resetPointers = () => {
      activePointers.clear();
      tapStart = null;
    };

    dom.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("blur", resetPointers);

    return () => {
      dom.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("blur", resetPointers);
    };
  }, [gl, camera, scene, invalidate, onDragCommitTimestamp]);

  return null;
}
