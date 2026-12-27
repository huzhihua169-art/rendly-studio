import type { AppLocale } from "@/store/useLocaleStore";

export const COPY = {
  en: {
    nav: {
      setups: "Setups",
      howItWorks: "How It Works",
      studio: "3D Studio",
      cta: "Design Yours",
    },
    hero: {
      eyebrow: "Modular Wall Shelving · Fits Your Existing Desk",
      title: "Modular Wall Systems for Small-Space Desks",
      subtitle:
        "Turn the blank wall above your desk into calm, vertical storage. Configure your exact width in 3D, keep the desk you already own, and reserve your first-batch kit between $320 and $530.",
      primaryCta: "Customize in 3D",
      secondaryCta: "Explore Setups",
      statPrice: "$320–$530",
      statPriceLabel: "Typical complete wall kit",
      statInstall: "20 min",
      statInstallLabel: "Average wall or tension setup",
      statHardware: "Included",
      statHardwareLabel: "Rails, brackets & anchors",
      deskNote: "Your desk (shown as $0 reference)",
      badgeTop: "Expandable anytime",
      badgeBottom: "Wall-rail or no-drill tension",
    },
    setups: {
      eyebrow: "Shop the Setup",
      title: "Four setups built around real desk widths",
      subtitle:
        "Pick a starting wall layout matched to your existing desk. Every kit opens directly inside our 3D studio so you can adjust shelf heights, finishes, and accessories before reserving.",
      customize: "Open in 3D",
      orMo: "or",
      moSuffix: "/mo",
      fitsDesk: "Fits",
      deskSuffix: "desk",
      hardwareIncluded: "All rails & hardware included",
      cards: {
        minimal_work: {
          name: "Minimalist Workstation",
          badge: "Most Popular",
          description:
            "Two crisp tiers of shelving and a side headphone hook that clear your desk surface without crowding small bedrooms.",
          highlights: "2 shelves · Headphone hook · Wall rail",
        },
        gaming_audio: {
          name: "Compact Gaming & Audio",
          badge: "Studio Ready",
          description:
            "Dedicated steel pegboard zone for controllers, headsets, and cables paired with twin shelves for speakers or consoles.",
          highlights: "Pegboard · 2 shelves · 2 hooks",
        },
        renter_study: {
          name: "Renter-Friendly Study",
          badge: "No Drilling",
          description:
            "Floor-to-ceiling tension uprights brace cleanly between floor and ceiling — zero holes, zero deposit worries.",
          highlights: "Tension poles · 2 compact shelves",
        },
        creator_pegboard: {
          name: "Creator Pegboard Wall",
          badge: "Max Storage",
          description:
            "Full 63-inch wide workflow wall combining a magnetic steel pegboard, storage bin, dual wide shelves, and headset hanger.",
          highlights: "Pegboard · 2 wide shelves · Bin & hook",
        },
      },
    },
    anatomy: {
      eyebrow: "How It Works",
      title: "Built to stay level, quiet, and adaptable",
      subtitle:
        "Hover or tap the joint to pull the layers apart. Every shelf clicks onto the rail without complex tools and re-adjusts in seconds when your setup changes.",
      finishes: {
        birchSilver: "Birch + Silver",
        walnutBlack: "Walnut + Black",
      },
      explode: "Explode View",
      assemble: "Assemble View",
      hintDesktop: "Hover joint or select a feature below",
      hintTouch: "Tap joint or select a feature below",
      readoutDefault: "Assembled · Tool-free click lock",
      readoutExploded: "Exploded · 4 core design zones",
      cardTitle: "Modular Rail & Shelf Joint",
      groups: [
        {
          id: "rail",
          num: "01",
          title: "Architectural Rail",
          pieces: ["pillar", "cap", "foot"] as const,
          summary:
            "Slim aluminum uprights run cleanly up your wall (or tension-brace floor to ceiling for renters) with finished end caps and micro-leveling feet so every tier sits dead level.",
          metricLabel: "Adjustable spacing",
          metricCm: "Fits 60–80 cm bays",
          metricIn: "Fits 24\"–31\" bays",
        },
        {
          id: "lock",
          num: "02",
          title: "Anti-Lift Lock",
          pieces: ["bracket", "camlock"] as const,
          summary:
            "Stamped steel support arms drop straight into the rail slots, then a finger-turn lock prevents shelves from ever tilting or lifting when you grab heavy gear.",
          metricLabel: "Quiet stability",
          metricCm: "Locks firmly by hand",
          metricIn: "Locks firmly by hand",
        },
        {
          id: "shelf",
          num: "03",
          title: "Modular Shelf & Pegboard",
          pieces: ["shelf", "pegclip"] as const,
          summary:
            "Warm wood shelves and side-mounted steel pegboards slide onto the same upright system, letting you lift, swap heights, or add tiers as your desk evolves.",
          metricLabel: "Everyday capacity",
          metricCm: "20 kg per shelf",
          metricIn: "45 lbs per shelf",
        },
        {
          id: "cable",
          num: "04",
          title: "Hidden Cable Routing",
          pieces: ["grommet"] as const,
          summary:
            "A flush pass-through ring guides lamp, speaker, and charger cords neatly behind the rail channel so your desktop stays free of dangling wires.",
          metricLabel: "Clean routing",
          metricCm: "Drop cords down the back",
          metricIn: "Drop cords down the back",
        },
      ],
    },
    faq: {
      eyebrow: "Trust & FAQ",
      title: "Clear answers before you hang a single shelf",
      subtitle:
        "No guesswork on rental walls, speaker weight, or assembly. Here is what to expect from every Rendly wall kit.",
      items: [
        {
          id: "walls",
          q: "Will this work on my wall (drywall, wood studs, or rented apartments)?",
          a: "Yes. Standard wall-rail kits include both wood-stud lag screws and heavy-duty drywall anchors for standard US/EU interiors, plus masonry plugs for brick or concrete. Renting and cannot drill? Choose our Renter-Friendly Study with floor-to-ceiling tension uprights — zero wall holes, full vertical storage.",
          tag: "Wall Compatibility",
        },
        {
          id: "load",
          q: "How much weight can each shelf safely hold?",
          aKey: "load" as const,
          tag: "Load Rating",
        },
        {
          id: "reconfig",
          q: "Can I rearrange it later, and when does the first batch ship?",
          a: "Every shelf and pegboard lifts off and re-locks at a new height in under a minute without extra tools or new wall holes. Kits ship flat-packed with all rails, brackets, and mounting hardware included. Reserve a spot in our first production batch free today — no payment required until you confirm your final layout.",
          tag: "Reconfigure & Shipping",
        },
      ],
    },
    footer: {
      tagline:
        "Architectural wall shelving designed to work above the desk you already own. Built modular so you buy once and rearrange for years.",
      linksTitle: "Explore",
      newsletterTitle: "Join the first batch waitlist",
      newsletterSubtitle:
        "Get notified when pre-orders open and receive early sizing guides. No spam.",
      emailPlaceholder: "you@example.com",
      subscribeCta: "Notify Me",
      subscribed: "You are on the list. We will email you before batch one opens.",
      invalidEmail: "Please enter a valid email address.",
      copyright: "© 2026 Rendly Studio. Prototype for early-batch validation.",
      usdNote: "All prices shown in USD.",
    },
    studio: {
      reviewSave: "Review & Save",
      saveShort: "Save",
      refDeskLabel: "Reference Desk ($0)",
      refDeskHint: "Visual scale only · Not included in kit price",
      refDeskOff: "Wall Only",
      onboardingTitle: "Tailor your starting wall",
      onboardingStep1Sub:
        "Choose a layout and the width of the desk you already own ($0 reference).",
      onboardingStep2Sub:
        "Pick wood and metal finishes — you can swap any piece anytime.",
      deskWidthLabel: "Your Existing Desk Width ($0 Reference)",
      woodToneLabel: "Wood Tone",
      metalToneLabel: "Rail & Hardware Finish",
      startBuilding: "Enter 3D Studio",
      back: "Back",
      skip: "Skip",
      stepLabel: "Step",
      of: "of",
      trayTabs: {
        furniture: "Wall Modules",
        decor: "Decor (Free)",
        room: "Room & Desk",
      },
      drawer: {
        title: "Review & Save",
        subtitle: "Screenshot-ready layout & dimension summary",
        dimCardTitle: "Overall System Dimensions",
        widthLabel: "Width",
        heightLabel: "Height",
        depthLabel: "Depth",
        mountLabel: "Mount",
        mountWall: "Wall Rail",
        mountTension: "No-Drill Tension",
        refDeskRow: "Your Desk (Reference)",
        notIncluded: "$0 · Not included",
        hardwareBanner: "All rails, brackets & mounting hardware included",
        kitItemsTitle: "Your Wall Kit",
        freeDecorTitle: "Free Room Decor",
        totalLabel: "Estimated Kit Total",
        installmentPrefix: "or",
        installmentSuffix: "/mo est.",
        reserveCta: "Reserve First Batch (Free)",
        emailCta: "Save & Email My Design",
        sharePosterCta: "Download Moodboard PNG",
        emptyNote: "Add a shelf or pegboard to start your wall kit.",
        railKitName: "Wall Rail Frame",
        uprightUnit: "uprights",
        includedLabel: "Included",
      },
      leadModal: {
        reserveTitle: "Reserve First Batch (Free)",
        reserveSub:
          "No card or deposit required. Leave your email and we will lock your spot and send your saved 3D layout link when batch one opens.",
        emailTitle: "Save & Email My Design",
        emailSub:
          "We will store your permanent 3D link, dimensions, and kit estimate so you can reopen or tweak it anytime.",
        emailLabel: "Email address",
        emailPlaceholder: "you@example.com",
        submitReserve: "Lock My Free Spot",
        submitEmail: "Send My Design Link",
        submitting: "Saving…",
        successReserveTitle: "First-batch spot reserved",
        successEmailTitle: "Design saved",
        successBody:
          "Your layout URL, dimensions, and estimate are logged for early access. You can reopen this exact setup anytime using the link below.",
        copyLink: "Copy 3D Link",
        copied: "Copied",
        done: "Back to Studio",
        invalidEmail: "Enter a valid email address.",
        errorGeneric: "Could not save right now. Saved locally to your browser.",
      },
    },
  },
  zh: {
    nav: {
      setups: "推荐方案",
      howItWorks: "结构原理",
      studio: "3D 工作台",
      cta: "开始定制",
    },
    hero: {
      eyebrow: "墙面模块化置物系统 · 适配你现有书桌",
      title: "为小空间书桌打造的墙面模块化置物系统",
      subtitle:
        "把书桌上方闲置的墙面变成整洁的立体收纳区。直接在 3D 中按你家现有桌宽搭配，无需重新买桌，整套墙面方案目标定价 $320–$530 USD。",
      primaryCta: "进入 3D 定制",
      secondaryCta: "浏览预设方案",
      statPrice: "$320–$530",
      statPriceLabel: "整套墙面方案目标价",
      statInstall: "约 20 分钟",
      statInstallLabel: "壁挂或免打孔安装",
      statHardware: "全套含齐",
      statHardwareLabel: "立柱、支架与安装五金",
      deskNote: "客户自带书桌（$0 参考比例）",
      badgeTop: "随时增减层板",
      badgeBottom: "支持壁挂 / 顶天立地免打孔",
    },
    setups: {
      eyebrow: "同款场景方案",
      title: "四套贴合常见书桌宽度的实用配置",
      subtitle:
        "根据你家现有书桌尺寸选择一套作为起点。点击卡片直接跳过引导进入 3D 成品场景，自由调整高度、材质和配件。",
      customize: "打开 3D 调整",
      orMo: "或",
      moSuffix: "/月",
      fitsDesk: "适配",
      deskSuffix: "书桌",
      hardwareIncluded: "含全部立柱与安装五金",
      cards: {
        minimal_work: {
          name: "Minimalist Workstation",
          badge: "人气首选",
          description:
            "双层错落层板配合侧挂耳机架，彻底释放小卧室桌面空间，同时保持极简通透的视觉呼吸感。",
          highlights: "2 块层板 · 耳机挂钩 · 壁挂轨道",
        },
        gaming_audio: {
          name: "Compact Gaming & Audio",
          badge: "音游桌面",
          description:
            "金属洞洞板分区收纳手柄、耳机与线材，上下层板稳定承托音箱、主机或音频设备。",
          highlights: "洞洞板 · 2 块层板 · 2 组挂钩",
        },
        renter_study: {
          name: "Renter-Friendly Study",
          badge: "租房免打孔",
          description:
            "顶天立地撑紧式立柱无须在墙面钻孔，搬家可整套拆走，适合公寓租房与书房角落。",
          highlights: "顶天立地立柱 · 2 块紧凑层板",
        },
        creator_pegboard: {
          name: "Creator Pegboard Wall",
          badge: "高容量创作者",
          description:
            "160cm 宽幅效率墙，集磁吸洞洞板、收纳盒、双宽幅层板与耳机挂架于一体，适合重度桌面玩家。",
          highlights: "洞洞板 · 2 块宽层板 · 收纳盒与挂钩",
        },
      },
    },
    anatomy: {
      eyebrow: "结构原理",
      title: "稳固承重、安静耐用、随时可调",
      subtitle:
        "悬停或点击关节即可拆解查看各层结构。无需复杂工具即可扣紧锁定，日后随设备变化随时调整层高。",
      finishes: {
        birchSilver: "桦木 + 拉丝银",
        walnutBlack: "胡桃木 + 哑光黑",
      },
      explode: "拆解视图",
      assemble: "合拢视图",
      hintDesktop: "悬停关节或点击下方卖点按钮",
      hintTouch: "点击关节或下方卖点按钮",
      readoutDefault: "已装配 · 免工具卡扣锁定",
      readoutExploded: "已拆解 · 4 大核心体验结构",
      cardTitle: "模块化立柱与层板节点",
      groups: [
        {
          id: "rail",
          num: "01",
          title: "Architectural Rail",
          pieces: ["pillar", "cap", "foot"] as const,
          summary:
            "纤细铝合金立柱贴墙稳固排列（租房可选顶天立地免打孔撑紧），搭配精致顶盖与可调地脚，确保每层水平笔直。",
          metricLabel: "灵活跨距",
          metricCm: "适配 60–80 cm 跨度",
          metricIn: "适配 24\"–31\" 跨度",
        },
        {
          id: "lock",
          num: "02",
          title: "Anti-Lift Lock",
          pieces: ["bracket", "camlock"] as const,
          summary:
            "加厚金属托臂卡入立柱槽位，配合手拧防脱锁扣，日常取放重物不会晃动、翘起或意外滑脱。",
          metricLabel: "稳固防脱",
          metricCm: "手动旋紧不松动",
          metricIn: "手动旋紧不松动",
        },
        {
          id: "shelf",
          num: "03",
          title: "Modular Shelf & Pegboard",
          pieces: ["shelf", "pegclip"] as const,
          summary:
            "温润木质层板与侧挂金属洞洞板共用同一套立柱系统，随着桌面设备升级，可随时增减配件或重排高度。",
          metricLabel: "单层承重",
          metricCm: "约 20 kg / 层",
          metricIn: "约 45 lbs / 层",
        },
        {
          id: "cable",
          num: "04",
          title: "Hidden Cable Routing",
          pieces: ["grommet"] as const,
          summary:
            "嵌入式理线环将台灯、音箱与充电线缆悄然引至背侧通道，从正面告别凌乱下垂的电线。",
          metricLabel: "整洁走线",
          metricCm: "线材隐藏至背侧",
          metricIn: "线材隐藏至背侧",
        },
      ],
    },
    faq: {
      eyebrow: "常见问题",
      title: "下单或预留前，先消除这 3 个顾虑",
      subtitle:
        "从墙体安装、单层承重到日后搬家重组，我们把海外用户最关心的问题一次说清。",
      items: [
        {
          id: "walls",
          q: "石膏板、木龙骨或租房公寓能装吗？",
          a: "可以。标准壁挂套装内附木龙骨长螺钉、重型石膏板膨胀锚栓，以及实心砖/混凝土墙壁配件。如果租房完全不能打孔，推荐选择 Renter-Friendly Study 顶天立地免打孔版本，零钻孔也能拥有稳定竖向收纳。",
          tag: "墙体兼容性",
        },
        {
          id: "load",
          q: "每块层板日常能承重多少？",
          aKey: "load" as const,
          tag: "承重预期",
        },
        {
          id: "reconfig",
          q: "以后想调整位置怎么办？首批预计怎么发货？",
          a: "层板与洞洞板均可免工具抬起换位，无需重新打孔。套装扁平化包装发货，内含全部立柱、托臂与安装五金。现在点击预留首批名额完全免费，确认最终方案前无需付款。",
          tag: "重组与发货",
        },
      ],
    },
    footer: {
      tagline:
        "专为搭配你现有书桌而设计的建筑感墙面置物系统。模块化设计，一次购买，长期随需调整。",
      linksTitle: "快速导航",
      newsletterTitle: "订阅首批上线通知",
      newsletterSubtitle:
        "开放首批预订前优先通知你，并获取免费墙面尺寸搭配指南。",
      emailPlaceholder: "you@example.com",
      subscribeCta: "加入等候名单",
      subscribed: "已登记！首批上线前我们将通过邮件通知你。",
      invalidEmail: "请输入有效的邮箱地址。",
      copyright: "© 2026 Rendly Studio. 海外需求验证版原型。",
      usdNote: "所有价格均以 USD 计价。",
    },
    studio: {
      reviewSave: "清单与保存",
      saveShort: "保存",
      refDeskLabel: "参考桌面 ($0)",
      refDeskHint: "仅作视觉比例参考 · 不计入总价",
      refDeskOff: "纯墙面",
      onboardingTitle: "快速设定你的墙面起点",
      onboardingStep1Sub:
        "选择一套布局，并设定你家现有书桌的宽度（$0 参考比例）。",
      onboardingStep2Sub:
        "挑选木色与金属色，进入后随时可以单独调整。",
      deskWidthLabel: "你现有书桌的宽度 ($0 参考桌面)",
      woodToneLabel: "木纹色系",
      metalToneLabel: "立柱与金属色",
      startBuilding: "进入 3D 工作台",
      back: "上一步",
      skip: "跳过",
      stepLabel: "步骤",
      of: "/",
      trayTabs: {
        furniture: "墙面模块",
        decor: "免费摆件",
        room: "空间与参考桌",
      },
      drawer: {
        title: "方案清单与保存",
        subtitle: "支持截图保存的尺寸汇总卡",
        dimCardTitle: "整体外框尺寸",
        widthLabel: "总宽",
        heightLabel: "总高",
        depthLabel: "进深",
        mountLabel: "安装方式",
        mountWall: "壁挂轨道",
        mountTension: "免打孔顶天立地",
        refDeskRow: "现有书桌（参考比例）",
        notIncluded: "$0 · 不计入总价",
        hardwareBanner: "All rails, brackets & mounting hardware included",
        kitItemsTitle: "墙面置物套装明细",
        freeDecorTitle: "免费参考摆件",
        totalLabel: "整套预估总价 (USD)",
        installmentPrefix: "或",
        installmentSuffix: "/月",
        reserveCta: "Reserve First Batch (Free)",
        emailCta: "Save & Email My Design",
        sharePosterCta: "导出方案海报 PNG",
        emptyNote: "先添加一块层板或洞洞板，生成你的墙面方案。",
        railKitName: "立柱轨道骨架",
        uprightUnit: "根",
        includedLabel: "已含",
      },
      leadModal: {
        reserveTitle: "免费预留首批名额",
        reserveSub:
          "无需绑卡或付定金。只需填写邮箱，我们将在首批上线时锁定优先名额并发送你的 3D 方案链接。",
        emailTitle: "保存并邮件发送方案",
        emailSub:
          "我们会记录当前永久 3D 链接、尺寸和预估总价，方便你随时重新打开或继续微调。",
        emailLabel: "电子邮箱",
        emailPlaceholder: "you@example.com",
        submitReserve: "免费锁定名额",
        submitEmail: "保存并发送链接",
        submitting: "正在保存…",
        successReserveTitle: "首批名额已预留",
        successEmailTitle: "方案已保存",
        successBody:
          "你的 3D 链接、尺寸与报价已记录，随时可用下方链接重新打开当前配置。",
        copyLink: "复制 3D 链接",
        copied: "已复制",
        done: "返回 3D 工作台",
        invalidEmail: "请输入有效的邮箱地址。",
        errorGeneric: "当前网络不可用，已先保存到浏览器本地。",
      },
    },
  },
} as const;

export function getCopy(locale: AppLocale) {
  return COPY[locale] ?? COPY.en;
}
