/** 全球独立站自动化开发 · 大厦楼层与演示数据（前端演示，非 live 后端） */
export const SNAPSHOT_DATE = '2026-12-06';
export const SNAPSHOT_ZONE = 'Asia/Shanghai（UTC+8）';
export const BUILDING_NAME = '全球独立站自动化开发';
export const COMPANY_TAGLINE = 'New Golden · 独立站自动化总部';
export const DEMO_MODE_DEFAULT = true;

/** 统一实时状态（演示用） */
export const STATUS_DEFS = {
  working: { id: 'working', label: '工作中', color: '#22c55e' },
  thinking: { id: 'thinking', label: '思考中', color: '#a78bfa' },
  browsing: { id: 'browsing', label: '浏览网页', color: '#38bdf8' },
  help: { id: 'help', label: '需要帮助', color: '#f97316' },
  idle: { id: 'idle', label: '空闲', color: '#94a3b8' },
  done: { id: 'done', label: '已完成', color: '#eab308' },
};

/** 演示文案（安全示例，非真实业务） */
export const DEMO_NOTES = {
  working: ['撰写周报提纲', '整理工单列表', '校对商品文案', '生成日报'],
  thinking: ['评估方案取舍', '梳理依赖关系', '复盘实验假设'],
  browsing: ['查阅公开文档', '浏览参考站布局', '核对公开行情页'],
  help: ['等待人工确认', '需要补充素材', '请协调员过目'],
  idle: ['休息一下', '茶水间补给', '等候下一任务'],
  done: ['代码完成', '日报已生成', '草稿已就绪', '本轮任务完成'],
};

export const FLOORS = [
  {
    id: 'lobby',
    level: 0,
    label: '地面大厅',
    short: '大厅',
    accent: '#38bdf8',
    description:
      '一楼大堂接待区：前台登记、访客目录、等候沙发、休息区与茶水间。来宾从雨棚入口进入，可在此了解各业务楼层后再乘电梯上楼。',
    sceneNote: '接待台 · 休息区 · 茶水间 · 电梯厅',
    agents: [
      {
        id: 'guide',
        name: '导览台 · 接待',
        role: '大厅接待',
        skill: '—',
        statusKey: 'idle',
        progress: '欢迎参观全球独立站自动化开发总部。左侧可切换楼层；大厅有休息区与茶水间。',
        outfit: { suit: '#1e293b', accent: '#38bdf8', hair: '#0f172a', skin: '#e8b896' },
        pose: 'standing',
        movable: false,
      },
    ],
  },
  {
    id: 'ops',
    level: 1,
    label: '1F · 运营',
    short: '运营',
    accent: '#34d399',
    description:
      '运营与客服工区：多工位处理订单履约、客服英文草稿与商品页 SEO。一侧为工单看板，角落设打包/发货台。',
    sceneNote: '客服工位 · 工单看板 · 打包发货角',
    agents: [
      {
        id: 'ops-assistant',
        name: '独立站 · 运营助理',
        role: '运营',
        skill: 'store-operations',
        statusKey: 'working',
        progress: '演示：整理发货确认英文草稿与商品页 SEO 对照。',
        outfit: { suit: '#065f46', accent: '#34d399', hair: '#1c1917', skin: '#f0c4a0' },
        pose: 'typing',
      },
    ],
  },
  {
    id: 'selection',
    level: 2,
    label: '2F · 选品',
    short: '选品',
    accent: '#fbbf24',
    description:
      '选品研究室：样品货架与珠宝托盘对照、竞品比价桌、调研双屏。',
    sceneNote: '样品架 · 比价桌 · 调研屏',
    agents: [
      {
        id: 'selection-assistant',
        name: '独立站 · 选品助理',
        role: '选品',
        skill: 'store-selection',
        statusKey: 'thinking',
        progress: '演示：筛选示例品类并整理询样优先级清单。',
        outfit: { suit: '#92400e', accent: '#fbbf24', hair: '#78350f', skin: '#e0a878' },
        pose: 'reviewing',
      },
    ],
  },
  {
    id: 'storefront',
    level: 3,
    label: '3F · 建站',
    short: '建站',
    accent: '#60a5fa',
    description:
      '建站与设计工作室：双显示器开发工位、主题线框白板、设备测试台；另设 Codex 预留接入工位。',
    sceneNote: '双屏工位 · 主题白板 · Codex 预留位',
    agents: [
      {
        id: 'builder-assistant',
        name: '独立站 · 建站助理',
        role: '建站',
        skill: 'shopify-store-builder',
        statusKey: 'browsing',
        progress: '演示：核对主题预览与购买路径示意。',
        outfit: { suit: '#1e3a8a', accent: '#60a5fa', hair: '#111827', skin: '#d4a574' },
        pose: 'typing',
      },
      {
        id: 'codex-reserved',
        name: 'Codex · 预留位',
        role: '代码接入（预留）',
        skill: '待接入',
        statusKey: 'idle',
        progress: '工位已预留，等待 Codex 等编码助手接入（本阶段仅前端占位）。',
        outfit: { suit: '#334155', accent: '#94a3b8', hair: '#0f172a', skin: '#d7b899' },
        pose: 'standing',
        reserved: true,
        movable: false,
      },
    ],
  },
  {
    id: 'creative',
    level: 4,
    label: '4F · 素材',
    short: '素材',
    accent: '#e879f9',
    description:
      '内容拍摄工作室：背景布、柔光灯、三脚架相机与剪辑工位。',
    sceneNote: '拍摄区 · 柔光 · 剪辑台',
    agents: [
      {
        id: 'creative-assistant',
        name: '独立站 · 素材助理',
        role: '素材',
        skill: 'store-creative',
        statusKey: 'working',
        progress: '演示：整理方图/竖图示意分镜（内部审稿规格）。',
        outfit: { suit: '#701a75', accent: '#e879f9', hair: '#4a044e', skin: '#f5c6a0' },
        pose: 'presenting',
      },
    ],
  },
  {
    id: 'ads',
    level: 5,
    label: '5F · 投流',
    short: '投流',
    accent: '#fb7185',
    description:
      '投流作战室：数据看板墙、活动排期板、战役会议长桌。实盘广告发布须人工确认，不在本页执行。',
    sceneNote: '数据墙 · 战役桌 · 排期板',
    agents: [
      {
        id: 'ads-assistant',
        name: '独立站 · 投流助理',
        role: '投流',
        skill: 'store-ads',
        statusKey: 'help',
        progress: '演示：实验卡草稿待人工过目（不会触发任何广告账户）。',
        outfit: { suit: '#9f1239', accent: '#fb7185', hair: '#1f2937', skin: '#e8b48a' },
        pose: 'reviewing',
      },
    ],
  },
  {
    id: 'diamonds',
    level: 6,
    label: '6F · 培育钻石',
    short: '培育钻石',
    accent: '#a78bfa',
    description:
      '培育钻石展厅兼工坊：玻璃展柜、绒面托盘、台灯工作台与咨询桌。',
    sceneNote: '展柜 · 工坊台 · 咨询桌',
    agents: [
      {
        id: 'diamonds-assistant',
        name: '独立站 · 培育钻石助理',
        role: '培育钻石',
        skill: 'store-diamonds',
        statusKey: 'thinking',
        progress: '演示：串联选品、商品页与素材的类目示意闭环。',
        outfit: { suit: '#4c1d95', accent: '#a78bfa', hair: '#2e1065', skin: '#f0c8a8' },
        pose: 'standing',
      },
    ],
  },
  {
    id: 'coord',
    level: 7,
    label: '顶层 · 协调层',
    short: '协调',
    accent: '#22d3ee',
    description:
      '总监室 / 协调层：行政办公桌、落地玻璃会议室（公开 BTC 行情板）、战略白板。协调员在此调度各助理。',
    sceneNote: '总监室 · 会议室行情 · 战略板',
    agents: [
      {
        id: 'niujinjin',
        name: '全球独立站自动化开发 牛金金',
        role: '协调员',
        skill: '项目调度 / 各 store-* skill',
        statusKey: 'working',
        progress: '演示：调度各楼层助理并验收示例产出。',
        outfit: {
          suit: '#0e7490',
          accent: '#22d3ee',
          hair: '#083344',
          skin: '#e8b896',
          accessory: 'headset',
        },
        pose: 'standing',
      },
    ],
  },
];

export function getFloorById(id) {
  return FLOORS.find((f) => f.id === id);
}

export function getAgentById(id) {
  for (const floor of FLOORS) {
    const agent = floor.agents.find((a) => a.id === id);
    if (agent) return { agent, floor };
  }
  return null;
}

export function listDemoAgents() {
  const list = [];
  for (const floor of FLOORS) {
    for (const agent of floor.agents) {
      if (agent.id === 'guide') continue;
      list.push({ agent, floor });
    }
  }
  return list;
}

export function pickDemoNote(statusKey) {
  const arr = DEMO_NOTES[statusKey] || DEMO_NOTES.idle;
  return arr[Math.floor(Math.random() * arr.length)];
}

export function statusLabel(statusKey) {
  return STATUS_DEFS[statusKey]?.label || statusKey;
}

export function statusColor(statusKey) {
  return STATUS_DEFS[statusKey]?.color || '#94a3b8';
}

/** 过滤可能敏感的说明（长度、疑似密钥/金额/账号） */
export function sanitizeNote(text, maxLen = 48) {
  if (!text) return '';
  let s = String(text).replace(/\s+/g, ' ').trim();
  s = s.replace(/(api[_-]?key|secret|token|password|passwd)\s*[:=]\s*\S+/gi, '[已隐藏]');
  s = s.replace(/\$\s?\d[\d,]*(?:\.\d+)?/g, '[金额已隐藏]');
  s = s.replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, '[联系方式已隐藏]');
  if (s.length > maxLen) s = s.slice(0, maxLen - 1) + '…';
  return s;
}
