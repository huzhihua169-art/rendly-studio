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
import { computePlacementSpots } from "@/lib/building/placementSpots";
import { useDeskStore, type SelectedTarget } from "@/store/useDeskStore";
import { useContextMenuStore } from "@/store/useContextMenuStore";
import { isMobileTouchDevice } from "@/lib/useMobileLayout";

/** Vertical thumb-visibility offset (px) for touch drag raycasting. */
export const TOUCH_DRAG_FINGER_OFFSET_PX = 50;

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

function isMetaSelected(
  meta: DraggableTargetMeta,
  target: SelectedTarget
): boolean {
  if (!target) return false;
  if (meta.kind === "wall_module") {
    return target.type === "wall_module" && target.moduleId === meta.id;
  }
  if (meta.kind === "obstacle") {
    return target.type === "obstacle" && target.obstacleId === meta.id;
  }
  if (meta.kind === "desk") {
    return target.type === "desk_top" || target.type === "desk_frame";
  }
  return target.type === "instance" && target.instanceId === meta.id;
}

function isOverUiControl(target: EventTarget | null): boolean {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "[data-mobile-bottom-sheet], [data-tap-place-pill], .safe-top-islands, [data-floating-inspector]"
    )
  );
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

  const computeSessionAt = useCallback(
    (
      clientX: number,
      clientY: number,
      mode: "placing_new" | "dragging_existing",
      sourceSkuId: string,
      draggingTargetId?: string,
      grabOffsetXCm?: number,
      pointerType?: string
    ): { session: DragSession3D | null; insideStage: boolean } => {
      const rect = gl.domElement.getBoundingClientRect();
      // Stage bounds always follow the real finger so dragging near the top edge
      // never falsely cancels even with the upward finger-offset ray.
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

      // Touch drags lift the ghost/snap preview ~50px above the thumb so the
      // preview block, slot markers and alignment guides are never covered.
      const offsetY =
        pointerType === "touch" ? TOUCH_DRAG_FINGER_OFFSET_PX : 0;
      const effectiveClientY = Math.max(rect.top - 40, clientY - offsetY);

      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((effectiveClientY - rect.top) / rect.height) * 2 + 1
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
    },
    [camera, gl]
  );

  // 1. Handle dragging new item from BottomComponentLibrary over 3D Canvas (desktop mouse path)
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
        if (controlsRef.current && !buildingDragState.draggingExisting) {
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

  // 2. Direct dragging: desktop = press any object; touch = press an ALREADY-SELECTED object
  useEffect(() => {
    const dom = gl.domElement;
    const controlsAtMount = controlsRef.current;

    let activeMeta: DraggableTargetMeta | null = null;
    let activePointerId: number | null = null;
    let activePointerType = "mouse";
    let touchSession = false;
    let startX = 0;
    let startY = 0;
    let grabOffsetXCm = 0;
    let hasMovedBeyondThreshold = false;
    let lastOutsideStage = false;
    let lastExistingSlotKey = "";
    let lastExistingTickAt = 0;

    const restoreCameraControls = (force: boolean) => {
      if (controlsRef.current) {
        if (force || !buildingDragState.draggingFromLibrary) {
          controlsRef.current.enabled = true;
        }
      }
    };

    const cleanupListeners = () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowCancel);
      window.removeEventListener("pointerdown", onWindowExtraPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };

    const unlockCameraAndClear = (cancelOnly: boolean) => {
      const hadMeta = Boolean(activeMeta);
      const wasTouch = touchSession;
      const wasDragging = hasMovedBeyondThreshold;

      cleanupListeners();
      buildingDragState.draggingExisting = false;
      activeMeta = null;
      hasMovedBeyondThreshold = false;
      lastOutsideStage = false;
      lastExistingSlotKey = "";
      activePointerId = null;
      activePointerType = "mouse";
      touchSession = false;
      grabOffsetXCm = 0;

      // Force-restore OrbitControls on every touch release/cancel path
      restoreCameraControls(wasTouch);

      if (wasDragging || (hadMeta && wasTouch)) {
        const now = Date.now();
        buildingDragState.lastDragEndAt = now;
        onDragCommitTimestamp.current = now;
      }

      if (wasDragging) {
        if (cancelOnly) {
          setDragSession(null);
        } else {
          commitDragSession3D();
        }
      } else if (useDeskStore.getState().dragSession) {
        setDragSession(null);
      }

      invalidate();
    };

    cancelExistingDragRef.current = () => unlockCameraAndClear(true);

    function onWindowPointerMove(ev: PointerEvent) {
      if (!activeMeta) return;
      if (activePointerId !== null && ev.pointerId !== activePointerId) return;

      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!hasMovedBeyondThreshold) {
        const threshold = touchSession ? 6 : 5;
        if (dist < threshold) return;
        hasMovedBeyondThreshold = true;
        buildingDragState.draggingExisting = true;
        if (controlsRef.current) controlsRef.current.enabled = false;
      }

      const overUi = touchSession && isOverUiControl(ev.target);
      const { session, insideStage } = computeSessionAt(
        ev.clientX,
        ev.clientY,
        "dragging_existing",
        activeMeta.skuId,
        activeMeta.id,
        grabOffsetXCm,
        activePointerType
      );
      const effectiveInside = insideStage && !overUi;
      lastOutsideStage = !effectiveInside;

      if (!effectiveInside) {
        if (useDeskStore.getState().dragSession) {
          setDragSession(null);
          invalidate();
        }
        return;
      }

      if (session) {
        setDragSession(session);
        if (session.isValid) {
          const key = `${session.targetKind}:${session.snappedBayIndex}:${session.snappedYCm}:${session.snappedXCm}:${session.willAutoExtendBay}:${session.willWidenBayIndex}:${session.mountZone}`;
          const now = Date.now();
          if (key !== lastExistingSlotKey && now - lastExistingTickAt > 85) {
            lastExistingSlotKey = key;
            lastExistingTickAt = now;
            playSnapSound("snap");
          }
        }
        invalidate();
      }
    }

    function onWindowPointerUp(ev: PointerEvent) {
      if (activePointerId !== null && ev.pointerId !== activePointerId) return;
      let commit = hasMovedBeyondThreshold && !lastOutsideStage;
      if (commit) {
        const rect = dom.getBoundingClientRect();
        const insideNow =
          ev.clientX >= rect.left &&
          ev.clientX <= rect.right &&
          ev.clientY >= rect.top &&
          ev.clientY <= rect.bottom &&
          !(touchSession && isOverUiControl(ev.target));
        commit = insideNow;
      }
      unlockCameraAndClear(!commit);
    }

    function onWindowCancel(ev: PointerEvent) {
      if (
        activePointerId !== null &&
        ev.pointerId !== undefined &&
        ev.pointerId !== activePointerId
      ) {
        return;
      }
      unlockCameraAndClear(true);
    }

    function onWindowExtraPointerDown(ev: PointerEvent) {
      if (!activeMeta) return;
      if (ev.pointerId !== activePointerId) {
        // A second finger joined: cancel module drag immediately and hand gestures
        // back to OrbitControls so multi-touch pinch/rotate never moves furniture.
        unlockCameraAndClear(true);
      }
    }

    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape") {
        unlockCameraAndClear(true);
      }
    }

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

      // In Tap-to-Place mode, touching the stage never drags furniture;
      // swipes orbit and taps hit the glowing "+" spots (effect #4).
      if (storeState.tapToPlaceSku) return;

      // Clean up any stale prior drag session safely
      if (activeMeta) {
        unlockCameraAndClear(true);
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

      const touchLike =
        isMobileTouchDevice() ||
        ev.pointerType === "touch" ||
        ev.pointerType === "pen";

      if (touchLike) {
        // If press landed on bare wall/window gap right beside a slim selected board,
        // forgive up to ~20px so thumbs reliably grab the ALREADY-SELECTED item.
        if (!matchedMeta && storeState.selectedTarget) {
          const pxNdcX = 2 / rect.width;
          const pxNdcY = 2 / rect.height;
          const offsets: Array<[number, number]> = [
            [0, -10], [0, 10], [0, -16], [0, 16],
            [-12, -8], [12, -8], [-12, 8], [12, 8],
            [-20, 0], [20, 0], [0, -22], [0, 22],
          ];
          for (const [dx, dy] of offsets) {
            const probeNdc = new THREE.Vector2(
              ndc.x + dx * pxNdcX,
              ndc.y - dy * pxNdcY
            );
            raycasterRef.current.setFromCamera(probeNdc, camera);
            const probeHits = raycasterRef.current.intersectObjects(
              scene.children,
              true
            );
            for (const ph of probeHits) {
              if (!ph.object.visible || shouldIgnoreHit(ph.object)) continue;
              const pm = findDragTargetMeta(ph.object);
              if (pm && isMetaSelected(pm, storeState.selectedTarget)) {
                matchedMeta = pm;
                matchedPointX = ph.point.x;
              }
              break;
            }
            if (matchedMeta) break;
          }
        }

        // Unselected object or bare wall/floor: 100% hand gesture -> OrbitControls.
        // Only pressing the ALREADY-SELECTED object can start a module drag.
        if (!matchedMeta) return;
        if (!isMetaSelected(matchedMeta, storeState.selectedTarget)) return;
      } else {
        if (!matchedMeta) return;
      }

      // Lock OrbitControls at press-start on the selected object so initial finger
      // travel cannot rotate the camera before threshold detection.
      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }
      buildingDragState.draggingExisting = true;

      activeMeta = matchedMeta;
      activePointerId = ev.pointerId;
      touchSession = touchLike;
      activePointerType = touchLike ? "touch" : ev.pointerType || "mouse";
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
      window.addEventListener("pointerdown", onWindowExtraPointerDown, true);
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

  // 3. Global Escape & window blur safety net for placing_new + Tap-to-Place sessions
  useEffect(() => {
    const cancelPlacingNew = () => {
      const st = useDeskStore.getState();
      if (st.pendingDragPlacement || st.dragSession?.mode === "placing_new") {
        const now = Date.now();
        buildingDragState.lastDragEndAt = now;
        onDragCommitTimestamp.current = now;
        st.setPendingDragPlacement(null);
        st.setDragSession(null);
        if (controlsRef.current) controlsRef.current.enabled = true;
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
      } else {
        const st = useDeskStore.getState();
        if (st.tapToPlaceSku) {
          ev.preventDefault();
          st.cancelTapToPlace();
          if (controlsRef.current) controlsRef.current.enabled = true;
          invalidate();
        }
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

  // 4. Mobile / coarse-pointer tap: pick "+" spot in Tap-to-Place mode, else select object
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

      camera.updateMatrixWorld();

      // Tap-to-Place mode: screen-space proximity to glowing "+" spots (48px thumb target)
      if (st.tapToPlaceSku) {
        const now = Date.now();
        buildingDragState.lastDragEndAt = now;
        onDragCommitTimestamp.current = now;

        const spots = computePlacementSpots(
          st.tapToPlaceSku,
          getSnapStateSnapshot()
        );
        let best: (typeof spots)[number] | null = null;
        let bestScreenDist = Infinity;
        const tmpV = new THREE.Vector3();

        for (const spot of spots) {
          tmpV.set(...spot.position).project(camera);
          if (tmpV.z > 1 || tmpV.z < -1) continue;
          const sx = rect.left + (tmpV.x * 0.5 + 0.5) * rect.width;
          const sy = rect.top + (-tmpV.y * 0.5 + 0.5) * rect.height;
          const d = Math.hypot(ev.clientX - sx, ev.clientY - sy);
          if (d <= 48 && d < bestScreenDist) {
            bestScreenDist = d;
            best = spot;
          }
        }

        if (best) {
          st.placeFromTapSpot(best.session);
          invalidate();
        }
        return;
      }

      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      );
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

  // 5. Desktop right-click context menu on interactive 3D furniture / props.
  //    Right-dragging on empty background continues to rotate/pan the camera normally.
  useEffect(() => {
    const dom = gl.domElement;
    let rightDownPos: { x: number; y: number } | null = null;

    const onPointerDownRight = (ev: PointerEvent) => {
      if (ev.button === 2) {
        rightDownPos = { x: ev.clientX, y: ev.clientY };
      }
    };

    const onContextMenu = (ev: MouseEvent) => {
      if (isMobileTouchDevice()) return;
      const st = useDeskStore.getState();
      if (
        st.bomDrawerOpen ||
        st.posterModalOpen ||
        st.onboardingOpen ||
        st.viewDimension !== "3d"
      ) {
        return;
      }

      // If pointer moved > 6px while holding right button, treat as camera drag
      if (rightDownPos) {
        const dist = Math.hypot(
          ev.clientX - rightDownPos.x,
          ev.clientY - rightDownPos.y
        );
        rightDownPos = null;
        if (dist > 6) return;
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

      let matched: DraggableTargetMeta | null = null;
      for (const hit of hits) {
        if (!hit.object.visible || shouldIgnoreHit(hit.object)) continue;
        matched = findDragTargetMeta(hit.object);
        break;
      }

      if (!matched) {
        // Right-click on blank background closes any open menu
        useContextMenuStore.getState().closeMenu();
        return;
      }

      ev.preventDefault();
      ev.stopPropagation();

      let target: NonNullable<SelectedTarget>;
      if (matched.kind === "wall_module") {
        const mod = st.wallModules.find((m) => m.id === matched!.id);
        if (mod) st.setActiveBayIndex(mod.bayIndex);
        target = { type: "wall_module", moduleId: matched.id };
      } else if (matched.kind === "obstacle") {
        target = { type: "obstacle", obstacleId: matched.id };
      } else if (matched.kind === "desk") {
        target = {
          type: matched.id === "desk_frame" ? "desk_frame" : "desk_top",
        };
      } else {
        target = { type: "instance", instanceId: matched.id };
      }

      st.setSelectedTarget(target);
      useContextMenuStore.getState().openMenu({
        x: ev.clientX,
        y: ev.clientY,
        target,
      });
      invalidate();
    };

    dom.addEventListener("pointerdown", onPointerDownRight, { capture: true });
    dom.addEventListener("contextmenu", onContextMenu);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDownRight, { capture: true });
      dom.removeEventListener("contextmenu", onContextMenu);
    };
  }, [gl, camera, scene, invalidate]);

  return null;
}
