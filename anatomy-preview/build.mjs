import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../.agents/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../.agents/skills/anatomy/kit/lathe.mjs";
import * as A from "../.agents/skills/anatomy/kit/audit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEG = Math.PI / 180;

const W = 960;
const H = 840;
const AZIMUTH = 40;
const ELEVATION = 27;

// Moving vectors per assembly (strictly non-intersecting disassembly trajectories in mm)
const PIECES = {
  stand: {
    name: "Datum Plinth & Wall Cleat",
    sku: "BENCH-FIXTURE",
    spec: "216 × 156 × 12 mm plinth · 4× elastomer feet · datum wall rail",
    mat: "Anodized Stone Composite",
    params: "roughness 0.72 · metalness 0.05",
    priceUsd: "$0",
    say: "datum plinth · fixed laboratory reference plane",
    move: [0, 0, 0],
    mcode: "plinth",
  },
  foot: {
    name: "M10 Base Flange & Leveling Foot",
    sku: "RND-PIL-SLIM",
    spec: "56 × 66 × 8 mm shoe · Ø30 knurled lock nut · M12 leveling stem · 4× M6 cap screws",
    mat: "Cast 6063-T5 Aluminum / SS304",
    params: "roughness 0.34 · metalness 0.86",
    priceUsd: "Incl. w/ Pillar",
    say: "anchor foot · ±12 mm micro-leveling collar",
    move: [0, 0, 14],
    mcode: "silver",
  },
  pillar: {
    name: "606 Slotted Aluminum Pillar",
    sku: "RND-PIL-SLIM",
    spec: "40 × 50 mm profile · dual 7 mm front keyways (40 mm rung pitch) · +Y 9 mm T-slot",
    mat: "6063-T5 Architectural Aluminum",
    params: "roughness 0.34 · metalness 0.86",
    priceUsd: "$48",
    say: "606 pillar · 40×50 mm · 40 mm pitch rungs",
    move: [0, 0, 36],
    mcode: "silver",
  },
  cap: {
    name: "CNC Top End-Cap & Bezel",
    sku: "RND-PIL-SLIM",
    spec: "40 × 50 × 10 mm closure cap · Ø22 forest anodized trim ring · M6 center bolt",
    mat: "6063-T5 / Anodized Forest #34483A",
    params: "roughness 0.42 · metalness 0.82",
    priceUsd: "Incl. w/ Pillar",
    say: "top cap · CNC end plate + #34483A bezel",
    move: [0, 0, 76],
    mcode: "silver",
  },
  pegclip: {
    name: "Side T-Slot Pegboard Mount",
    sku: "RND-PEG-8040",
    spec: "8.2 mm brass drop-in slide nut · L-clamp · 86 × 3 × 106 mm steel pegboard specimen",
    mat: "Powder-Coated SPCC Steel / Brass",
    params: "roughness 0.58 · metalness 0.72",
    priceUsd: "$38",
    say: "pegboard mount · brass T-nut + SPCC panel",
    move: [0, 56, 36],
    mcode: "black",
  },
  bracket: {
    name: "3 mm Stamped Shelf Brackets (Pair)",
    sku: "RND-SHF-80",
    spec: "Pair of 3.0 mm SPCC blades · dual bayonet hooks · 150 mm arm · gusset struts · spreader",
    mat: "3.0 mm Matte Black SPCC Steel",
    params: "roughness 0.58 · metalness 0.72",
    priceUsd: "Incl. w/ Shelf",
    say: "3 mm brackets · twin bayonet hook blades",
    move: [64, 0, 36],
    mcode: "black",
  },
  camlock: {
    name: "Anti-Lift Cam-Lock Thumb Dial",
    sku: "RND-SHF-80",
    spec: "14 × 14.4 × 18 mm keeper wedge · Ø10 eccentric brass cam · Ø23 knurled wheel",
    mat: "C360 Brass + Knurled Black Alu",
    params: "roughness 0.44 · metalness 0.88",
    priceUsd: "Incl. w/ Shelf",
    say: "cam lock · anti-lift keeper + brass cam",
    move: [94, 0, 22],
    mcode: "black",
  },
  fasteners: {
    name: "M6 Socket Cap Screw Stack (×4)",
    sku: "RND-HDW-M6",
    spec: "4× M6×12 DIN 912 socket cap bolts + Ø12.4 × 1.5 mm split lock washers",
    mat: "Black-Oxide Grade 12.9 Alloy Steel",
    params: "roughness 0.52 · metalness 0.80",
    priceUsd: "Incl. w/ Shelf",
    say: "M6 fasteners · 4× DIN 912 screws + washers",
    move: [64, 0, 10],
    mcode: "black",
  },
  inserts: {
    name: "EPDM Pads & C360 Brass Inserts (×4)",
    sku: "RND-HDW-M6",
    spec: "4× Ø14.4 × 1.2 mm EPDM acoustic rings + Ø9.2 × 1.5 mm knurled brass thread sleeves",
    mat: "Forest EPDM (70A) + C360 Brass",
    params: "roughness 0.78/0.28 · metalness 0.08/0.90",
    priceUsd: "Incl. w/ Shelf",
    say: "inserts · EPDM rings + C360 brass sleeves",
    move: [64, 0, 64],
    mcode: "brass",
  },
  shelf: {
    name: "26 mm 13-Ply Birch Shelf Specimen",
    sku: "RND-SHF-80",
    spec: "164 × 116 × 26 mm architectural cutaway · 13 cross-banded Finnish birch plies",
    mat: "13-Ply Birch Marine Plywood",
    params: "roughness 0.68 · metalness 0.04",
    priceUsd: "$79",
    say: "26 mm shelf · 13-ply cantilevered cutaway",
    move: [64, 0, 96],
    mcode: "birch",
  },
  grommet: {
    name: "Flush Machined Cable Grommet",
    sku: "RND-GRM-ALU",
    spec: "Ø36 mm anodized bezel ring · Ø24 mm inner routing sleeve · slotted sweep cap",
    mat: "Anodized 6063 Aluminum / EPDM",
    params: "roughness 0.34 · metalness 0.86",
    priceUsd: "$14",
    say: "grommet · Ø36 mm flush pass-through bezel",
    move: [64, 0, 128],
    mcode: "silver",
  },
};

const ORDER = ["foot", "pillar", "cap", "pegclip", "bracket", "camlock", "fasteners", "inserts", "shelf", "grommet"];
// Outer-to-inner stagger sequence on explode; reversed by live.js & audit.mjs on close
const STAGGER = ["grommet", "shelf", "camlock", "inserts", "pegclip", "bracket", "fasteners", "cap", "pillar", "foot"];
const SPRING = { stagger: 0.042, stiffness: 72, damping: 14.8, substeps: 4 };

const DECK = { x: -64, y: -74, w: 232, d: 160, r: 5 };
const DECK_Z0 = -12;
const DECK_Z1 = 0;
const SHELF_PLAN = { x: 22, y: -58, w: 164, d: 116, r: 3.5 };
const SHELF_Z0 = 178.5;
const SHELF_Z1 = 204.5;

// Collect assembled and full-explode extreme points so fitProjection frames both poses without clipping
const BOUNDS = [
  ...k.boxCorners(DECK, DECK_Z0 - 5, 0),
  ...k.boxCorners(SHELF_PLAN, SHELF_Z0, SHELF_Z1),
  ...k.boxCorners(SHELF_PLAN, SHELF_Z0 + 96, SHELF_Z1 + 128).map(([x, y, z]) => [x + 64, y, z]),
  [-20, -25, 298],
  [20, 25, 376],
  [-82, 96, 256],
  [-54, -34, 240],
];

const P = k.fitProjection(BOUNDS, W, H, { pad: 34, headroom: 24, azimuth: AZIMUTH, elevation: ELEVATION });
const at = (pt) => k.iso(pt, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dots = (points, style) => k.dotsSvg(points, style);

const R = A.recorder(P, { order: STAGGER, spring: SPRING });
const { items, nameFor } = R;
const record = R.solid;

function put(piece, ref, svg, { bias = 0, move, ride, shapes = [], name, mat } = {}) {
  R.put({
    piece,
    ride: ride ?? piece,
    at: ref,
    bias,
    svg,
    move: move ?? PIECES[piece].move,
    shapes,
    name: name ?? nameFor(`${piece}.item`),
    mat: mat ?? PIECES[piece].mcode,
  });
}

function boxAt(piece, plan, z, h, style = {}, { extra = "", bias = 0, move, bevel = 0.4, steps = 3, name, owner, mat, ground = false } = {}) {
  const centre = [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2];
  const id = nameFor(name ?? `${piece}.box`);
  put(piece, centre, S(k.slabOf(plan, z, h, P, steps, bevel), { tone: "hi", ...style }) + extra, {
    bias,
    move,
    name: id,
    mat,
    shapes: [record(A.box([plan.x, plan.y, z], [plan.x + plan.w, plan.y + plan.d, z + h], { name: id, owner, ground }))],
  });
}

function cylAt(piece, cx, cy, r, z, h, style = {}, { extra = "", bias = 0, move, steps = 28, bevel = 0.25, name, owner, mat, ground = false } = {}) {
  const centre = [cx, cy, z + h / 2];
  const id = nameFor(name ?? `${piece}.cyl`);
  put(piece, centre, S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), { tone: "hi", ...style }) + extra, {
    bias,
    move,
    name: id,
    mat,
    shapes: [record(A.cylinder(cx, cy, r, z, h, { name: id, owner, ground }))],
  });
}

function axisCylAt(piece, origin, axis, s0, s1, r, style = {}, { extra = "", bias = 0, move, steps = 28, bevel = 0.25, name, owner, mat } = {}) {
  const F = G.frameAlong(origin, axis);
  const centre = G.add3(origin, G.mul3(F.a, (s0 + s1) / 2));
  const id = nameFor(name ?? `${piece}.ac`);
  put(piece, centre, S(G.disc(s0, s1, r, F, P, { steps, bevel }), { tone: "hi", ...style }) + extra, {
    bias,
    move,
    name: id,
    mat,
    shapes: [record(A.disc(F, s0, s1, r, { name: id, owner }))],
  });
}

function prismAt(piece, F, poly2D, s0, s1, centre, style = {}, { extra = "", bias = 0, move, name, owner, mat } = {}) {
  const id = nameFor(name ?? `${piece}.prism`);
  put(piece, centre, S(G.prismOf(F, poly2D, s0, s1, P), { tone: "hi", ...style }) + extra, {
    bias,
    move,
    name: id,
    mat,
    shapes: [record(A.prism(F, poly2D, s0, s1, { name: id, owner }))],
  });
}

// =========================================================================
// 00 · STAND: Architectural Specimen Plinth & Rear Datum Wall Cleat (8 parts)
// =========================================================================
const PAD_COORDS = [
  [DECK.x + 18, DECK.y + 18],
  [DECK.x + DECK.w - 18, DECK.y + 18],
  [DECK.x + 18, DECK.y + DECK.d - 18],
  [DECK.x + DECK.w - 18, DECK.y + DECK.d - 18],
];
for (const [px, py] of PAD_COORDS) {
  cylAt("stand", px, py, 10.5, DECK_Z0 - 5, 5, { crease: "mid" }, { name: "stand.pad", mat: "forest", bevel: 0.4, ground: true });
}

const DECK_DETAIL =
  Ln(k.planOutline(k.insetPlan(DECK, 6), DECK_Z1, P, 3), { tone: "lo" }) +
  Ln(k.ring(0, 0, 32, DECK_Z1, P, 36), { tone: "lo" }) +
  Dots(k.corners(DECK, 14).map(([x, y]) => at([x, y, DECK_Z1])), { size: 0.55, tone: "mid" }) +
  k.faceTextSvg(k.topMatrix([36, 70], DECK_Z1, P, "x"), "DATUM · 1:1 MM SPECIMEN", { size: 4.1, tone: "mid" });

boxAt("stand", DECK, DECK_Z0, DECK_Z1 - DECK_Z0, { halo: true, crease: "mid" }, {
  extra: DECK_DETAIL,
  bevel: 1.0,
  steps: 4,
  name: "stand.deck",
  mat: "plinth",
  ground: true,
});

const WALL_RAIL = { x: -54, y: -32, w: 16, d: 64, r: 1.5 };
boxAt("stand", WALL_RAIL, DECK_Z1, 224, { crease: "mid" }, {
  extra:
    Ln(k.planOutline(k.insetPlan(WALL_RAIL, 2.5), 224, P, 2), { tone: "lo" }) +
    Ln(k.sideSeam(WALL_RAIL, 112, P, 2), { tone: "faint" }) +
    Dots(
      [
        [WALL_RAIL.x + WALL_RAIL.w, -18, 42],
        [WALL_RAIL.x + WALL_RAIL.w, 18, 42],
        [WALL_RAIL.x + WALL_RAIL.w, -18, 188],
        [WALL_RAIL.x + WALL_RAIL.w, 18, 188],
      ].map((p) => at(p)),
      { size: 0.55, tone: "hi" },
    ),
  bevel: 0.5,
  name: "stand.wallrail",
  mat: "plinth",
  ground: true,
});

const GUSSET_FRAME_L = { o: [0, 0, 0], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
for (const gy of [-24, 21]) {
  prismAt("stand", GUSSET_FRAME_L, [[-38, 0], [-29, 0], [-38, 28]], gy, gy + 3, [-34, gy + 1.5, 10], { crease: "mid" }, {
    name: "stand.gusset",
    mat: "plinth",
    ground: true,
  });
}

// =========================================================================
// 01 · FOOT: Cast Flange Shoe, M10 Leveling Nut, Spindle & 4× M6 Bolts (7 parts)
// =========================================================================
const FOOT_OWNER = { owner: "foot.base" };
const FOOT_PLATE = { x: -28, y: -33, w: 56, d: 66, r: 3.5 };
boxAt("foot", FOOT_PLATE, 0, 8, { crease: "mid" }, {
  extra: Ln(k.planOutline(k.insetPlan(FOOT_PLATE, 3.5), 8, P, 2), { tone: "lo" }),
  bevel: 0.5,
  name: "foot.plate",
  mat: "silver",
  ...FOOT_OWNER,
});

for (const [bx, by] of k.corners(FOOT_PLATE, 6.5)) {
  cylAt("foot", bx, by, 3.2, 8, 3.6, { crease: "hi" }, {
    extra: Ln(k.ring(bx, by, 1.5, 11.6, P, 12), { tone: "faint" }),
    steps: 18,
    bevel: 0.25,
    name: "foot.bolt",
    mat: "black",
    ...FOOT_OWNER,
  });
}

const COLLAR_F = G.frameAlong([0, 0, 0], [0, 0, 1]);
cylAt("foot", 0, 0, 15, 8, 7, { crease: "mid" }, {
  extra: Ln(G.ribsOf(COLLAR_F, 8.8, 14.2, 15, 14, P, { seams: true }), { tone: "lo" }),
  steps: 32,
  bevel: 0.4,
  name: "foot.collar",
  mat: "brass",
  ...FOOT_OWNER,
});

cylAt("foot", 0, 0, 8.5, 15, 9, { crease: "mid" }, {
  extra: Ln(k.sideSeam({ x: -8.5, y: -8.5, w: 17, d: 17, r: 8.5 }, 18, P, 4) + k.sideSeam({ x: -8.5, y: -8.5, w: 17, d: 17, r: 8.5 }, 21, P, 4), { tone: "lo" }),
  steps: 24,
  bevel: 0.25,
  name: "foot.spindle",
  mat: "silver",
  ...FOOT_OWNER,
});

// =========================================================================
// 02 · PILLAR: 606 Slotted Aluminum Extrusion 40×50×260 mm (18 parts)
// =========================================================================
const PIL_OWNER = { owner: "pillar.body" };
const PIL_Z0 = 24;
const PIL_Z1 = 284;
const PIL_H = PIL_Z1 - PIL_Z0;
const PIL_CORE = { x: -20, y: -25, w: 34, d: 46, r: 1.5 };

boxAt("pillar", PIL_CORE, PIL_Z0, PIL_H, { crease: "mid" }, {
  extra: Ln(k.planOutline(k.insetPlan(PIL_CORE, 3.2), PIL_Z1, P, 2), { tone: "lo" }),
  bevel: 0.4,
  name: "pillar.core",
  mat: "silver",
  ...PIL_OWNER,
});

// 3 front flanges sculpting dual 7 mm vertical ladder channels at y in [-14.5..-7.5] and [7.5..14.5]
const FLANGE_L = { x: 14, y: -25, w: 6, d: 10.5, r: 0.4 };
const FLANGE_C = { x: 14, y: -7.5, w: 6, d: 15, r: 0.4 };
const FLANGE_R = { x: 14, y: 14.5, w: 6, d: 10.5, r: 0.4 };
boxAt("pillar", FLANGE_L, PIL_Z0, PIL_H, { crease: "mid" }, { bevel: 0.2, steps: 1, name: "pillar.flangeL", mat: "silver", ...PIL_OWNER });
boxAt("pillar", FLANGE_C, PIL_Z0, PIL_H, { crease: "mid" }, {
  extra: k.faceTextSvg(k.sideMatrix([20, 5.6], 258, P, "right"), "606·32", { size: 2.7, tone: "mid" }),
  bevel: 0.2,
  steps: 1,
  name: "pillar.flangeC",
  mat: "silver",
  ...PIL_OWNER,
});
boxAt("pillar", FLANGE_R, PIL_Z0, PIL_H, { crease: "mid" }, {
  extra: Ln(
    [44, 64, 84, 104, 124, 144, 164, 184, 204, 224, 244, 264]
      .map((zTick) => k.segment([20, 25, zTick], [zTick % 40 === 4 ? 16.5 : 18, 25, zTick], P))
      .join(""),
    { tone: "lo" },
  ),
  bevel: 0.2,
  steps: 1,
  name: "pillar.flangeR",
  mat: "silver",
  ...PIL_OWNER,
});

// 2 lateral +Y extrusion lips sculpting the 9 mm vertical accessory T-slot at x in [-4.5..4.5]
const TFLANGE_B = { x: -20, y: 21, w: 15.5, d: 4, r: 0.4 };
const TFLANGE_F = { x: 4.5, y: 21, w: 9.5, d: 4, r: 0.4 };
boxAt("pillar", TFLANGE_B, PIL_Z0, PIL_H, { crease: "mid" }, { bevel: 0.2, steps: 1, name: "pillar.tflangeB", mat: "silver", ...PIL_OWNER });
boxAt("pillar", TFLANGE_F, PIL_Z0, PIL_H, { crease: "mid" }, { bevel: 0.2, steps: 1, name: "pillar.tflangeF", mat: "silver", ...PIL_OWNER });

// 6 modular 40 mm pitch rung bridges inside both front ladder channels (z top = 44, 84, 124, 164, 204, 244)
for (const zTop of [44, 84, 124, 164, 204, 244]) {
  boxAt("pillar", { x: 14, y: -14.5, w: 5.5, d: 7, r: 0.2 }, zTop - 8, 8, { crease: "mid" }, {
    bevel: 0.15,
    steps: 1,
    name: "pillar.rungL",
    mat: "silver",
    ...PIL_OWNER,
  });
  boxAt("pillar", { x: 14, y: 7.5, w: 5.5, d: 7, r: 0.2 }, zTop - 8, 8, { crease: "mid" }, {
    bevel: 0.15,
    steps: 1,
    name: "pillar.rungR",
    mat: "silver",
    ...PIL_OWNER,
  });
}

// =========================================================================
// 03 · CAP: CNC Top Closure Cap, Forest Trim Collar & Center Bolt (3 parts)
// =========================================================================
const CAP_OWNER = { owner: "cap.assy" };
const CAP_PLAN = { x: -20, y: -25, w: 40, d: 50, r: 2.2 };
boxAt("cap", CAP_PLAN, 284, 10, { crease: "mid" }, {
  extra: Ln(k.planOutline(k.insetPlan(CAP_PLAN, 3), 294, P, 2), { tone: "lo" }),
  bevel: 0.6,
  name: "cap.body",
  mat: "silver",
  ...CAP_OWNER,
});
cylAt("cap", 0, 0, 11.5, 294, 2.2, { crease: "mid" }, {
  steps: 28,
  bevel: 0.25,
  name: "cap.ring",
  mat: "forest",
  ...CAP_OWNER,
});
cylAt("cap", 0, 0, 5.2, 296.2, 2.2, { crease: "hi" }, {
  extra: Ln(k.ring(0, 0, 2.4, 298.4, P, 12), { tone: "faint" }),
  steps: 20,
  bevel: 0.2,
  name: "cap.bolt",
  mat: "black",
  ...CAP_OWNER,
});

// =========================================================================
// 04 · PEGCLIP: Side T-Slot Brass Nut, Clamp & SPCC Pegboard Specimen (5 parts)
// =========================================================================
const PEG_OWNER = { owner: "pegclip.assy" };
boxAt("pegclip", { x: -4.1, y: 21.2, w: 8.2, d: 3.8, r: 0.3 }, 144, 28, { crease: "hi" }, {
  bevel: 0.2,
  steps: 1,
  name: "pegclip.tnut",
  mat: "brass",
  ...PEG_OWNER,
});
boxAt("pegclip", { x: -10, y: 25, w: 20, d: 8.8, r: 1.0 }, 138, 40, { crease: "hi" }, {
  extra: Ln(k.sideSeam({ x: -10, y: 25, w: 20, d: 8.8, r: 1 }, 158, P, 2), { tone: "mid" }),
  bevel: 0.35,
  name: "pegclip.bracket",
  mat: "black",
  ...PEG_OWNER,
});
boxAt("pegclip", { x: -4, y: 25, w: 8, d: 8.8, r: 1.0 }, 118, 9, { crease: "mid" }, {
  bevel: 0.2,
  name: "pegclip.bumper",
  mat: "forest",
  ...PEG_OWNER,
});
const PEG_PLATE = { x: -82, y: 33.8, w: 98, d: 3.2, r: 1.0 };
const PEG_HOLE_DOTS = [];
for (let ix = 0; ix < 6; ix++) {
  for (let iz = 0; iz < 5; iz++) {
    PEG_HOLE_DOTS.push(at([-70 + ix * 14, 37.0, 126 + iz * 20]));
  }
}
boxAt("pegclip", PEG_PLATE, 110, 108, { crease: "hi" }, {
  extra:
    Ln(k.planOutline(k.insetPlan(PEG_PLATE, 1), 218, P, 1), { tone: "mid" }) +
    Dots(PEG_HOLE_DOTS, { size: 0.95, tone: "hi" }),
  bevel: 0.3,
  name: "pegclip.plate",
  mat: "black",
  ...PEG_OWNER,
});
axisCylAt("pegclip", [0, 37, 158], [0, 1, 0], 0, 3.8, 3.8, { crease: "mid" }, {
  extra: Ln(G.circleOf(G.frameAlong([0, 37, 158], [0, 1, 0]), 3.8, 1.8, P, 12), { tone: "faint" }),
  steps: 20,
  bevel: 0.2,
  name: "pegclip.screw",
  mat: "silver",
  ...PEG_OWNER,
});

// =========================================================================
// 05 · BRACKET: Twin 3 mm Stamped Blades, Bayonet Hooks, Gussets & Spreader (13 parts)
// =========================================================================
const BRK_OWNER = { owner: "bracket.assy" };
const BLADE_YS = [
  [-12.5, -9.5],
  [9.5, 12.5],
];
const BRACE_F = { o: [0, 0, 0], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };

for (const [y0, y1] of BLADE_YS) {
  const sideY = y0;
  const bladeName = y0 < 0 ? "L" : "R";
  // Vertical engagement heel directly in front of pillar +X slots
  boxAt("bracket", { x: 20, y: sideY, w: 6, d: 3, r: 0.2 }, 78, 98, { crease: "hi" }, {
    bevel: 0.2,
    steps: 1,
    name: `bracket.heel${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
  // Two stepped bayonet locking hooks resting inside slot bays on top of rung 84 & rung 124
  boxAt("bracket", { x: 15.6, y: sideY, w: 4.4, d: 3, r: 0.15 }, 84.05, 22, { crease: "hi" }, {
    bevel: 0.15,
    steps: 1,
    name: `bracket.hookB${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
  boxAt("bracket", { x: 15.6, y: sideY, w: 4.4, d: 3, r: 0.15 }, 124.05, 22, { crease: "hi" }, {
    bevel: 0.15,
    steps: 1,
    name: `bracket.hookT${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
  // Horizontal cantilevered support arm (split at central spreader x = 88..98 for clean depth ordering)
  boxAt("bracket", { x: 26, y: sideY, w: 62, d: 3, r: 0.2 }, 166, 10, { crease: "hi" }, {
    bevel: 0.2,
    steps: 1,
    name: `bracket.armBack${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
  boxAt("bracket", { x: 98, y: sideY, w: 76, d: 3, r: 0.25 }, 166, 10, { crease: "hi" }, {
    bevel: 0.2,
    steps: 1,
    name: `bracket.armFront${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
  // Diagonal stiffening gusset truss blade (strictly non-crossing convex trapezoid)
  prismAt("bracket", BRACE_F, [[26, 100], [26, 114], [116, 166], [134, 166]], y0, y1, [74, (y0 + y1) / 2, 134], { crease: "hi" }, {
    name: `bracket.brace${bladeName}`,
    mat: "black",
    ...BRK_OWNER,
  });
}

// Central box cross-spreader between left & right arms
boxAt("bracket", { x: 88, y: -9.5, w: 10, d: 19, r: 0.3 }, 158, 10, { crease: "hi" }, {
  bevel: 0.25,
  steps: 1,
  name: "bracket.spreader",
  mat: "black",
  ...BRK_OWNER,
});
// Continuous spreader segments inline with left/right arms at x = 88..98
for (const [y0] of BLADE_YS) {
  const bName = y0 < 0 ? "L" : "R";
  boxAt("bracket", { x: 88, y: y0, w: 10, d: 3, r: 0.2 }, 166, 10, { crease: "hi" }, {
    bevel: 0.2,
    steps: 1,
    name: `bracket.armMid${bName}`,
    mat: "black",
    ...BRK_OWNER,
  });
}

// 4 horizontal mounting ears extending cleanly out to y = ±27 so M6 bolts & EPDM rings clear blade faces
const EAR_SPECS = [
  { x: 44, y: -27, w: 18, d: 14.5, cx: 53, cy: -20.2 },
  { x: 128, y: -27, w: 18, d: 14.5, cx: 137, cy: -20.2 },
  { x: 44, y: 12.5, w: 18, d: 14.5, cx: 53, cy: 20.2 },
  { x: 128, y: 12.5, w: 18, d: 14.5, cx: 137, cy: 20.2 },
];
for (const ear of EAR_SPECS) {
  boxAt("bracket", { x: ear.x, y: ear.y, w: ear.w, d: ear.d, r: 1.4 }, 172, 4, { crease: "hi" }, {
    extra: Ln(k.planOutline({ x: ear.x + 3.2, y: ear.y + 3.2, w: ear.w - 6.4, d: ear.d - 6.4, r: 0.8 }, 176, P, 2), { tone: "mid" }),
    bevel: 0.2,
    steps: 2,
    name: "bracket.ear",
    mat: "black",
    ...BRK_OWNER,
  });
}

// =========================================================================
// 06 · CAMLOCK: Anti-Lift Keeper Wedge, Eccentric Brass Shaft & Thumb Dial (4 parts)
// =========================================================================
const CAM_OWNER = { owner: "camlock.assy" };
boxAt("camlock", { x: 20.1, y: -7.2, w: 13.9, d: 14.4, r: 0.8 }, 84, 18, { crease: "hi" }, {
  bevel: 0.3,
  steps: 2,
  name: "camlock.wedge",
  mat: "black",
  ...CAM_OWNER,
});
axisCylAt("camlock", [34, 0, 93], [1, 0, 0], 0, 8, 5, { crease: "mid" }, {
  steps: 24,
  bevel: 0.2,
  name: "camlock.shaft",
  mat: "brass",
  ...CAM_OWNER,
});
const DIAL_F = G.frameAlong([42, 0, 93], [1, 0, 0]);
axisCylAt("camlock", [42, 0, 93], [1, 0, 0], 0, 10, 11.5, { crease: "hi" }, {
  extra: Ln(G.ribsOf(DIAL_F, 1.0, 9.0, 11.5, 18, P, { seams: true }) + G.circleOf(DIAL_F, 10, 7.2, P, 20), { tone: "mid" }),
  steps: 32,
  bevel: 0.35,
  name: "camlock.dial",
  mat: "black",
  ...CAM_OWNER,
});
axisCylAt("camlock", [52, 0, 93], [1, 0, 0], 0, 1.8, 3.6, { crease: "mid" }, {
  steps: 18,
  bevel: 0.2,
  name: "camlock.cap",
  mat: "brass",
  ...CAM_OWNER,
});

// =========================================================================
// 07 · FASTENERS: 4× M6 Socket Cap Screws & Split Lock Washers (8 parts)
// =========================================================================
for (let i = 0; i < EAR_SPECS.length; i++) {
  const { cx, cy } = EAR_SPECS[i];
  const fOwner = { owner: `fastener.${i}` };
  cylAt("fasteners", cx, cy, 6.2, 170.5, 1.5, { crease: "mid" }, {
    steps: 24,
    bevel: 0.15,
    name: "fasteners.washer",
    mat: "silver",
    ...fOwner,
  });
  cylAt("fasteners", cx, cy, 4.9, 164, 6.5, { crease: "hi" }, {
    extra: Ln(k.sideSeam({ x: cx - 4.9, y: cy - 4.9, w: 9.8, d: 9.8, r: 4.9 }, 166.5, P, 3), { tone: "mid" }),
    steps: 24,
    bevel: 0.3,
    name: "fasteners.bolt",
    mat: "black",
    ...fOwner,
  });
}

// =========================================================================
// 08 · INSERTS: 4× EPDM Acoustic Rings & C360 Knurled Brass Inserts (8 parts)
// =========================================================================
for (let i = 0; i < EAR_SPECS.length; i++) {
  const { cx, cy } = EAR_SPECS[i];
  const iOwner = { owner: `insert.${i}` };
  const insF = G.frameAlong([cx, cy, 0], [0, 0, 1]);
  cylAt("inserts", cx, cy, 7.2, 176.0, 1.15, { crease: "mid" }, {
    steps: 24,
    bevel: 0.15,
    name: "inserts.pad",
    mat: "forest",
    ...iOwner,
  });
  cylAt("inserts", cx, cy, 4.6, 177.15, 1.35, { crease: "mid" }, {
    extra: Ln(k.ring(cx, cy, 2.2, 178.5, P, 14) + G.ribsOf(insF, 177.2, 178.4, 4.6, 12, P), { tone: "lo" }),
    steps: 24,
    bevel: 0.15,
    name: "inserts.collar",
    mat: "brass",
    ...iOwner,
  });
}

// =========================================================================
// 09 · SHELF: 26 mm 13-Ply Birch Marine Plywood Architectural Cutaway (2 parts)
// =========================================================================
const SHF_OWNER = { owner: "shelf.assy" };
// Underside central alignment spine cleat bridging the dual arm gap
boxAt("shelf", { x: 34, y: -9, w: 120, d: 18, r: 0.6 }, 176.5, 2.0, { crease: "mid" }, {
  bevel: 0.2,
  name: "shelf.cleat",
  mat: "black",
  ...SHF_OWNER,
});

// Main 26 mm 13-ply cutaway panel with laminated edge seam lines + recessed cable collar bevel
const PLY_SEAMS = [182.5, 186.5, 190.5, 194.5, 198.5, 202.5].map((z) => k.sideSeam(SHELF_PLAN, z, P, 3)).join("");
const SHELF_EXTRA =
  Ln(PLY_SEAMS, { tone: "faint" }) +
  Ln(k.planOutline(k.insetPlan(SHELF_PLAN, 3), SHELF_Z1, P, 2), { tone: "lo" }) +
  Ln(k.ring(136, -12, 20.5, SHELF_Z1, P, 28), { tone: "lo" }) +
  k.faceTextSvg(k.topMatrix([54, 44], SHELF_Z1, P, "x"), "RENDLY · 26MM CORE", { size: 4.3, tone: "mid" });

boxAt("shelf", SHELF_PLAN, SHELF_Z0, SHELF_Z1 - SHELF_Z0, { crease: "mid" }, {
  extra: SHELF_EXTRA,
  bevel: 0.6,
  steps: 4,
  name: "shelf.panel",
  mat: "birch",
  ...SHF_OWNER,
});

// =========================================================================
// 10 · GROMMET: Machined Aluminum Cable Pass-Through Bezel (3 parts)
// =========================================================================
const GRM_OWNER = { owner: "grommet.assy" };
cylAt("grommet", 136, -12, 18, 204.5, 2.8, { crease: "mid" }, {
  extra: Ln(k.ring(136, -12, 14.2, 207.3, P, 24), { tone: "lo" }),
  steps: 36,
  bevel: 0.35,
  name: "grommet.ring",
  mat: "silver",
  ...GRM_OWNER,
});
cylAt("grommet", 136, -12, 12.2, 207.3, 2.6, { crease: "hi" }, {
  steps: 32,
  bevel: 0.25,
  name: "grommet.collar",
  mat: "black",
  ...GRM_OWNER,
});
cylAt("grommet", 136, -12, 9.2, 209.9, 1.8, { crease: "mid" }, {
  extra: Ln(k.lineOnTop([131, -12], [141, -12], 211.7, P) + k.ring(136, -12, 7.2, 211.7, P, 20), { tone: "faint", free: true }),
  steps: 28,
  bevel: 0.2,
  name: "grommet.cap",
  mat: "forest",
  ...GRM_OWNER,
});

// =========================================================================
// Settle back-to-front depth keys & render HTML
// =========================================================================
A.settle(R, P);
items.sort((a, b) => a.key - b.key);

const groups = items.map((item, index) => {
  const [mx, my, mz] = item.move;
  const matAttr = item.mat ? ` data-mat="${item.mat}"` : "";
  return `<g class="it" data-piece="${item.piece}"${matAttr}${item.ride !== item.piece ? ` data-ride="${item.ride}"` : ""} data-k="${item.key.toFixed(2)}" data-m="${mx.toFixed(1)},${my.toFixed(1)},${mz.toFixed(1)}" data-i="${index}">${item.svg}</g>`;
});

const LABEL =
  "Exploded isometric architectural drawing of the Rendly 606 slotted aluminum ladder-post and cantilevered 13-ply birch shelf joint: cast M10 anchor foot, 40 by 50 millimeter slotted aluminum pillar, CNC top cap, side T-slot magnetic steel pegboard mount, twin 3 millimeter bracket blades with bayonet hooks, knurled cam-lock anti-lift dial, M6 socket screws and brass shelf inserts, 26 millimeter birch marine plywood cutaway, and flush aluminum cable grommet.";

const svg = k.figureSvg({ width: W, height: H, label: LABEL, body: groups, className: "rn-front" });

const unit = (vector) => {
  const o = at([0, 0, 0]);
  const p = at(vector);
  return [p[0] - o[0], p[1] - o[1]];
};

const DATA = {
  V: G.viewOf(P),
  EX: unit([1, 0, 0]),
  EY: unit([0, 1, 0]),
  EZ: unit([0, 0, 1]),
  pieces: Object.fromEntries(Object.entries(PIECES).map(([id, piece]) => [id, { name: piece.name, say: piece.say }])),
  stagger: STAGGER,
  spring: SPRING,
  order: ORDER,
  totalParts: items.length,
};

const ROOF_LOGO = `<svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 10.5 12 3l10 7.5"/><path d="M6 10v7h12v-7"/><path d="M12 10v7"/></svg>`;

const TOPBAR = `
<div class="rn-topbar">
  <div class="rn-brand">${ROOF_LOGO}<span>rendly</span><span class="rn-submeta">Modular Space Sandbox · Structural Joint Spec</span></div>
  <div class="rn-finish-bar" role="group" aria-label="Material Finish Pairing">
    <button type="button" class="rn-finish-btn" data-finish-btn="birch-silver" aria-pressed="true">
      <span class="rn-swatch"><i style="background:#D4C1A5"></i><i style="background:#C9CDD1"></i></span>
      Birch + Silver
    </button>
    <button type="button" class="rn-finish-btn" data-finish-btn="walnut-black" aria-pressed="false">
      <span class="rn-swatch"><i style="background:#805536"></i><i style="background:#282A27"></i></span>
      Walnut + Black
    </button>
  </div>
</div>`;

const CORNERS = `<div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig">Fig 01 · ISO ${AZIMUTH}°/${ELEVATION}°</span><span class="iso-plate-corner" data-corner="title">606 Ladder-Post &amp; Shelf Joint</span><span class="iso-plate-corner" data-corner="readout" data-readout></span></div>`;

const CONTROLS = `<div class="rn-controls"><button type="button" class="rn-btn" data-explode aria-pressed="false"><span class="rn-dot" aria-hidden="true"></span><span data-explode-label>Explode</span></button><span class="rn-hint">Hover joint or press Space / ← →</span><span class="rn-live" aria-live="polite" data-live></span></div>`;

const STAGE = `<div class="rn-stage" tabindex="0" role="slider" aria-label="Rendly 606 modular ladder-post and birch shelf joint. Hover or press Space to explode, arrow keys to inspect each assembly." aria-valuemin="0" aria-valuemax="${ORDER.length}" aria-valuenow="0" aria-valuetext="Assembled · 40×50 mm · ${items.length} parts">${svg}</div>`;

const PARTS = ORDER.map((id, i) => `<button type="button" class="rn-part" data-part="${id}"><span class="rn-num">${String(i + 1).padStart(2, "0")}</span>${PIECES[id].name}</button>`).join("");

const ROWS = ORDER.map(
  (id, i) => `<tr data-spec-row="${id}">
    <td><span class="rn-num">${String(i + 1).padStart(2, "0")}</span> ${PIECES[id].name}</td>
    <td><span class="rn-sku-tag">${PIECES[id].sku}</span></td>
    <td>${PIECES[id].spec}</td>
    <td>${PIECES[id].mat}<br><span style="color:#77766F;font-size:10.5px">${PIECES[id].params}</span></td>
    <td class="num">${PIECES[id].priceUsd}</td>
  </tr>`,
).join("");

const SPEC_CARD = `
<div class="rn-spec-card">
  <div class="rn-spec-head">
    <span class="rn-spec-title">Millimeter Hardware Parts List &amp; Quantified Rendering Spec (${items.length} Solids)</span>
    <span class="rn-spec-quant">Ortho FOV 0° · Spring k=72 c=14.8 stagger=0.042s · Ease cubic-bezier(0.32, 0.72, 0, 1)</span>
  </div>
  <table class="rn-table">
    <thead><tr><th>Assembly</th><th>Catalog SKU</th><th>Dimensions (mm)</th><th>Material &amp; PBR Parameters</th><th class="num">Unit USD</th></tr></thead>
    <tbody>${ROWS}</tbody>
  </table>
</div>`;

const CAPTION = `<p class="rn-caption">Twin 3.0 mm stamped SPCC brackets lock via dual bayonet hooks into the 6063-T5 aluminum ladder channels at 40 mm vertical pitch. A lower eccentric brass cam-lock wedge clamps upward lift against the center post web while 4× Grade 12.9 M6 screws clamp the 26 mm 13-ply Finnish birch shelf through EPDM acoustic isolation rings and C360 brass thread sleeves.</p>`;

const FIGURE = `<figure class="iso-figure rn" data-finish="birch-silver">${TOPBAR}<div class="iso-plate">${CORNERS}${STAGE}${CONTROLS}</div><figcaption class="iso-legend"><span class="rn-parts">${PARTS}</span>${CAPTION}${SPEC_CARD}</figcaption></figure>`;

const CSS = readFileSync(join(HERE, "rendly.css"), "utf8");
const LIVE = readFileSync(join(HERE, "live.js"), "utf8").replace("__DATA__", JSON.stringify(DATA));

const html = k.pageHtml({
  title: "Rendly Studio — 606 Modular Ladder-Post & Shelf Joint Anatomy",
  theme: "light",
  body: `<style>${CSS}</style>${FIGURE}`,
  script: LIVE,
  width: 1020,
});

const outFile = join(HERE, "rendly-ladder-joint.html");
writeFileSync(outFile, html);
console.log("wrote", "rendly-ladder-joint.html", `${(html.length / 1024).toFixed(0)} KB`, `${items.length} items`);

A.auditOrExit(R, P);
