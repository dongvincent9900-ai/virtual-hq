/** 全球独立站自动化开发 · 大厦楼层与工作快照（2026-12-06 Asia/Shanghai） */
export const SNAPSHOT_DATE = '2026-12-06';
export const SNAPSHOT_ZONE = 'Asia/Shanghai（UTC+8）';
export const BUILDING_NAME = '全球独立站自动化开发';

export const FLOORS = [
  {
    id: 'lobby',
    level: 0,
    label: '地面大厅',
    short: '大厅',
    accent: '#38bdf8',
    description: '大楼导览与接待区。点击上方楼层进入各业务板块。',
    agents: [
      {
        id: 'guide',
        name: '导览台',
        role: '大厅接待',
        skill: '—',
        status: '待命',
        progress: '欢迎参观透明元宇宙办公大厦，左侧楼层列表可快速切换。',
        outfit: { suit: '#1e293b', accent: '#38bdf8', hair: '#0f172a', skin: '#e8b896' },
        pose: 'standing',
      },
    ],
  },
  {
    id: 'ops',
    level: 1,
    label: '1F · 运营',
    short: '运营',
    accent: '#34d399',
    description: '订单履约、客服草稿与商品页 SEO。',
    agents: [
      {
        id: 'ops-assistant',
        name: '独立站 · 运营助理',
        role: '运营',
        skill: 'store-operations',
        status: '审稿中',
        progress:
          '两笔模拟订单已生成部分发货与定制确认英文草稿；另有商品页 SEO 改写对照待审。',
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
    description: '类目筛选、询样优先级与整套报价核对。',
    agents: [
      {
        id: 'selection-assistant',
        name: '独立站 · 选品助理',
        role: '选品',
        skill: 'store-selection',
        status: '推进中',
        progress:
          '美国培育钻石与桌面收纳各筛选 4 款；优先询样 3 ctw 整对耳钉，其次核 1 ct 项链含链整套价。',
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
    description: '主题预览、测试店购买与咨询路径验证。',
    agents: [
      {
        id: 'builder-assistant',
        name: '独立站 · 建站助理',
        role: '建站',
        skill: 'shopify-store-builder',
        status: '验证中',
        progress:
          '未发布 Horizon 主题提供设计预览；独立测试店用 Base 主题验证现货耳钉购买与定制戒指咨询。',
        outfit: { suit: '#1e3a8a', accent: '#60a5fa', hair: '#111827', skin: '#d4a574' },
        pose: 'typing',
      },
    ],
  },
  {
    id: 'creative',
    level: 4,
    label: '4F · 素材',
    short: '素材',
    accent: '#e879f9',
    description: '多角度双语素材与短视频分镜。',
    agents: [
      {
        id: 'creative-assistant',
        name: '独立站 · 素材助理',
        role: '素材',
        skill: 'store-creative',
        status: '内审中',
        progress:
          '两个角度、英西双语、方图与竖图共 8 版，配 15 秒分镜（演示规格，适于内部审稿）。',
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
    description: '广告实验卡、预算与利润复盘（实盘需投手手动执行）。',
    agents: [
      {
        id: 'ads-assistant',
        name: '独立站 · 投流助理',
        role: '投流',
        skill: 'store-ads',
        status: '模拟复盘',
        progress:
          'Shopify + Google Ads 耳钉模拟案例：受众/创意实验卡、预算、退款对账与利润复盘；实盘须投手手动执行。',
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
    description: '类目全链路：验货、商品页、素材、试投与定制履约。',
    agents: [
      {
        id: 'diamonds-assistant',
        name: '独立站 · 培育钻石助理',
        role: '培育钻石',
        skill: 'store-diamonds',
        status: '串联中',
        progress: '连接选品验货、商品页、素材、人工试投与定制履约，形成类目闭环。',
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
    description: '项目总调度与各助理验收。',
    agents: [
      {
        id: 'niujinjin',
        name: '牛金金 · 协调员',
        role: '协调员',
        skill: '项目调度 / 各 store-* skill',
        status: '调度中',
        progress: '已按项目 skill 建好六个助理并负责调度与验收；skill 更新后重新组织工作。',
        outfit: { suit: '#0e7490', accent: '#22d3ee', hair: '#083344', skin: '#e8b896', accessory: 'headset' },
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
