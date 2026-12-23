# Rendly Studio Sandbox V2 — 迭代开发规范文档

> **分支**：`feat/v2-sandbox`（基于 `main`）  
> **视觉基准**：[docs/visual-target.png](file:///f:/hzh/rendly-studio/docs/visual-target.png) 与 [.agents/rules/rendly-design.md](file:///f:/hzh/rendly-studio/.agents/rules/rendly-design.md)  
> **约束**：本文档为 V2 阶段（Commit 1 与 Commit 2）的唯一工程与产品依据。

---

## 1. 产品定位与核心原则

### 1.1 海外独立站 Room-First 模块化空间沙盒
- **目标市场与语言**：面向海外 **Shopify 独立站**买家，前台界面 **100% 纯英文**，币种统一为 **USD (`$`)**。
- **核心体验（*The Sims* / LEGO 式即兴拼搭）**：
  - 打破 V1“只能配固定电脑桌”的局限，转向 **Room-First（以真实房间墙面与使用场景为起点）** 的模块化空间沙盒。
  - 同一套模块化立柱（Pillar）、轨道/顶天立地柱、层板（Shelf）、桌板（Desk）、柜体（Cabinet）与洞洞板（Pegboard）系统，可自由迁移配置为**书房/电竞工位、客厅影音墙、紧凑工作室、玄关收纳墙**等多元场景。

### 1.2 视觉规范基准（对齐 `docs/visual-target.png`）
- **色调体系**：主画布 `#EAE6DD`、浮动面板 `#F6F3EC`、次级表面 `#E4DED2`、细分割线 `#D8D2C7`、炭黑文本 `#282A27`、暖灰注解 `#77766F`。
- **交互强调**：主按钮与选中态使用深森绿 `#34483A`；陶土红 `#C77D5B` 仅作为极克制的微点缀（如活跃/推荐圆点），严禁大面积铺色。
- **字体与数字**：全局主字体 `Poppins`（`tabular-nums` 等宽数字），禁止回退至 `Times New Roman`。
- **Logo 规范**：左上角仅保留干净的 `rendly` 建筑屋顶图形标，**移除 `RENT-FRIENDLY HOME` 副标**。

---

## 2. 轻量化 3D 架构与零阻塞原则

为保证海外独立站转化率与低端设备可用性，V2 严格执行以下渲染与性能约束：

1. **Shopify 主站 0 字节 Three.js**：
   - Shopify 主站页面本身不嵌入、不预加载 Three.js / R3F / WebGL bundle；独立配置体验由 Rendly Studio 承担。
2. **2D 立面图即刻可交互（2D-First Responsiveness）**：
   - `Elevation2DView`（[components/studio-shell/Elevation2DView.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/Elevation2DView.tsx)）作为零 WebGL 依赖的矢量立面画布，首屏即可无阻塞响应点击、选件、尺寸修改与拖拽/滑动操作。
3. **3D 异步加载 + 按需渲染（On-Demand Rendering）**：
   - `StudioCanvas`（[components/studio3d/StudioCanvas.tsx](file:///f:/hzh/rendly-studio/components/studio3d/StudioCanvas.tsx)）通过 `next/dynamic` 异步加载，禁止阻塞主界面与外围控件。
   - `<Canvas frameloop="demand">` 开启按需渲染：仅在相机旋转/缩放、配置状态变更或过渡动画期间按需 `invalidate()`，静止状态 GPU/CPU 零空转。
4. **4 秒超时与无 WebGL 自动降级**：
   - 初始化前检测 WebGL 上下文可用性；若设备不支持 WebGL 或 3D 舞台加载/首帧渲染超过 **4 秒**，自动降级切换至 `Elevation2DView` 并给出轻量化英文提示，绝不卡死页面或吞掉按钮点击。

---

## 3. Commit 1 目标：止血与去内部化（Stabilization & Storefront Cleanup）

Commit 1 聚焦**清理内部供应链泄露、修复视觉/字体缺陷与解除 3D 加载阻塞**，确保前台达到对外可演示、无中文/无 1688 信息的干净基线。

### 3.1 移除前台 `Supply` Tab 并迁至后台路由
- **前台清理**：
  - 从 [TopNav.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/TopNav.tsx) 的 `NAV_ITEMS` 及 `useDeskStore` 的前台 `StudioMode` 导航中移除 `Supply` (`supply_trace`) Tab；顶部导航保留对外买家视图（如 `Build` / `Design` / `Materials`）。
  - 从 [RightConfigPanel.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/RightConfigPanel.tsx) 移除 `SupplyTracePanel` 的前台挂载，以及 [BomDrawer.tsx](file:///f:/hzh/rendly-studio/components/BomDrawer.tsx) 中跳转 `supply_trace` 的入口。
- **后台迁移**：
  - 新增后台独立路由 **`app/admin/supply/page.tsx`**，完整承载原 [SupplyTracePanel.tsx](file:///f:/hzh/rendly-studio/components/SupplyTracePanel.tsx) 的双厂拆单逻辑、辅料核算与供应链溯源视图。
  - 在 `app/admin/supply/page.tsx` 内提供 **JSON 配置导入 / 导出** 能力（与 `useDeskStore` 的配置 JSON 结构兼容），供内部运营直接导入买家导出或链接还原的配置进行采购核价。

### 3.2 清除前台所有 1688 价格/文案与中文
- **全量排查清理范围**：
  - [TopNav.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/TopNav.tsx)
  - [LeftGuidanceRail.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/LeftGuidanceRail.tsx)
  - [RightConfigPanel.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/RightConfigPanel.tsx)
  - [BottomComponentLibrary.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/BottomComponentLibrary.tsx)
  - [Elevation2DView.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/Elevation2DView.tsx)
  - [BomDrawer.tsx](file:///f:/hzh/rendly-studio/components/BomDrawer.tsx)
  - [PosterModal.tsx](file:///f:/hzh/rendly-studio/components/PosterModal.tsx)
  - [AiSolverPanel.tsx](file:///f:/hzh/rendly-studio/components/AiSolverPanel.tsx)
  - 前台展示用数据源字段（`data/catalog.json` 中用于前台渲染的 `name`、`shortName`、`finishNote`、`roomPresets` 等，或在前台严格统一消费英文显示字段，将 `supplier` / `observedPriceCny` / `priceBasis` 隔离至 `admin/supply` 专用读取层）。
- **验收标准**：前台任意界面、抽屉、弹窗、Toast、Compatibility 提示、BOM 与导出海报中 **0 中文字符、0 `1688` 字样、0 CNY `¥` 价格、0 `待核实/Luchuang/Jijianhui` 内部工厂词**。

### 3.3 Logo 去副标
- 修改 [TopNav.tsx](file:///f:/hzh/rendly-studio/components/studio-shell/TopNav.tsx)：移除 `<span ...>Rent-Friendly Home</span>` 副标题，仅保留干净的 `rendly` 屋顶 SVG 图形标，并垂直居中对齐导航栏。

### 3.4 修复 `Poppins` 字体回退 `Times New Roman`
- 排查 [app/layout.tsx](file:///f:/hzh/rendly-studio/app/layout.tsx)、[app/globals.css](file:///f:/hzh/rendly-studio/app/globals.css) 及所有 SVG `<text>` 元素（如 `TopNav.tsx`、`LeftGuidanceRail.tsx`、`Elevation2DView.tsx`）：
  - 确保 `Poppins` CSS 变量（`--font-poppins`）在 `<html>` 与 `<body>` 上正确生效，并在 `@theme inline` 与 `html, body` 中显式绑定安全无衬线回退栈（禁止因变量未挂载或离线字体加载异常导致 SVG/DOM 回退到 `Times New Roman`）。
  - 验证渲染后 `getComputedStyle` 主字体为 `Poppins`（或指定无衬线回退），绝不出现衬线字体。

### 3.5 修复 3D 加载阻塞 `Switch to 2D` 与按钮点击
- 修复 [StudioWorkspace.tsx](file:///f:/hzh/rendly-studio/components/StudioWorkspace.tsx) 与 [StudioCanvas.tsx](file:///f:/hzh/rendly-studio/components/studio3d/StudioCanvas.tsx)：
  - 3D 动态加载阶段、Canvas 容器或投影浮层不得拦截外围面板指针事件；确保 **`Switch to 2D`**、顶栏、右侧配置面板及底部组件库在 3D 加载全周期内均可瞬时响应点击。
  - 引入 `<Canvas frameloop="demand">`、WebGL 能力检测及 **4 秒自动降级 2D** 保护，彻底消除白屏阻塞与线程卡顿。

---

## 4. Commit 2 目标：沙盒玩法与 Shopify 闭环（Sandbox & Commerce Loop）

Commit 2 在干净的英文基线上构建完整的空间沙盒玩法与 Shopify 购买转化闭环。

### 4.1 自由墙体尺寸与可拖放空间障碍物
- **自由墙面参数**：
  - 墙宽支持自由调节：**`120–400cm`**（不再锁定在单一桌面宽度）。
  - 房间层高支持自由调节：**`220–320cm`**（影响梯柱/顶天立地柱高度上限与立面空间比例）。
- **可拖放空间障碍物（Obstacles）**：
  - 支持向墙面添加并拖放以下障碍物：**Door（门）**、**Window（窗）**、**Bay Window（飘窗）**、**Wall Outlet（墙面插座）**，支持自定义位置与基础尺寸。
- **实时碰撞检测与红框提示**：
  - 当立柱、桌板、层板或柜体与门/窗/飘窗发生空间重叠或挡住插座安全区域时，在 2D 立面与 3D 舞台中实时高亮 **红色警告边框 / 碰撞边界框**，并在配置面板中提示冲突对象。

### 4.2 4 套多场景起点（Room Starting Setups）
在沙盒入口 / `Design` 预设区提供 4 套可直接一键加载的多场景起点（默认启动第 1 套）：
1. **默认起点 — `180cm Gaming & Work Wall`**（目标预算区间 **`$800–$1,200`**）：180cm 工作桌与双/三跨墙面搁架、洞洞板与设备区组合，贴合主流海外买家书房/游戏房预算带。
2. **`240cm Living Media Wall`**：面向客厅电视/黑胶影音墙的宽幅模块化系统（无办公桌或矮台柜组合 + 多跨展示层板/储物柜）。
3. **`120cm Compact Studio`**：小户型/公寓单人角落高效工作与垂直收纳方案。
4. **`Blank Wall`**：仅保留可调墙宽/层高与障碍物的空白墙体，供买家从零自由搭建。

### 4.3 自由拼搭、单件覆写材质、5cm 磁吸与轻敲音效
- **动态 `+ Add Bay` 自由拼搭**：
  - 打破固定 3 跨限制，支持在墙面轨道左右两侧或区间内动态 **`+ Add Bay`**（扩展 60cm / 80cm 等真实 SKU 跨度）与移除空闲 Bay，只要不超过当前墙宽且不越界碰撞即可自由拼接。
- **单件独立覆盖材质**：
  - 保留全局一键切换材质的便利性，同时允许任意单个桌板、层板、抽屉柜、玻璃柜、洞洞板**独立覆盖材质/饰面**（例如胡桃木桌面 + 浅橡木层板 + 哑光黑金属框混搭）。
- **5cm 磁吸滑动**：
  - 在 2D/3D 中移动模块、桌面配件或障碍物时，启用 **5cm 网格步进磁吸**（对齐立柱中心、Bay 边界或 5cm 刻度），提升对齐效率与爽感。
- **Web Audio 轻敲吸附音效（可静音）**：
  - 仅使用浏览器原生 **Web Audio API** 合成极克制的短促木质/金属轻敲吸附声（0 外部音频文件请求），在模块磁吸落位或添加时触发；提供明显的一键 **Mute / Sound** 开关并持久化用户偏好。

### 4.4 独立免费 `Life Props ($0)` 生活道具库
- 将不作为商品售卖的生活化参考模型（如显示器 `27" Display`、音箱 `Marshall Speaker`、游戏手柄、头戴耳机、书籍、绿植、台灯参照等）从可售 SKU 清单中剥离为独立的 **`Life Props ($0)`** 标签/分类。
- `Life Props ($0)` 支持自由放入/摆放于桌面与层板用于尺寸感与氛围预览，**价格恒为 `$0`、不计入 BOM 购买件数、不进入 Shopify 购物车清单**。

### 4.5 分期购买（Phase 1 / Phase 2 幽灵态）与 Shopify 闭环
1. **分期购买标记（`Phase 1 (Buy Now)` / `Phase 2 (Plan for Later)`）**：
   - 每个可售模块均可在属性检查器或清单中切换为 `Phase 1 (Buy Now)` 或 `Phase 2 (Plan for Later)`。
   - 设为 `Phase 2 (Plan for Later)` 的模块保留在画布占位与 2D/3D 空间规划中，视觉上渲染为 **半透明虚线轮廓/线框幽灵态（Ghost State）**，用于“先买核心桌架，未来再补齐上方柜体/层板”的长期复购规划；幽灵态模块单独列于 Planned Later 汇总，不计入本次 Checkout 金额与加购请求。
2. **URL `?cfg=...` 存档与还原**：
   - 提供轻量化无损压缩序列化（如 LZ / Base64URL JSON），将墙宽、层高、障碍物、Bay 结构、模块、单件材质覆盖、Life Props 及 Phase 1/2 标记编码为 `?cfg=...` 查询参数。
   - 打开携带 `?cfg=...` 的链接时自动解码校验并完整还原沙盒状态（同时兼容 `localStorage` 本地草稿）。
3. **`shopifyVariantId` 拼接 Shopify Cart Permalink 一键加购**：
   - 在 [data/catalog.json](file:///f:/hzh/rendly-studio/data/catalog.json) 中为每个可售 SKU 的每个变体补充 `shopifyVariantId`（按对应材质/尺寸映射到真实或待填入的 Shopify Variant ID 占位结构）。
   - 汇总所有 **`Phase 1 (Buy Now)`** 模块的 `shopifyVariantId` 与数量，动态生成标准 Shopify Cart Permalink（格式：`https://<shop-domain>/cart/{variantId}:{qty},{variantId}:{qty}`）并在主 CTA（`Add to Cart` / `Checkout Phase 1`）中支持一键跳转加购；对尚未绑定真实 `shopifyVariantId` 的 SKU 需给出清晰校验提示。
4. **`Save & Share Setup` 邮箱留资**：
   - 提供 `Save & Share Setup` 弹窗/面板：
     - 一键复制当前含 `?cfg=...` 的永久分享链接；
     - 提供买家邮箱输入框（收集邮箱 + 当前配置摘要/Permalink），用于留资与后续发送分期购买清单（若后端未接入真实发信接口，需在工程实现中诚实接入配置化的 webhook/endpoint 或显式标记提交状态，严禁静默伪造成功）。

---

## 5. 里程碑验收清单

- **Prep（本阶段）**：`feat/v2-sandbox` 分支就绪；`docs/visual-target.png` 就绪；`.agents/rules/rendly-design.md` 更新完成；安全 Skills 安装完成；`docs/Rendly_Studio_Sandbox_V2_Spec.md` 就绪。
- **Commit 1 验收**：前台 0 中文 / 0 1688 / 0 `Supply` Tab；`app/admin/supply/page.tsx` 可用且支持 JSON 导入导出；Logo 无副标；`Poppins` 渲染正常；3D 加载不阻塞 `Switch to 2D` 及按钮点击；`frameloop="demand"` + 4 秒自动降级 2D 生效；`tsc` / `lint` / `build` 通过。
- **Commit 2 验收**：120–400cm 墙宽与 220–320cm 层高可调；4 种障碍物可拖放且碰撞显示红框；4 套起点一键切换；`+ Add Bay`、单件独立材质、5cm 磁吸、Web Audio 轻敲（可静音）、`Life Props ($0)`、Phase 1/2 幽灵态、`?cfg=...` 分享还原、Shopify Cart Permalink 拼接、`Save & Share Setup` 全链路自检通过。
