# Rendly Studio — Sequential Implementation Plan (Phases 0–6)

- **Target Direction**: Warm Architectural Studio (`P1` Composition + Part 1.3 Brand Identity)
- **Execution Rule**: One phase at a time; run build/lint, verify live behavior, capture screenshots, summarize, and await explicit user approval before starting the next phase.

---

## Governance Pre-Check (Before Phase 1 Edits)

- **Rule File Alignment**: Confirm updating [.agents/rules/rendly-design.md](file:///f:/hzh/rendly-studio/.agents/rules/rendly-design.md) visual section from `#F6F1E7 / Playfair Display / Caveat` to `P1 / Part 1.3` (`#EAE6DD`, `#F6F3EC`, `#34483A`, `Poppins` geometric sans + tabular numerals). Code/SKU/truthfulness rules remain locked.

---

## Phase 1 — Visual Foundation & Workspace Shell (`P1` 5-Area Structure)

**Goal**: Match `P1`'s architectural tokens, typography, and 5-zone desktop layout while keeping all current 3D/BOM/Supply functionality intact.

- **Tokens & Fonts**:
  - Add `Poppins` in [app/layout.tsx](file:///f:/hzh/rendly-studio/app/layout.tsx) alongside `Noto_Sans_SC` fallback; preserve clean tabular numeric styling.
  - Define Part 1.3 palette variables in [app/globals.css](file:///f:/hzh/rendly-studio/app/globals.css): `#EAE6DD` background, `#F6F3EC` card surface, `#E4DED2` secondary surface, `#34483A` brand green, `#71816E` secondary green, `#805536` walnut, `#D4C1A5` warm beige, `#C77D5B` terracotta accent, `#282A27` charcoal, `#77766F` muted ink, `#D8D2C7` subtle hairline borders.
- **Workspace Composition ([StudioWorkspace.tsx](file:///f:/hzh/rendly-studio/components/StudioWorkspace.tsx))**:
  1. **Top Navigation (~68px)**: Left `rendly · RENT-FRIENDLY HOME` architectural mark; center navigation `Build | Design | Materials | Supply` with crisp active underline; right `Search` toggle (filtering/jumping to real catalog SKUs), `Export` action (Poster / JSON / BOM), and compact BOM summary trigger.
  2. **Left Guidance Area (~20% desktop width)**: Warm open rail displaying `Rendly Studio` title, subtitle, `01 Plan your space / 02 Customize your setup / 03 Get your bill of materials`, synchronized mini 2D top-view architectural footprint SVG derived directly from `useDeskStore` (`deskLength`, `deskDepthCm`, `placedItems`, wall track span), and `Switch to 2D` toggle button (toggling a clean interactive 2D architectural elevation/top view synced with Zustand, zero fake state).
  3. **Central 3D Stage Shell (~58% desktop width)**: Framed cleanly between left guidance and right inspector without floating pill overlaps.
  4. **Right Configuration Panel Shell (~22% desktop width)**: Floating `#F6F3EC` card (`12px` radius, `1px` `#D8D2C7` border, soft subtle shadow).
  5. **Bottom Component Library Shell (~128px height)**: Always-visible horizontal bar on desktop (`All | Shelves | Desk Accessories | Storage | Lighting | Pegboard | Others`) reusing real [ProductIllustration.tsx](file:///f:/hzh/rendly-studio/components/ProductIllustration.tsx) thumbnails + `catalog.json` SKUs.
- **Acceptance**: Desktop composition clearly mirrors `P1`, zero horizontal page overflow, all existing `Build / Design / Materials / Supply / BOM / Export` workflows operational.

---

## Phase 2 — Central 3D Stage (`Photographic Architectural Studio`)

**Goal**: Elevate [StudioCanvas.tsx](file:///f:/hzh/rendly-studio/components/studio3d/StudioCanvas.tsx), [MaterialsContext.tsx](file:///f:/hzh/rendly-studio/components/studio3d/MaterialsContext.tsx), and [DeskAndWallModules3D.tsx](file:///f:/hzh/rendly-studio/components/studio3d/DeskAndWallModules3D.tsx) from "corner room demo" to an architectural studio product shoot matching `P1`.

- **Lighting & Studio Backdrop**:
  - Shift scene background & backdrop to `#EAE6DD` / `#F6F3EC` warm architectural plaster panels with subtle vertical seam lines (matching `P1` architectural wall paneling) and soft ground contact shadows.
  - Enhance key/fill `<Lightformer>` balance so walnut woodgrain, satin steel uprights, and matte surfaces read naturally without dark shadows or glossy plastic sheen.
- **Camera & Controls**:
  - Center the default hero pose slightly elevated front-facing three-quarter view so the entire desk + wall shelving unit sits cleanly centered in the middle stage (`58%` column) without right-panel cropping.
  - Provide smooth controls (`350–500ms`) for **Rotate**, **Zoom**, **Pan**, **Reset View**, **Front View**, and **Top View**, plus explicit on-canvas subtle controls.
- **Derived Dimensions & Optional Edit Grid**:
  - Add `deskDepthCm` (`60 | 70 | 80`, plus existing `76cm` default compatibility) to store & desk mesh so Overall **Width**, **Height**, and **Depth** dimension lines derive live from real Zustand state.
  - Default studio floor stays clean/photographic; render subtle alignment guide grid only during active editing/dragging.
- **Resource Hygiene**: Add explicit Three.js material/texture cleanup on context unmount.

---

## Phase 3 — Hybrid Right Panel, Truthful Pricing & Bottom Component Library

**Goal**: Implement `P1`'s Option C hybrid panel, honest supplier/compatibility transparency, and Zustand persistence.

- **Right Panel (Hybrid)**:
  - Collapsible sections: `Desk Configuration` (width/depth + note marking uncollected non-standard widths/depths), `Finish & Material` (walnut/birch/oak + metal finish + material thumbnail preview card), `Modules` (quick horizontal module preview strip), and primary CTA `View BOM` / `Review Configuration`.
  - When a 3D or library component is clicked, smoothly expand the contextual inspector displaying: name, `sku_id`, dimensions, material, X/Y/Z placement, mount/connection type, quantity, 1688 provenance & observed CNY price basis, and explicit **Compatibility Status badge** (`Confirmed` / `Unconfirmed` / `Incompatible`).
  - Rename `AiSolverPanel` framing honestly to parametric spatial rule solver + wall-color sampler.
  - Separate BOM pricing clearly into「Design Reference Estimate (USD)」vs「1688 Observed Factory Reference (CNY) & Pending Quote Items」.
- **Bottom Horizontal Library**:
  - Real `catalog.json` category mapping (`All | Shelves | Desk Accessories | Storage | Lighting | Pegboard | Others`), Search filter bar integration from Top Nav, hover subtle scale preview, click-to-add, active selection indicator, and optional pointer drag-into-stage placement.
- **Persistence**: Add Zustand `persist` (`localStorage`) + JSON export/import & named reset preset.

---

## Phase 4 — Signature Interactions (Incremental One-by-One)

Implement and verify strictly one feature at a time:
1. **Smart Snap**: Live semi-transparent ghost mesh preview while placing/moving desktop or wall bay items, highlighting valid slots in `#34483A` and structural rejections in `#C77D5B` based strictly on `snapBehavior`, `compatibleWith`, monitor clearance, and bay width rules.
2. **Live Dimensions Sync**: Real-time synchronization across 3D mesh geometry, overall W/H/D annotations, Left 2D top-view architectural diagram, Right panel readouts, and BOM/Supply SKU quantities.
3. **Material Studio**: Dedicated `Materials` top-nav view/inspector refining roughness/metalness texture scale and multi-part finish swatches cleanly.
4. **Contextual Properties**: Highlight outline/emissive indicator on selected 3D mesh + instant right inspector focus + obvious `Done / Deselect` exit (`Esc` + button + empty canvas click).
5. **Exploded View**: Smooth structural separation toggle separating desk top, frame, pillars, brackets (`3mm` 托片), pegboard, shelves, and cabinets to inspect assembly hardware honestly without asserting unverified cross-factory compatibility.

---

## Phase 5 — Motion & Visual Polish

- Standardize restrained, fluid transitions (`180–250ms` UI controls, `220–320ms` panel collapse, `250–400ms` material/color transitions, `350–500ms` camera transitions, immediate drag feedback).
- Honor `prefers-reduced-motion` across CSS and R3F camera/drawer lerps.
- Polish empty states, search-no-match states, loading skeleton, and subtle selection rings.

---

## Phase 6 — Cross-Viewport QA & Final Delivery

- Verify desktop (`1440×900`, `1280×800`), tablet (`1024×768`), and mobile fallback (`390×844`) with zero horizontal scroll overflow and zero console/build errors.
- Verify component add/remove, width/depth changes, material switching, camera Reset/Front/Top/Pan, 2D view sync, BOM & Supply Trace accuracy, PNG/JSON export, and page refresh state recovery.
- Produce `docs/final-qa-report.md` with real screenshots, verified vs simulated feature matrix, and explicit supplier/structural limitations.
