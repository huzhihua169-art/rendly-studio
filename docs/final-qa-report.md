# Rendly Studio — Final QA Report (Phases 0–6 Complete)

**Build Target:** `f:\hzh\rendly-studio` (`Warm Architectural Studio` · P1 Visual Target + P2 Brand Identity)  
**Verified Production Servers:** `http://localhost:3000` & `http://localhost:3100` (`next start` production bundle)  
**Build Checks:** `npx tsc --noEmit`, `npm run lint`, and `npm run build` all exited with code `0` after final edit.

---

## 1. Multi-Viewport Layout & Overflow Verification

| Viewport | Dimensions | `scrollWidth <= innerWidth` | Stage / Canvas Bounds | Console / Page Errors | Notes |
|---|---|---|---|---|---|
| Desktop Main | `1440×900` | Pass (`1440 <= 1440`) | `854×696` at `(272, 64)` | `0` / `0` | All 5 studio areas visible; proportions match P1 faithfully. Tested before & after final CSS tweak. |
| Laptop Compact | `1280×800` | Pass (`1280 <= 1280`) | `694×596` at `(272, 64)` | `0` / `0` | Single-row stage toolbar & bottom library fit without crowding. |
| Tablet Stacked | `768×1024` | Pass (`768 <= 768`) | `753×380` at `(0, 121.5)` | `0` / `0` | Collapses left rail cleanly into responsive top bar (`Switch to 2D`, `BOM`); stacks right panel smoothly below 3D stage. |
| Mobile Fallback | `390×844` | Pass (`390 <= 390`) | `375×380` at `(0, 138)` | `0` / `0` | Native horizontal scrollbars hidden via `.no-scrollbar` (verified after final edit); touch panning & stacked cards remain scrollable. |

---

## 2. Feature Verification Matrix (Phases 1–5)

| Area / Interaction | Verification Actions | Observed Outcome | Status |
|---|---|---|---|
| **Desk Configuration (`Width` / `Depth`)** | Tested `160/180/210/220` widths & `60/70/76/80` depths | 3D top & frame, W/H/D rulers, Left SVG footprint, 2D Elevation, and BOM dimensions update from Zustand single source of truth. Depth `60` triggers `Frame Clash (<65cm)`. | **Pass** |
| **Material Studio** | Inspected `Materials` panel (`Walnut`, `Birch`, `Oak`, `Matte Black`, `Brushed Aluminum`, backdrop presets) | PBR maps + per-wood roughness metadata (`Roughness 0.44 / 0.50 / 0.56`) update 3D wood grain and metal legs immediately with proper material disposal on unmount. | **Pass** |
| **Contextual Inspector (Hybrid Option C)** | Selected `RND-PLT-MINI`, `RND-BOX-ORG`, `RND-FRM-DUAL`, desktop items, and toggled Depth `60` | Verified all 3 compatibility badges (`Confirmed`, `Unconfirmed`, `Incompatible`), Name/SKU/Dimensions/Position/Quantity/Connection/Installation/1688 Provenance fields, auto scroll-to-top, and `Done` close button. | **Pass** |
| **Smart Snap Drag-and-Drop** | Dragged `RND-PEG-8040` onto Bay 1 (`60cm`) & `RND-TRY-01` onto center desktop | Illuminates desktop alignment grid & 3D preview box while dragging; Bay 1 pegboard drop shows `"Incompatible · Bay 1 (60cm)"` and blocks placement with toast `"Blocked: 80×40cm pegboard exceeds Bay 1 (60cm) span."`; desktop drop snaps cleanly and opens Inspector. | **Pass** |
| **Exploded View** | Clicked `Explode` (`Toggle exploded view`) in stage control bar and toggled off | Displays `"Exploded View · Assembly separation (illustrative)"` chip; smoothly separates desktop surface (`+Y`), legs (`±X`), crossbeam (`-Z`), shelf brackets, shelves, cabinets, pegboard & desktop items. | **Pass** |
| **Motion & Reduced Motion** | Tested panel expand/collapse, camera transitions (`3/4 View / Front / Top / Reset`), hover/selection & `.no-scrollbar` | Consistent transitions (`180–320ms` UI, ~400ms damped 3D camera); `prefers-reduced-motion` bypasses continuous lerp loops & zeroes CSS animation durations. | **Pass** |
| **2D Elevation View** | Toggled `Switch to 2D` and back via `Switch to 3D` | Renders synchronized `210×76cm Desk · 60cm + 80cm + 60cm Wall Bays` CAD elevation. | **Pass** |
| **BOM & Persistence** | Opened `BOM`, verified 1688 badges & `导出/导入配置 JSON`; reloaded page after `180×70 Walnut` edit | Per-row 1688 observed/pending badges & `设计参考估算价 (USD · 含待核价模块)` visible; `localStorage` (`rendly-studio-config-v1`) restored state across reload. | **Pass** |
| **Supply Routing & Export Modal** | Checked `Supply` tab (`铝创家居` + `极简汇家居`, `+13 辅料`) & clicked `Export` | Poster sheet opens cleanly without 3D `<Html>` label bleedthrough and closes via close button. | **Pass** |

---

## 3. Truthful Implementation Status: Genuinely Implemented vs. Simulated / Rule-Driven

### Genuinely Implemented (Code & Verified Catalog Data)
- **Zustand Single-Source Configuration & Local Persistence**: Width, depth, wood/metal finishes, wall bay track structure, wall modules, placed items, camera mode, and exploded state derive from `store/useDeskStore.ts` backed by browser `localStorage` and JSON export/import.
- **21-SKU Catalog Provenance (`data/catalog.json`)**: Every component stems strictly from verified catalog SKUs mapped to 1688 trace metadata (`collected_data/采购清单总表` / `采集情况报告.md`), clearly separating observed 1688 detail/promo CNY prices from pending quotes (`待核实明细价`).
- **Parametric 3D Procedural Studio Engine (`Three.js` / `R3F`)**: Live width/depth scaling, instanced pegboard perforations & slotted pillar holes, interactive cabinet drawers/sliding frosted doors, procedural PBR textures, dynamic W/H/D dimension projection, Smart Snap 3D collision/span bounding checks, and animated structural Exploded View.
- **Deterministic Compatibility Engine (`lib/compatibility.ts`)**: Geometric bounds, monitor clearance checks, pegboard-to-bay width checks, pegboard accessory dependency checks, shallow-depth frame foot clearance checks (`< 65cm`), and factory provenance status checks.

### Simulated / Design-Reference Placeholders (Honestly Disclosed)
- **USD Pricing (`Est. $USD`)**: USD retail reference estimates in BOM and bottom cards are planning estimates alongside partial 1688 CNY observations (not live e-commerce checkout prices; 12 SKUs remain `pending_detail` pending authenticated full-SKU detail scrape).
- **"AI Spatial Solver" (`AiSolverPanel.tsx` & `lib/supply-chain.ts`)**: Deterministic rule-based spatial layout & 1688 bundle optimizer (filters pre-defined modular combinations by desk span and room priority rules), not a live external LLM/vision inference API.
- **Room Photo Upload Wall Sampling**: Client-side image sampling (`processRoomPhoto`) extracts average wall hex color and applies the photo texture as a studio back-wall backdrop; it does not perform 3D room depth reconstruction or perspective matching.
- **Compatibility Hardware Confirmation**: Cross-factory (`铝创家居` tracks vs `极简汇家居` pegboards/hooks) mounting tolerances and custom depths (`60/70/80cm`) are intentionally flagged `Unconfirmed` pending physical prototype verification.

---

## 4. Remaining Limitations & Known Edge Cases

1. **Authenticated 1688 Detail Pricing**: Several SPU listings in `极简汇家居` and `铝创家居` require signed-in multi-SKU variant selection to fetch exact length/thickness wholesale quotes (`待核实明细价`).
2. **Poster Modal Keyboard Dismissal**: Clicking the modal close button works cleanly; `Escape` key shortcut is not currently bound on `PosterModal` or `BomDrawer`.
3. **Drag-and-Drop Scope**: Pointer drag-from-library to 3D stage calculates placement cleanly onto wall bays or the desktop surface plane; fine free-hand 3D dragging of an *already placed* object inside the canvas uses Contextual Inspector nudge controls (`-10cm / +10cm`, `Fwd / Back`, `+8cm / -8cm`) rather than direct mesh gizmo handles.
4. **3D First-Frame Paint on Throttled Mobile Load**: Immediately after full page reload (`networkidle`) at `390×844`, WebGL scene initialization can lag ~0.5–1.0s behind HTML shell hydration before showing the rendered furniture.

---

## 5. Verification Screenshots Captured (Copied to Preview Artifact Directory)

- Desktop Hero (`1440×900`): `qa-08-desktop-final.png` / `qa-01-desktop-hero.png`
- Exploded View (`1440×900`): `qa-02-exploded-view.png`
- Smart Snap Rejection State (`1440×900`): `qa-03-smart-snap-reject.png`
- Poster Export Modal (`1440×900`): `qa-04-poster-export.png`
- Laptop (`1280×800`): `qa-05-laptop-1280.png`
- Tablet (`768×1024`): `qa-06-tablet-768.png`
- Mobile (`390×844`, post `.no-scrollbar` fix): `qa-07-mobile-390.png`
