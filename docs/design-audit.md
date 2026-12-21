# Rendly Studio — Phase 0 Design & Technical Audit

- **Audit Date**: 2026-12-20
- **Baseline Commit / Checkpoint**: `709ea2bdd33f199ea5dc8fb03dd07b6e12577e83` (`checkpoint/phase-0-baseline` / tag `phase-0-baseline`)
- **Primary Visual Reference**: `P1`（用户上传的 Rendly Studio Workspace 参考图）
- **Brand Reference**: `P2`（注：本次对话仅随附了 `P1` 单张参考图；`P1` 左上角已展示 `rendly · RENT-FRIENDLY HOME` 屋顶徽标与品牌深绿/暖米白配色，其余 Brand Tokens 严格遵循规范 Part 1.3，待补充 `P2` 原图时再做像素级核对）

---

## 1. Visual Identity & Governance Alignment Audit

| 维度 | 当前仓库实现 (`globals.css` / `layout.tsx` / `StudioWorkspace.tsx`) | 目标规范 (`Warm Architectural Studio` / `P1`) | 差异与改造判断 |
|---|---|---|---|
| **主背景 / 画布** | `#F6F1E7`（暖米白纸纹 `.paper-grain`）+ 3D 舞台硬编码 `#EFE9DE` | `#EAE6DD`（主工作区背景）、`#F6F3EC`（浮动卡片）、`#E4DED2`（次级区域） | 需统一主色板 Token，去除厚重纸纹与过强磨砂玻璃 |
| **品牌强调色** | 深炭墨 `#24211E` + 胡桃 `#6E4B35` + 浅橡 `#C7A47C` | 品牌深绿 `#34483A`（主动作/选中态）、浅绿 `#71816E`、陶土 `#C77D5B`、炭黑 `#282A27` | 主交互控件从纯黑切为品牌深绿 `#34483A`，边框统一为低对比 `#D8D2C7` |
| **字体系统** | `Playfair Display`（衬线标题）+ `Caveat`（手写体）+ `Inter` + `Noto Sans SC` | `Poppins`（几何无衬线标题/正文）+ 清晰等宽/表格数字 (`tabular-nums`) | 需在 `app/layout.tsx` 引入 `Poppins` 并保留中文回退 `Noto Sans SC`，移除过度修饰的衬线/手写对比 |
| **圆角与层次** | 全屏 3D 舞台上漂浮胶囊按钮（`rounded-full`）与半透明深阴影抽屉 | 克制的直角/微圆角建筑面板（主面板 `10–14px`，小控件 `6–9px`），1px 细分割线与轻量自然阴影 | 从“浮层胶囊 HUD”转为“四象限 + 底部元件库”结构化设计工作台 |
| **规则文档冲突** | `.agents/rules/rendly-design.md` 仍写死 `#F6F1E7` / `Playfair Display` / `Caveat` | `P1` 明确要求 `#EAE6DD` / `#34483A` / `Poppins` | **Phase 1 前需用户确认**：按最新设计计划同步更新 `.agents/rules/rendly-design.md` 视觉章节 |

---

## 2. Layout & Spatial Composition Audit (`P1` vs Current)

当前 [StudioWorkspace.tsx](file:///f:/hzh/rendly-studio/components/StudioWorkspace.tsx) 为「全屏 Canvas + 漂浮顶栏 + 右侧固定抽屉 + 左下角胶囊栏」，与 `P1` 的桌面五区结构存在明显差距：

1. **顶部导航栏 (`Top Navigation`, ~64–72px)**
   - **现状**：居中三段药丸（`Build · 3D 定制` / `Design · AI 空间求解` / `Supply · 中国供应链`），右侧是 `标尺`、`暖灯`、`房间照`、`出海报`、`20 件 · $2,124`；缺少 `Materials` 入口与搜索功能，顶栏悬浮在 3D 区域上方且没有细底边分割线。
   - **目标**：左 `rendly` 标志、居中极简下划线工作流导航（`Build | Design | Materials | Supply`，仅映射真实可用视图，不造假页面）、右 `Search` 与 `Export` / `BOM` 入口。

2. **左侧引导区 (`Left Guidance Area`, ~19–21% 宽度)**
   - **现状**：**完全缺失**。
   - **目标**：温暖背景留白区，包含 `Rendly Studio` 大标题、副标题、三步引导（`01 Plan your space`、`02 Customize your setup`、`03 Get a complete bill of materials`）、与真实 Zustand 配置同步的**俯视 2D 简图预览**，以及可用的 **2D/3D 切换 (`Switch to 2D`)**（可真实复用/重构 [DeskStage.tsx](file:///f:/hzh/rendly-studio/components/DeskStage.tsx) 或新建与 `useDeskStore` 完全同源的 2D 平面/立面图）。

3. **中央 3D 舞台 (`Central 3D Stage`, ~56–60% 宽度)**
   - **现状**：[StudioCanvas.tsx](file:///f:/hzh/rendly-studio/components/studio3d/StudioCanvas.tsx) 渲染整面房间转角墙与斜角 3/4 视角，默认镜头偏向右移 (`xShift = 0.36`) 以避让右侧抽屉，且没有独立 `Pan`（当前 `OrbitControls` 默认开启右键平移但无显式 UI 按钮）、`Reset view` 或 `Top view` 机位；3D 尺寸仅标注桌面宽/轨道总宽/单侧梯柱高，缺整体深度 (`Depth`) 标注。
   - **目标**：暖灰白建筑感影棚 (`#EAE6DD` / `#F6F3EC`)、居中正前方略偏斜视角（类似 Vitsoe / Tylko 摄影棚实拍构图）、默认无网格、仅在拖拽或精调时显现淡基准线，整体 W / H / D 标注完全从真实配置派生。

4. **右侧配置面板 (`Right Configuration Panel` · Hybrid, ~21–24% 宽度)**
   - **现状**：始终平铺 `01 桌面跨度与材质`、`02 墙面轨道与安装方式`、`03 桌面与洞洞板配套件`，选中模块时仅插入简陋的上移/下移/颜色胶囊，缺少折叠分栏、深度选项、尺寸/材质/位置/安装方式/数量检查器，且缺少**兼容性诚实标注**。
   - **目标**：默认态轻量化呈现 `Desk Configuration`（含可展开尺寸、深度切换说明）、`Finish & Material`（实木色板+质感卡）、`Modules` 缩略选择器及真实动作按钮（`Review Configuration` / `View BOM`，不虚构 `Add to Cart` 结账页）；选中任一构件后展开上下文属性检查器并诚实展示 `Confirmed / Unconfirmed / Incompatible`。

5. **底部组件库 (`Bottom Component Library`, ~115–145px 高度)**
   - **现状**：[VisualDock.tsx](file:///f:/hzh/rendly-studio/components/VisualDock.tsx)（旧 2D 底部栏）已从 [page.tsx](file:///f:/hzh/rendly-studio/app/page.tsx) 卸载，当前 3D 界面只有右侧面板最底部的纯文字小按钮 (`120cm 增高架 +` 等)，导致桌面端浏览真实组件与缩略图极其不便。
   - **目标**：桌面端常驻横向组件库，分类 Tab 为 `All | Shelves | Desk Accessories | Storage | Lighting | Pegboard | Others`，展示 [ProductIllustration.tsx](file:///f:/hzh/rendly-studio/components/ProductIllustration.tsx) 或真实缩略图、名称、已核价标注（如有）与 SKU，点击直接加入或支持拖拽进舞台。

---

## 3. Data Truthfulness, Catalog & State Integrity Audit

通过核对 [catalog.json](file:///f:/hzh/rendly-studio/data/catalog.json)、[useDeskStore.ts](file:///f:/hzh/rendly-studio/store/useDeskStore.ts)、[supply-chain.ts](file:///f:/hzh/rendly-studio/lib/supply-chain.ts)、[AiSolverPanel.tsx](file:///f:/hzh/rendly-studio/components/AiSolverPanel.tsx)、[BomDrawer.tsx](file:///f:/hzh/rendly-studio/components/BomDrawer.tsx) 与 [采集情况报告.md](file:///f:/hzh/rendly-studio/采集情况报告.md)，发现以下必须诚实处理的问题：

1. **AI 能力表述失真**：`solveAiRoomRecommendations()` 为纯前端确定性几何公式；`processRoomPhoto()` 为 24×24 像素平均色采样 + 背景贴图，均未接入真实 LLM/视觉识别模型。改造中必须改名为基于规则的智能空间排布与墙色提取，严禁宣称“AI 识图建模”。
2. **尺寸规格与真实 SKU 边界（极重要）**：
   - 当前 [catalog.json](file:///f:/hzh/rendly-studio/data/catalog.json) 桌面仅定义了 `RND-TOP-160`、`RND-TOP-180`、`RND-TOP-210`、`RND-TOP-220` 四档宽度（其中 210/220 为 `rendly_base` 自定义占位，深度固定 `76cm`；160/180 来自铝创书桌板系 `listing_promo` 列表价）。
   - `P1` 示意图中展示 Width `120 / 140 / 160 / 180` 与 Depth `60 / 70 / 80`。若在后续 Phase 提供 `120/140cm` 或 `60/70/80cm` 深度切换，**必须如实标记为“自定义/待向供应商核实非标规格”或优先以已采真实 60/80cm 跨度层板与 160/180/210/220cm 桌板为准**，不可伪造未采集的 1688 SKU 报价。
3. **价格与报价状态**：`catalog.json` 含自定义 `priceUsd`（如页面顶部当前汇总 `$2,124`），而 1688 真实报价中：极简汇 80 件 SPU 仅 1 件展开详情 SKU 单价（43 个 SKU 中仅 21 个抓到单价），铝创 96 件 SPU 仅 1 件展开未登录起价；其余多为 `listing_promo` 或 `pending_detail`。BOM 与面板需将「设计预算参考」与「1688 已实采报价 / 待核价状态」严格隔离。
4. **供应链兼容性边界**：`computeSupplyChainTrace()` 自动补齐 3mm 碳钢支撑托片与极简汇专用螺丝包；但 [采集情况报告.md](file:///f:/hzh/rendly-studio/采集情况报告.md) 明确记录铝创已采目录中明确独立的连接件为 `0` 个。因此“极简汇洞洞板/挂件 ↔ 铝创梯柱”、“顶天立地柱 ↔ 壁挂层板”的跨店物理兼容状态在未获工厂图纸确认前，必须标为 `Unconfirmed`（待向供应商确认）。
5. **状态持久化缺失**：`useDeskStore` 未使用 Zustand `persist`，刷新页面即重置全部用户配置。
6. **历史遗留代码未清理**：[DeskStage.tsx](file:///f:/hzh/rendly-studio/components/DeskStage.tsx)（795 行）、[RoomView.tsx](file:///f:/hzh/rendly-studio/components/RoomView.tsx)（450 行）与 [VisualDock.tsx](file:///f:/hzh/rendly-studio/components/VisualDock.tsx)（159 行）在当前构建中被引用为孤立旧 2D 文件（只有 `DeskStage` 内部引入 `VisualDock`，`page.tsx` 完全未挂载三者）。

---

## 4. Responsive & Rendering Audit

- **Desktop (>=1280px)**：当前主视图可完整呈现，但右侧固定面板在 `1280px` 宽下占用固定 `324px` 浮层，未来切换至 `P1` 的 `20% / 58% / 22%` 弹性栅格 + 底部 `128px` 元件栏后，需注意 `1280×720` 笔记本矮屏下 3D 画布纵深不能被底栏遮挡桌脚。
- **Tablet (768px–1024px)**：当前无断点降级，右侧 `324px` 面板会大面积遮盖 3D 舞台，左下角操控栏亦可能与面板底部冲突。
- **Mobile (<768px)**：顶部 3 段导航与右侧工具、右侧浮动面板、左下角双行控制栏在窄屏下发生严重堆叠遮挡；需在后续阶段设计「顶部紧凑导航 + 全宽 3D 视口 + 底部抽屉切换控制/元件库」的移动端降级方案。
- **Three.js 资源释放**：`MaterialsProvider` 中 `useMemo` 创建的材质与 `pbrTextures.ts` 缓存的 `CanvasTexture` 目前未实现组件卸载 `dispose()`，同时 `DeskAssembly3D` 中每次调用 `getMonitorScreenTexture()` 也缺清理逻辑；Phase 2–4 需补齐显式销毁与渲染防抖优化。
