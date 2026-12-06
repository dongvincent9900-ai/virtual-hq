# 全球独立站自动化开发 · 透明元宇宙办公大厦

可在浏览器打开的三维总部可视化（白天明亮配色）：现代玻璃幕墙办公楼、地面广场与雨棚入口、电梯厅与分层实景工位。进入楼层后以约 1.6m 人眼高度环顾，可用 WASD 在该层走动。每位业务 bot 仍是可辨认的风格化人物，点击即可查看工作快照。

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

- **拖动**：旋转 / 室内环顾  
- **滚轮**：缩放  
- **点击楼层牌 / 楼层体积 / 左侧列表**：进入该层（人眼高度室内视角）  
- **WASD / 方向键**：在当前楼层走动（室内模式）  
- **点击人物或铭牌**：侧栏显示角色、skill、状态与进展  
- **整栋外观** 或 **Esc**：回到鸟瞰  

## 楼层场景

| 楼层 | 板块 | 场景重点 | 角色 |
|------|------|----------|------|
| 顶层 | 协调层 | 行政办公 + 玻璃会议室 + 战略板 | 牛金金 · 协调员 |
| 6F | 培育钻石 | 展柜、绒面托盘、工坊台灯、咨询桌 | 独立站 · 培育钻石助理 |
| 5F | 投流 | 数据看板墙、战役长桌、活动排期板 | 独立站 · 投流助理 |
| 4F | 素材 | 背景布、柔光、相机架、剪辑双屏 | 独立站 · 素材助理 |
| 3F | 建站 | 双屏工位、主题线框白板、设备测试台 | 独立站 · 建站助理 |
| 2F | 选品 | 样品架、比价桌、托盘与调研屏 | 独立站 · 选品助理 |
| 1F | 运营 | 多工位、工单看板、打包发货角 | 独立站 · 运营助理 |
| 地面 | 大厅 | 前台、沙发等候、目录墙、电梯厅、雨棚入口 | 大楼接待 |

共享建筑要素：幕墙窗梃、有厚度楼板与天花灯盘、电梯井/轿厢、楼梯、茶水角提示、中英楼层铭牌、门前广场与公司立碑。

## 技术

- 静态单页 + CDN [three.js](https://threejs.org/)（import map，r170）
- 场景：`js/building.js`、`js/furniture.js`、`js/avatars.js`、`js/main.js`、`js/data.js`
- 未强制后端；未提交任何密钥；保留 `.nojekyll`

## 灵感致谢（概念参考，未照抄源码）

- [develop212/agent-floor](https://github.com/develop212/agent-floor)（MIT）
- [kangkungmozzarella/kantor-ai](https://github.com/kangkungmozzarella/kantor-ai)
- [Gaurav2693/ai-office](https://github.com/Gaurav2693/ai-office)（MIT）
- [bermarques/worktown3d](https://github.com/bermarques/worktown3d)
- [geovane-gc/agent-hq](https://github.com/geovane-gc/agent-hq)（MIT）
- [JuniorXcoder/hermes-virtual-office](https://github.com/JuniorXcoder/hermes-virtual-office)（MIT）

## 预览图

见 `previews/`：

- `building-exterior.png` — 整栋外观、广场与晴朗白天城市天际线  
- `floor-lobby.png` — 地面大厅（人眼高度：前台、目录、公司墙）  
- `floor-interior.png` — 4F 素材拍摄棚与剪辑工位  

本地重截：先 `python3 -m http.server 8766`，再 `node scripts/capture-previews.mjs`（需本机 Chrome + `npm i`）。

## 已知限制

- 工作状态为静态快照，尚未接入 live 数据源  
- 人物为风格化低多边形（非扫描写实），家具与建筑承担真实办公楼观感  
- 移动端可浏览；大量透明幕墙在低端 GPU 上可能降帧  
- 实盘广告、主题发布与客户回复不在本可视化内自动执行  
