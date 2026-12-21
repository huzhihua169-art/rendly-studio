# Rendly Studio — Phase 0 Component & Architecture Map

- **Baseline Commit**: `709ea2bdd33f199ea5dc8fb03dd07b6e12577e83`
- **Framework**: Next.js `16.4.6` (App Router + Turbopack, `cacheComponents: true`) / React `19.3.0` / TypeScript `5` / Tailwind CSS `4.3.3`
- **3D Engine**: `three@0.187.0` + `@react-three/fiber@9.8.2` + `@react-three/drei@10.7.9`
- **State**: `zustand@5.1.0` (single store, non-persisted)

---

## 1. Runtime Architecture Diagram

```mermaid
flowchart TB
  Page["app/page.tsx (HomePage)"]
  Page --> Workspace["components/StudioWorkspace.tsx"]
  Page --> BomDrawer["components/BomDrawer.tsx"]
  Page --> PosterModal["components/PosterModal.tsx"]

  Workspace -->|dynamic ssr:false| Canvas["components/studio3d/StudioCanvas.tsx"]
  Workspace --> AiPanel["components/AiSolverPanel.tsx"]
  Workspace --> SupplyPanel["components/SupplyTracePanel.tsx"]

  Canvas --> Mats["MaterialsContext.tsx (MaterialsProvider)"]
  Canvas --> Backdrop["RoomBackdrop3D"]
  Canvas --> Desk3D["DeskAndWallModules3D.tsx"]
  Canvas --> Rig["CameraRig / SnapshotCapturer / CadRulerProjector"]

  Store["store/useDeskStore.ts (Zustand)"] <--> Workspace
  Store <--> Desk3D
  Store <--> Canvas
  Store <--> AiPanel
  Store <--> SupplyPanel
  Store <--> BomDrawer
  Store <--> PosterModal

  Catalog["data/catalog.json (21 SKUs)"] --> LibCat["lib/catalog.ts"]
  LibCat --> Store
  LibCat --> BomDrawer
  LibCat --> PosterModal
  SupplyLib["lib/supply-chain.ts"] --> AiPanel
  SupplyLib --> SupplyPanel
  SnapLib["lib/snapping.ts"] --> Store
  TexLib["lib/pbrTextures.ts"] --> Mats
  TexLib --> Canvas
```

---

## 2. File & Component Inventory

### A. App Entry & Global Styling

| File | Exports / Role | Status | Key Dependencies |
|---|---|---|---|
| [app/layout.tsx](file:///f:/hzh/rendly-studio/app/layout.tsx) | `RootLayout`, `metadata` | Active | Loads `Playfair_Display`, `Caveat`, `Inter`, `Noto_Sans_SC` via `next/font/google` |
| [app/globals.css](file:///f:/hzh/rendly-studio/app/globals.css) | CSS Variables, `.paper-grain`, `.card-paper`, `.editorial-scroll`, `prefers-reduced-motion` | Active | Tailwind v4 `@theme inline` |
| [app/page.tsx](file:///f:/hzh/rendly-studio/app/page.tsx) | `HomePage` | Active | Mounts `StudioWorkspace`, `BomDrawer`, `PosterModal` |

### B. Active Workspace & Feature Panels

| File | Exports / Symbols | Lines | Connected Store / Libs | Role |
|---|---|---|---|---|
| [StudioWorkspace.tsx](file:///f:/hzh/rendly-studio/components/StudioWorkspace.tsx) | `StudioWorkspace` | 854 | `useDeskStore`, `computeBomSummary`, `catalogData`, `AiSolverPanel`, `SupplyTracePanel`, dynamic `StudioCanvas` | Floating top header (`build / ai_design / supply_trace`), bottom-left camera/room switcher, right collapsible `324px` inspector (`01 桌面跨度与材质`, `02 墙面轨道`, `03 桌面配件`) |
| [AiSolverPanel.tsx](file:///f:/hzh/rendly-studio/components/AiSolverPanel.tsx) | `AiSolverPanel` | 157 | `solveAiRoomRecommendations`, `processRoomPhoto`, `useDeskStore` | Wall width slider (`120–260cm`), 3 scenario buttons, room photo color sampler, applies preset `AiRecommendationOption` |
| [SupplyTracePanel.tsx](file:///f:/hzh/rendly-studio/components/SupplyTracePanel.tsx) | `SupplyTracePanel` | 220 | `computeSupplyChainTrace`, `useDeskStore` | Cross-factory split between 铝创家居(泉州) & 极简汇家居(佛山), auto accessory calculation, anomaly flags, bilingual installation steps |
| [BomDrawer.tsx](file:///f:/hzh/rendly-studio/components/BomDrawer.tsx) | `BomDrawer` | 234 | `computeBomSummary`, `catalogItemsBySku`, `getVariant`, `ProductIllustration`, `useDeskStore` | Slide-over BOM summary drawer; supports +/- quantity for desktop items & opens `PosterModal` or `supply_trace` |
| [PosterModal.tsx](file:///f:/hzh/rendly-studio/components/PosterModal.tsx) | `PosterModal` | 345 | `html-to-image` (`toPng`), `computeBomSummary`, `ProductIllustration`, `useDeskStore` | Editorial moodboard poster preview embedding WebGL `posterSnapshotDataUrl` + swatch cards + PNG export |
| [ProductIllustration.tsx](file:///f:/hzh/rendly-studio/components/ProductIllustration.tsx) | `ProductIllustration` | ~650 | `CatalogItem`, `ProductVariant` | Hand-crafted inline SVG component thumbnails across all 15 `CategoryId`s & wood/metal swatches |

### C. 3D Rendering Engine (`components/studio3d/`)

| File | Exports / Components | Lines | Role & Scene Graph |
|---|---|---|---|
| [StudioCanvas.tsx](file:///f:/hzh/rendly-studio/components/studio3d/StudioCanvas.tsx) | `StudioCanvas`, `CameraRig`, `SnapshotCapturer`, `RoomBackdrop3D`, `CadRulerProjector`, `projectBadge` | 435 | R3F `<Canvas>` (`ACESFilmicToneMapping`, `dpr [1,2]`, `preserveDrawingBuffer:true`), offline procedural `<Environment><Lightformer>`, key `<directionalLight>` (`2048×2048` shadow map) + `<ContactShadows>`, `<OrbitControls>`, and 2D screen-projected CAD ruler labels (`z-10`) |
| [MaterialsContext.tsx](file:///f:/hzh/rendly-studio/components/studio3d/MaterialsContext.tsx) | `MaterialsProvider`, `useStudioMaterials` | 184 | Builds memoized PBR material sets (`woodFace`, horizontal `woodMultiBox`, vertical side-grain `woodVerticalPanelBox`, `matteBlack`, `brushedSilver`, `warmWhite`, `frostedGlass`, `brass`, terracotta/leather/speaker/book materials) |
| [DeskAndWallModules3D.tsx](file:///f:/hzh/rendly-studio/components/studio3d/DeskAndWallModules3D.tsx) | `DeskAssembly3D`, `WallTrackSystem3D`, `DesktopItems3D`, `CadRulers3D`, `computeCadAnchors` | 1111 | Parametric desk top (`lerp` width animation), steel frame & brass leveling feet, wall tracks (`SlottedPillar3D` / tension pillars), wall modules (`shelf`, `drawer_cabinet` with slide open animation, `glass_cabinet` with sliding door animation, `pegboard`), desktop props (monitor, 120cm riser, warm architect lamp with point light, Marshall speaker, tray, plant, headphone hook, magnetic box), and 3D `<Line>` CAD rules |

### D. State, Data, Geometry & Texture Modules

| File | Purpose | Key Facts Observed |
|---|---|---|
| [data/catalog.json](file:///f:/hzh/rendly-studio/data/catalog.json) | Single SKU catalog (`21` items, `3` roomPresets) | Covers `RND-TOP-160/180/210/220`, `RND-FRM-DUAL`, `RND-PIL-SLIM`, `RND-SHF-60/80/100`, `RND-DRW-80`, `RND-CAB-80`, `RND-PEG-8040`, `RND-HOK-01`, `RND-HK-SMALL`, `RND-BOX-ORG`, `RND-PLT-MINI`, `RND-TRY-01`, `RND-RSR-120`, `RND-OWN-MONITOR`, `RND-LMP-WARM`, `RND-OWN-MARSHALL` |
| [types/catalog.ts](file:///f:/hzh/rendly-studio/types/catalog.ts) | Domain types | `CategoryId`, `DockTabId`, `SnapBehavior`, `SupplierProvenance`, `CatalogItem`, `RoomPreset` |
| [lib/catalog.ts](file:///f:/hzh/rendly-studio/lib/catalog.ts) | Catalog lookup & room image sampler | `catalogItemsBySku`, `DOCK_TABS`, `getVariant`, `getRoomPreset`, `processRoomPhoto` |
| [lib/pbrTextures.ts](file:///f:/hzh/rendly-studio/lib/pbrTextures.ts) | Procedural `<canvas>` PBR texture generator (zero network requests) | `getWoodTextures` (`walnut`, `birch`, `oak` + 13-ply birch edge map), `getMetalTextures` (`brushed`, `matte`), `getRoomTextures` (wood floor planks + plaster wall bump) |
| [lib/snapping.ts](file:///f:/hzh/rendly-studio/lib/snapping.ts) | Legacy 2D stage bounds, snap logic & smart 3D initial placement | `computeSnapPosition`, `getSmartClickPlacement` (used by `useDeskStore.quickAddPlacedItem`) |
| [lib/supply-chain.ts](file:///f:/hzh/rendly-studio/lib/supply-chain.ts) | Parametric recommendation & factory BOM routing | `solveAiRoomRecommendations`, `computeSupplyChainTrace` |
| [store/useDeskStore.ts](file:///f:/hzh/rendly-studio/store/useDeskStore.ts) | Central Zustand store (`useDeskStore`) & BOM aggregator (`computeBomSummary`) | Default hero state: `210cm` birch top + matte black frame, `3` bays (`60+80+60`), `120cm` wall track, `7` wall modules, `7` desktop/pegboard items. No persistence middleware. |

### E. Legacy Unmounted 2D Components (Currently Orphaned)

| File | Current Status | Notes |
|---|---|---|
| [RoomView.tsx](file:///f:/hzh/rendly-studio/components/RoomView.tsx) | Unused in `app/page.tsx` | GSAP-animated 2D room landing view (`sceneMode === "room"`) |
| [DeskStage.tsx](file:///f:/hzh/rendly-studio/components/DeskStage.tsx) | Unused in `app/page.tsx` | 2D draggable SVG elevation stage (`sceneMode === "desk"`) using `VisualDock` and `snapping.ts` |
| [VisualDock.tsx](file:///f:/hzh/rendly-studio/components/VisualDock.tsx) | Only imported by `DeskStage.tsx` | Horizontal 4-tab bottom product tray (`pillars_frames`, `shelves_boards`, `hooks_smalls`, `desk_devices`) — strong structural ancestor for P1's bottom component library |

---

## 3. Catalog → BOM → Supply Chain Connection

1. Every active configuration piece lives in `useDeskStore` (`deskLength`, `deskTopVariantId`, `deskFrameVariantId`, `wallBays`, `wallModules`, `placedItems`).
2. `computeBomSummary()` resolves `deskTop` (`RND-TOP-{160|180|210|220}`), `deskFrame` (`RND-FRM-DUAL`), wall pillars (`RND-PIL-SLIM` × `bays.length + 1`), grouped wall modules (`RND-SHF-60/80`, `RND-DRW-80`, `RND-CAB-80`, `RND-PEG-8040`), and grouped `placedItems`, returning `BomLineItem[]`, `totalPriceUsd`, and `totalPieces`.
3. `computeSupplyChainTrace()` translates the exact same state into `luchuangLines` (tracks, 60/80cm birch shelves/cabinets, auto-added 3mm carbon-steel bracket pairs, 120cm riser), `jijianhuiLines` (magnetic pegboard + auto-added JJ2432 screw sets/hooks), `customLines`, `anomalyWarnings`, and dynamic 1:1 `installSteps`.
4. **Known Disconnects to Resolve in Phases 1–3**:
   - `studioMode` only covers 3 tabs (`build`, `ai_design`, `supply_trace`), while `P1` Top Nav uses `Build | Design | Materials | Supply` + `Search` + `Export`.
   - `deskDepth` is not yet stored in `useDeskStore` (fixed `76cm` in 3D geometry).
   - `Exploded View` state does not exist yet in `useDeskStore`.
   - `Confirmed / Unconfirmed / Incompatible` supplier compatibility metadata does not yet exist on `CatalogItem` or `BomLineItem`.
