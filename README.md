# 全球独立站自动化开发 · 透明元宇宙办公大厦

可在浏览器打开的三维办公可视化：玻璃幕墙、透明楼板、黄昏霓虹照明；每个业务 bot 是可辨认的人物形象，点击楼层或工位即可查看工作快照。

> 状态来自 **2026-12-06（Asia/Shanghai）** 已核实项目快照，**不是**实时直播。

## 如何打开

推荐用本地静态服务（模块脚本需要 http 源，不要直接用 `file://` 打开）：

```bash
cd /workspace/virtual-hq
python3 -m http.server 8765
```

浏览器访问：`http://127.0.0.1:8765/`

也可使用：`npx --yes serve -p 8765`。

## 操作

- **拖动**：旋转视角  
- **滚轮**：缩放  
- **点击楼层牌 / 楼层体积 / 左侧列表**：进入该层  
- **点击人物或铭牌**：侧栏显示角色、skill、状态与进展  
- **整栋外观**：回到鸟瞰  

## 楼层说明

| 楼层 | 板块 | 角色 |
|------|------|------|
| 顶层 | 协调层 | 牛金金 · 协调员 |
| 6F | 培育钻石 | 独立站 · 培育钻石助理 |
| 5F | 投流 | 独立站 · 投流助理 |
| 4F | 素材 | 独立站 · 素材助理 |
| 3F | 建站 | 独立站 · 建站助理 |
| 2F | 选品 | 独立站 · 选品助理 |
| 1F | 运营 | 独立站 · 运营助理 |
| 地面 | 大厅 | 大楼导览 |

电梯井连接各层；左侧有分层楼梯结构。楼体外可见中文楼名「全球独立站自动化开发」。

## 技术

- 静态单页 + CDN [three.js](https://threejs.org/)（import map，约 r170）
- 原创场景代码：`js/building.js`、`js/avatars.js`、`js/main.js`、`js/data.js`
- 未强制后端；未提交任何密钥

## 灵感致谢（概念参考，未照抄源码）

以下开源项目启发了「玻璃办公楼 + agent 工位」的呈现方式，本仓库为独立实现：

- [develop212/agent-floor](https://github.com/develop212/agent-floor)（MIT）— 玻璃办公室、每个 coding agent 一个人物与工位；演示：https://develop212.github.io/agent-floor/
- [kangkungmozzarella/kantor-ai](https://github.com/kangkungmozzarella/kantor-ai) — 多层玻璃/纸模办公楼、整栋与单层切换思路
- [Gaurav2693/ai-office](https://github.com/Gaurav2693/ai-office)（MIT）— React + Three.js 办公室中的多 AI agent
- [bermarques/worktown3d](https://github.com/bermarques/worktown3d) — 一层一团队、电梯与工位进展可视化思路
- [geovane-gc/agent-hq](https://github.com/geovane-gc/agent-hq)（MIT）— Glass tower 主题、agent 当员工
- [JuniorXcoder/hermes-virtual-office](https://github.com/JuniorXcoder/hermes-virtual-office)（MIT）— 按事业部设工位的多层办公楼

## 预览图

已用无头 Chrome 生成（见 `previews/`）：

- `building-exterior.png` — 整栋外观  
- `floor-interior.png` — 4F 素材层办公（含侧栏工作快照）  

本地重截：`python3 -m http.server 8766` 后执行 `node scripts/capture-previews.mjs`（需本机 Chrome + `npm i`）。

## 已知限制

- 工作状态为静态快照，尚未接入 live 数据源  
- 人物为风格化低多边形组合体（非扫描写实模特），以保证流畅与可辨认服装/发型差异  
- 移动端可浏览，复杂透明材质在低端 GPU 上可能降帧  
- 实盘广告、主题发布与客户回复不在本可视化内自动执行  
