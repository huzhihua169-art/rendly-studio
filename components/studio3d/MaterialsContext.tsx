"use client";

import React, { createContext, useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { getMetalTextures, getWoodTextures } from "@/lib/pbrTextures";
import type { WoodFinishId } from "@/types/catalog";

interface StudioMaterials {
  woodFace: Record<WoodFinishId, THREE.MeshStandardMaterial>;
  woodMultiBox: Record<WoodFinishId, THREE.MeshStandardMaterial[]>;
  woodVerticalPanelBox: Record<WoodFinishId, THREE.MeshStandardMaterial[]>;
  matteBlack: THREE.MeshStandardMaterial;
  brushedSilver: THREE.MeshStandardMaterial;
  warmWhite: THREE.MeshStandardMaterial;
  frostedGlass: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  charcoalPot: THREE.MeshStandardMaterial;
  oliveLeaf: THREE.MeshStandardMaterial;
  creamLeather: THREE.MeshStandardMaterial;
  speakerCloth: THREE.MeshStandardMaterial;
  holeDark: THREE.MeshStandardMaterial;
  bookCovers: THREE.MeshStandardMaterial[];
}

const MaterialsContext = createContext<StudioMaterials | null>(null);

export function MaterialsProvider({ children }: { children: React.ReactNode }) {
  const materials = useMemo<StudioMaterials>(() => {
    const finishes: WoodFinishId[] = ["walnut", "birch", "oak"];
    const woodFace = {} as Record<WoodFinishId, THREE.MeshStandardMaterial>;
    const woodMultiBox = {} as Record<WoodFinishId, THREE.MeshStandardMaterial[]>;
    const woodVerticalPanelBox = {} as Record<
      WoodFinishId,
      THREE.MeshStandardMaterial[]
    >;

    for (const f of finishes) {
      const tex = getWoodTextures(f);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex.map,
        roughnessMap: tex.roughnessMap,
        bumpMap: tex.bumpMap,
        bumpScale: f === "oak" ? 0.003 : 0.0024,
        roughness: f === "walnut" ? 0.44 : f === "birch" ? 0.50 : 0.56,
        metalness: f === "walnut" ? 0.03 : 0.015,
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        map: tex.plyEdgeMap,
        roughness: 0.58,
        metalness: 0.02,
      });
      woodFace[f] = faceMat;
      // Horizontal board (+Y/-Y broad face, edges on sides/front/back)
      woodMultiBox[f] = [edgeMat, edgeMat, faceMat, faceMat, edgeMat, edgeMat];
      // Vertical side panel (+X/-X broad face, ply edges on top/bottom/front/back)
      woodVerticalPanelBox[f] = [faceMat, faceMat, edgeMat, edgeMat, edgeMat, edgeMat];
    }

    const brushedTex = getMetalTextures("brushed");
    const matteTex = getMetalTextures("matte");

    const matteBlack = new THREE.MeshStandardMaterial({
      color: "#1F1F1F",
      roughnessMap: matteTex.roughnessMap,
      bumpMap: matteTex.bumpMap,
      bumpScale: 0.0012,
      roughness: 0.56,
      metalness: 0.38,
    });

    const brushedSilver = new THREE.MeshStandardMaterial({
      color: "#D0D4D8",
      roughnessMap: brushedTex.roughnessMap,
      bumpMap: brushedTex.bumpMap,
      bumpScale: 0.0015,
      roughness: 0.28,
      metalness: 0.86,
    });

    const warmWhite = new THREE.MeshStandardMaterial({
      color: "#F2ECE1",
      roughnessMap: matteTex.roughnessMap,
      roughness: 0.46,
      metalness: 0.14,
    });

    const frostedGlass = new THREE.MeshPhysicalMaterial({
      color: "#F3EFE8",
      roughness: 0.22,
      metalness: 0.02,
      transmission: 0.58,
      transparent: true,
      opacity: 0.78,
      ior: 1.48,
      thickness: 0.015,
    });

    const brass = new THREE.MeshStandardMaterial({
      color: "#C5A368",
      roughness: 0.28,
      metalness: 0.88,
    });

    const terracotta = new THREE.MeshStandardMaterial({
      color: "#B67B5B",
      roughness: 0.82,
      metalness: 0.02,
    });

    const charcoalPot = new THREE.MeshStandardMaterial({
      color: "#2D2B29",
      roughness: 0.78,
      metalness: 0.05,
    });

    const oliveLeaf = new THREE.MeshStandardMaterial({
      color: "#6E7F5D",
      roughness: 0.65,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const creamLeather = new THREE.MeshStandardMaterial({
      color: "#EAE2D3",
      roughness: 0.68,
      metalness: 0.04,
    });

    const speakerCloth = new THREE.MeshStandardMaterial({
      color: "#B49B74",
      roughness: 0.88,
      metalness: 0.08,
    });

    const holeDark = new THREE.MeshStandardMaterial({
      color: "#151413",
      roughness: 0.9,
      metalness: 0.1,
    });

    const bookColors = ["#D7CFC2", "#8C583C", "#5E6B5C", "#3A3733", "#C7A47C"];
    const bookCovers = bookColors.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.78,
          metalness: 0.02,
        })
    );

    return {
      woodFace,
      woodMultiBox,
      woodVerticalPanelBox,
      matteBlack,
      brushedSilver,
      warmWhite,
      frostedGlass,
      brass,
      terracotta,
      charcoalPot,
      oliveLeaf,
      creamLeather,
      speakerCloth,
      holeDark,
      bookCovers,
    };
  }, []);

  useEffect(() => {
    return () => {
      const seen = new Set<THREE.Material>();
      const addMat = (m: THREE.Material) => seen.add(m);
      Object.values(materials.woodFace).forEach(addMat);
      Object.values(materials.woodMultiBox).forEach((arr) => arr.forEach(addMat));
      Object.values(materials.woodVerticalPanelBox).forEach((arr) =>
        arr.forEach(addMat)
      );
      [
        materials.matteBlack,
        materials.brushedSilver,
        materials.warmWhite,
        materials.frostedGlass,
        materials.brass,
        materials.terracotta,
        materials.charcoalPot,
        materials.oliveLeaf,
        materials.creamLeather,
        materials.speakerCloth,
        materials.holeDark,
        ...materials.bookCovers,
      ].forEach(addMat);
      seen.forEach((m) => m.dispose());
    };
  }, [materials]);

  return (
    <MaterialsContext.Provider value={materials}>
      {children}
    </MaterialsContext.Provider>
  );
}

export function useStudioMaterials() {
  const ctx = useContext(MaterialsContext);
  if (!ctx) {
    throw new Error("useStudioMaterials must be used inside MaterialsProvider");
  }
  return ctx;
}
