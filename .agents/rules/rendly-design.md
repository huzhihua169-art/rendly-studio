---
trigger: always_on
---

# Rendly — 项目核心规范与铁律（V2 Overseas Shopify Sandbox 基准）

## 1. 品牌与产品定位

- **品牌与产品定位**：**Rendly Studio — Modular Space Sandbox**（海外 Shopify 独立站内的 **Room-First 模块化空间沙盒**，主打 *The Sims* / LEGO 式即兴搭配体验，核心链路：`Design → Build → Buy`）。
- **空间与场景边界**：打破“只能配固定电脑桌”的限制，覆盖 **Gaming & Work Wall**、**Living Media Wall**、**Compact Studio**、玄关/收纳墙等模块化空间，所有物理拼搭均基于 Rendly 模块化金属梯柱、实木/海洋板层板、桌板与收纳柜体系统。
- **海外买家端纯英文原则（100% English + USD）**：
  - 前台面对海外 Shopify 独立站买家，**所有可见文案、按钮、提示、尺寸标注、BOM、导出海报与 URL 分享页必须 100% 纯英文，价格单位统一为 USD（`$`）**。
  - **严禁在前台出现任何中文文案、1688 供应商名称/链接、CNY 报价或“待核实明细价”等内部供应链文案**；内部供应链拆单、工厂溯源与采购核价工具严格隔离在后台管理路由 `app/admin/supply/page.tsx` 中。

## 2. 核心视觉语言（严格对齐 `docs/visual-target.png`）

- **唯一视觉锚点**：后续所有前端 UI 改动与布局调整，**必须以 [docs/visual-target.png](file:///f:/hzh/rendly-studio/docs/visual-target.png) 为唯一视觉基准**（Warm Architectural Studio 建筑工作台质感）。
- **空间工作台色彩 Token**：
  - 主工作区背景：**暖建筑米灰 `#EAE6DD`**
  - 浮动面板与卡片表面：**`#F6F3EC`**
  - 次级表面：**`#E4DED2`**
  - 细分割线：**`#D8D2C7`**
  - 主文本炭黑：**`#282A27`**；次级文本 / 尺寸注解暖灰：**`#77766F`**
  - 主交互强调色：**深森绿 `#34483A`**（主 CTA、激活态按钮、选中胶囊与导航下划线）
  - 辅助指示色：浅苔绿 `#71816E`
  - 极克制微点缀：**陶土红 `#C77D5B`**（**仅用于极克制的激活/推荐小圆点或状态微点缀**，严禁大面积铺色）
- **产品材质色系（Warm Architectural）**：
  - 胡桃木：`#805536`
  - 暖浅木 / 桦木：`#D4C1A5`
  - 浅橡木：`#C7A47C`
  - 哑光黑金属：`#1F1F1F` / `#282A27`
  - 拉丝银金属：`#C9CDD1`
- **Logo 与排版规范**：
  - **左上角 Logo**：仅保留干净的 **`rendly` 建筑屋顶图形标**，**去掉 `RENT-FRIENDLY HOME` 副标**。
  - **主字体**：严格使用几何无衬线体 `Poppins`（标题 `medium` 到 `semibold`，正文 `regular`），确保 CSS 与 SVG `<text>` 均正确继承 `Poppins`，**绝不允许回退到 `Times New Roman` 等浏览器默认衬线体**。
  - **数字排版**：所有尺寸标注（`cm`）、SKU 清单数量与 USD 价格统一使用等宽表格数字（`tabular-nums`）。
- **视觉禁忌（严禁出现）**：
  - 严禁传统暗黑 SaaS 后台风格。
  - 严禁深紫/蓝科技渐变与强毛玻璃炫光。
  - 严禁杂乱粗边框与过度装饰性圆角卡片。
  - 严禁廉价 RGB 电竞光效。

## 3. 工程与数据铁律

- **单一数据源原则**：
  - 使用 **Zustand**（`store/useDeskStore.ts`）管理当前空间与模块化配置状态，支持 URL `?cfg=...` 压缩存档与本地持久化恢复。
  - 所有可售商品必须严格来自 `data/catalog.json` 中的真实 SKU（并绑定 `shopifyVariantId`），**严禁在界面中凭空编造未定义的商品**；非售卖参照道具统一归入独立免费的 `Life Props ($0)` 库，不计入结算总额。
- **轻量化 3D 与渐进降级原则**：
  - Shopify 主站保持 0 字节 Three.js；Studio 端 2D 立面图（`Elevation2DView`）即刻可交互，3D 异步加载并开启按需渲染（`<Canvas frameloop="demand">`），无 WebGL 或加载超 4 秒自动降级 2D，绝不阻塞任何交互按钮。
- **渐进开发原则**：
  - 严格按 `docs/Rendly_Studio_Sandbox_V2_Spec.md` 的 Commit 拆分与阶段范围实现，不擅自加入登录系统、数据库后端或未要求的复杂度。
  - 每次完成改动后，**必须执行类型检查、构建自检并验证真实浏览器交互无报错**。
- **工程沟通规范**：
  - 开发过程汇报、规范文档与代码审查沟通使用**简体中文**；前台产品界面与导出内容保持 **100% 纯英文**。
- **Movez 3D 建模与产品动效铁律**：
  - **材质与动效参数量化**：禁止在 3D 材质与动效中用模糊形容词（如“略哑光”“顺滑”等），必须写明具体数值（`roughness`、`metalness`、`fov`、`cubic-bezier` 曲线）。
  - **毫米级零件清单与交付自检**：任何新 3D 模块建模前必须先列出真实毫米级零件清单（Parts List），建完后必须用无头浏览器截图自检无穿模、确认字体加载完毕（`document.fonts.ready`）后再交付。
