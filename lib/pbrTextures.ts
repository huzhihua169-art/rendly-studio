"use client";

import * as THREE from "three";
import type { WoodFinishId } from "@/types/catalog";

export interface WoodTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  plyEdgeMap: THREE.CanvasTexture;
}

export interface MetalTextureSet {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface RoomTextureSet {
  plasterBump: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  rugMap: THREE.CanvasTexture;
  rugBump: THREE.CanvasTexture;
}

const woodCache = new Map<string, WoodTextureSet>();
const metalCache = new Map<string, MetalTextureSet>();
const roomCache = new Map<string, RoomTextureSet>();

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getWoodTextures(finish: WoodFinishId): WoodTextureSet {
  const cached = woodCache.get(finish);
  if (cached) return cached;

  const palette =
    finish === "walnut"
      ? {
          base: [108, 72, 50],
          dark: [68, 41, 26],
          light: [134, 94, 67],
          roughBase: 145,
          seed: 101,
        }
      : finish === "birch"
        ? {
            base: [218, 194, 158],
            dark: [188, 158, 118],
            light: [235, 217, 188],
            roughBase: 132,
            seed: 202,
          }
        : {
            base: [196, 160, 118],
            dark: [158, 121, 82],
            light: [218, 186, 146],
            roughBase: 138,
            seed: 303,
          };

  const rand = mulberry32(palette.seed);
  const size = 512;
  const albedo = makeCanvas(size, size);
  const rough = makeCanvas(size, size);
  const bump = makeCanvas(size, size);

  albedo.ctx.fillStyle = `rgb(${palette.base.join(",")})`;
  albedo.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = `rgb(${palette.roughBase},${palette.roughBase},${palette.roughBase})`;
  rough.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "rgb(128,128,128)";
  bump.ctx.fillRect(0, 0, size, size);

  // Subtle plank strips & wood fiber streaks
  const fibers = finish === "walnut" ? 260 : 210;
  for (let i = 0; i < fibers; i++) {
    const y0 = rand() * size;
    const amp = (rand() - 0.5) * 16;
    const freq = 0.008 + rand() * 0.018;
    const phase = rand() * Math.PI * 2;
    const isDark = rand() > 0.42;
    const col = isDark ? palette.dark : palette.light;
    const alpha = finish === "birch" ? 0.08 + rand() * 0.14 : 0.12 + rand() * 0.24;

    albedo.ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`;
    albedo.ctx.lineWidth = 0.8 + rand() * 2.4;
    albedo.ctx.beginPath();

    const rVal = isDark ? palette.roughBase + 26 : palette.roughBase - 18;
    rough.ctx.strokeStyle = `rgba(${rVal},${rVal},${rVal},${alpha * 0.85})`;
    rough.ctx.lineWidth = albedo.ctx.lineWidth;
    rough.ctx.beginPath();

    const bVal = isDark ? 98 : 152;
    bump.ctx.strokeStyle = `rgba(${bVal},${bVal},${bVal},${alpha * 0.9})`;
    bump.ctx.lineWidth = albedo.ctx.lineWidth * 0.9;
    bump.ctx.beginPath();

    for (let x = 0; x <= size; x += 16) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) {
        albedo.ctx.moveTo(x, y);
        rough.ctx.moveTo(x, y);
        bump.ctx.moveTo(x, y);
      } else {
        albedo.ctx.lineTo(x, y);
        rough.ctx.lineTo(x, y);
        bump.ctx.lineTo(x, y);
      }
    }
    albedo.ctx.stroke();
    rough.ctx.stroke();
    bump.ctx.stroke();
  }

  // Fine pore lines for tactile close-ups
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 28;
    albedo.ctx.fillStyle = `rgba(${palette.dark.join(",")},0.14)`;
    albedo.ctx.fillRect(x, y, len, 0.9);
    bump.ctx.fillStyle = "rgba(80,80,80,0.22)";
    bump.ctx.fillRect(x, y, len, 0.9);
  }

  // Multi-ply edge texture (fine Baltic birch laminations)
  const edge = makeCanvas(256, 64);
  if (finish === "birch") {
    const plies = 13;
    const plyH = 64 / plies;
    for (let p = 0; p < plies; p++) {
      const isDarkPly = p % 2 === 1;
      edge.ctx.fillStyle = isDarkPly ? "#BE986A" : "#E5D0AE";
      edge.ctx.fillRect(0, p * plyH, 256, plyH + 0.5);
      edge.ctx.fillStyle = "rgba(110, 75, 53, 0.16)";
      edge.ctx.fillRect(0, p * plyH, 256, 0.7);
    }
    for (let i = 0; i < 90; i++) {
      edge.ctx.fillStyle = "rgba(120,82,48,0.08)";
      edge.ctx.fillRect(rand() * 256, rand() * 64, 14 + rand() * 24, 1);
    }
  } else {
    edge.ctx.fillStyle = `rgb(${palette.dark.join(",")})`;
    edge.ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 80; i++) {
      edge.ctx.fillStyle = `rgba(${palette.base.join(",")},0.3)`;
      edge.ctx.fillRect(rand() * 256, rand() * 64, 18 + rand() * 32, 1.5);
    }
  }

  const result: WoodTextureSet = {
    map: configureTexture(albedo.canvas, true, 1, 1),
    roughnessMap: configureTexture(rough.canvas, false, 1, 1),
    bumpMap: configureTexture(bump.canvas, false, 1, 1),
    plyEdgeMap: configureTexture(edge.canvas, true, 2, 1),
  };
  woodCache.set(finish, result);
  return result;
}

export function getMetalTextures(mode: "brushed" | "matte"): MetalTextureSet {
  const cached = metalCache.get(mode);
  if (cached) return cached;

  const size = 256;
  const rough = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rand = mulberry32(mode === "brushed" ? 505 : 606);

  if (mode === "brushed") {
    rough.ctx.fillStyle = "rgb(72,72,72)";
    rough.ctx.fillRect(0, 0, size, size);
    bump.ctx.fillStyle = "rgb(128,128,128)";
    bump.ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const v = 56 + Math.floor(rand() * 34);
      rough.ctx.fillStyle = `rgb(${v},${v},${v})`;
      rough.ctx.fillRect(0, y, size, 1);
      const b = 116 + Math.floor(rand() * 24);
      bump.ctx.fillStyle = `rgb(${b},${b},${b})`;
      bump.ctx.fillRect(0, y, size, 1);
    }
  } else {
    // Matte powder-coat micro-stipple
    rough.ctx.fillStyle = "rgb(150,150,150)";
    rough.ctx.fillRect(0, 0, size, size);
    bump.ctx.fillStyle = "rgb(128,128,128)";
    bump.ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const b = rand() > 0.5 ? 142 : 114;
      bump.ctx.fillStyle = `rgba(${b},${b},${b},0.35)`;
      bump.ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  const res: MetalTextureSet = {
    roughnessMap: configureTexture(rough.canvas, false, 2, 2),
    bumpMap: configureTexture(bump.canvas, false, 2, 2),
  };
  metalCache.set(mode, res);
  return res;
}

export function getRoomTextures(floorHex: string, plankHex: string): RoomTextureSet {
  const key = `${floorHex}|${plankHex}`;
  const cached = roomCache.get(key);
  if (cached) return cached;

  const rand = mulberry32(808);
  const plaster = makeCanvas(256, 256);
  plaster.ctx.fillStyle = "rgb(128,128,128)";
  plaster.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 6 + rand() * 22;
    const v = 118 + Math.floor(rand() * 20);
    plaster.ctx.fillStyle = `rgba(${v},${v},${v},0.08)`;
    plaster.ctx.beginPath();
    plaster.ctx.arc(x, y, r, 0, Math.PI * 2);
    plaster.ctx.fill();
  }

  const floor = makeCanvas(512, 512);
  const floorBump = makeCanvas(512, 512);
  floor.ctx.fillStyle = floorHex;
  floor.ctx.fillRect(0, 0, 512, 512);
  floorBump.ctx.fillStyle = "rgb(132,132,132)";
  floorBump.ctx.fillRect(0, 0, 512, 512);

  const isStudioFloor = floorHex.toUpperCase() === "#E7E2D8" || floorHex.toUpperCase() === "#E6E1D7";
  const planks = isStudioFloor ? 4 : 5;
  const pw = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const x0 = p * pw;
    floor.ctx.fillStyle = p % 2 === 0 ? floorHex : plankHex;
    floor.ctx.globalAlpha = isStudioFloor ? 0.12 : 0.18;
    floor.ctx.fillRect(x0, 0, pw, 512);
    floor.ctx.globalAlpha = 1;
    // Soft architectural seam line (never dark/harsh grid)
    floor.ctx.fillStyle = isStudioFloor
      ? "rgba(40, 42, 39, 0.035)"
      : "rgba(92, 78, 62, 0.075)";
    floor.ctx.fillRect(x0, 0, 1, 512);
    floorBump.ctx.fillStyle = isStudioFloor ? "rgb(122,122,122)" : "rgb(112,112,112)";
    floorBump.ctx.fillRect(x0, 0, 1, 512);
    if (!isStudioFloor) {
      const jy = ((p * 173 + 60) % 440) + 30;
      floor.ctx.fillRect(x0, jy, pw, 1);
      floorBump.ctx.fillRect(x0, jy, pw, 1);
    }
  }
  if (!isStudioFloor) {
    for (let i = 0; i < 240; i++) {
      floor.ctx.fillStyle = "rgba(110, 88, 64, 0.04)";
      floor.ctx.fillRect(rand() * 512, rand() * 512, 1.2, 24 + rand() * 52);
    }
  } else {
    floor.ctx.fillStyle = "rgba(40, 42, 39, 0.03)";
    floor.ctx.fillRect(0, 256, 512, 1);
  }

  // Woven low-saturation architectural area rug texture
  const rug = makeCanvas(512, 512);
  const rugBump = makeCanvas(512, 512);
  rug.ctx.fillStyle = "#DDD6C8";
  rug.ctx.fillRect(0, 0, 512, 512);
  rugBump.ctx.fillStyle = "rgb(128,128,128)";
  rugBump.ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const shade = y % 6 === 0 ? "rgba(182, 173, 158, 0.28)" : "rgba(246, 242, 234, 0.24)";
    rug.ctx.fillStyle = shade;
    rug.ctx.fillRect(0, y, 512, 1.5);
    rugBump.ctx.fillStyle = y % 6 === 0 ? "rgb(144,144,144)" : "rgb(112,112,112)";
    rugBump.ctx.fillRect(0, y, 512, 1.5);
  }
  for (let x = 0; x < 512; x += 6) {
    rug.ctx.fillStyle = "rgba(165, 156, 142, 0.14)";
    rug.ctx.fillRect(x, 0, 1.5, 512);
    rugBump.ctx.fillStyle = "rgb(138,138,138)";
    rugBump.ctx.fillRect(x, 0, 1.5, 512);
  }
  // Subtle woven outer border
  rug.ctx.strokeStyle = "rgba(164, 154, 138, 0.45)";
  rug.ctx.lineWidth = 14;
  rug.ctx.strokeRect(18, 18, 476, 476);

  const res: RoomTextureSet = {
    plasterBump: configureTexture(plaster.canvas, false, 4, 3),
    floorMap: configureTexture(floor.canvas, true, 3, 3),
    floorBump: configureTexture(floorBump.canvas, false, 3, 3),
    rugMap: configureTexture(rug.canvas, true, 1, 1),
    rugBump: configureTexture(rugBump.canvas, false, 2, 2),
  };
  roomCache.set(key, res);
  return res;
}
