"use client";

import { create } from "zustand";
import type { SelectedTarget } from "@/store/useDeskStore";

export interface CanvasContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  target: NonNullable<SelectedTarget> | null;
  openMenu: (payload: {
    x: number;
    y: number;
    target: NonNullable<SelectedTarget>;
  }) => void;
  closeMenu: () => void;
}

export const useContextMenuStore = create<CanvasContextMenuState>((set) => ({
  isOpen: false,
  x: 0,
  y: 0,
  target: null,
  openMenu: ({ x, y, target }) => set({ isOpen: true, x, y, target }),
  closeMenu: () => set({ isOpen: false, target: null }),
}));
