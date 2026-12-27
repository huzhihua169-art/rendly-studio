"use client";

import { useSyncExternalStore } from "react";

export interface MobileLayoutState {
  /** Viewport width strictly below 768px */
  isMobile: boolean;
  /** Device primary input is coarse (touchscreen) */
  isCoarsePointer: boolean;
  /** Mobile UX rules apply: <768px or coarse pointer */
  isTouchUi: boolean;
}

const SERVER_SNAPSHOT: MobileLayoutState = Object.freeze({
  isMobile: false,
  isCoarsePointer: false,
  isTouchUi: false,
});

let cachedSnapshot: MobileLayoutState = SERVER_SNAPSHOT;

function readSnapshot(): MobileLayoutState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const isMobile = window.innerWidth < 768;
  const isCoarsePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  const isTouchUi = isMobile || isCoarsePointer;
  if (
    cachedSnapshot.isMobile === isMobile &&
    cachedSnapshot.isCoarsePointer === isCoarsePointer &&
    cachedSnapshot.isTouchUi === isTouchUi
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = { isMobile, isCoarsePointer, isTouchUi };
  return cachedSnapshot;
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("resize", callback, { passive: true });
  window.addEventListener("orientationchange", callback, { passive: true });
  const mq = window.matchMedia?.("(pointer: coarse)");
  mq?.addEventListener?.("change", callback);
  return () => {
    window.removeEventListener("resize", callback);
    window.removeEventListener("orientationchange", callback);
    mq?.removeEventListener?.("change", callback);
  };
}

function getServerSnapshot(): MobileLayoutState {
  return SERVER_SNAPSHOT;
}

export function useMobileLayout(): MobileLayoutState {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

/** Non-hook helper for native pointer / event handlers. */
export function isMobileTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.innerWidth < 768 ||
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches)
  );
}
