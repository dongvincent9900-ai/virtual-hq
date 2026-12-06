# 全球独立站自动化开发 · 玻璃幕墙办公大厦

可在浏览器打开的 **3D AI 团队多层办公室**（静态前端）：真实感玻璃幕墙（带框与窗间墙，非全通透）、各业务楼层独立工位、**可辨认的游戏风格角色**、演示状态循环、昼夜切换，以及会议室公开 BTC 行情板。进入楼层后以约 1.6m 人眼高度环顾，可用 WASD（手机可拖动摇杆）走动。

> **本阶段范围**：只做前端场景与演示模式，**没有**实时后端、上报接口、Token 或云主机。状态由浏览器内演示循环驱动，并标明「演示」。快照日期标识为 **2026-12-06（Asia/Shanghai）**。

## 如何本地预览

模块脚本必须通过 **http** 打开，不要用 `file://`：

```bash
cd /workspace/virtual-hq
python3 -m http.server 8765
```

浏览器访问：`http://127.0.0.1:8765/`

也可：`npx --yes serve -p 8765`。

`package.json` / `node_modules` 仅用于可选的预览截图脚本，**不是**上线部署所需。

## 操作

- **拖动**：旋转 / 室内环顾（触控同样支持）
- **滚轮 / 双指**：缩放
- **点击楼层牌 / 楼层体积 / 左侧列表**：进入该层（人眼高度）
- **WASD / 方向键**：室内走动；手机宽度下进入楼层后左下角出现**虚拟摇杆**
- **点击人物 / 铭牌 / 右侧 Bot 列表**：查看角色、skill、状态与短说明
- **整栋外观** 或 **Esc**：回到鸟瞰
- **演示：开/关**（顶栏）：默认开启；关闭后停止自动状态切换（已有状态保留）
- **夜间 / 白天**（顶栏）：切换办公楼夜景与晴朗白天；**默认白天亮色**
- **Bot 状态**（顶栏）：显示/隐藏右侧状态列表与图例

## 演示模式说明

- 状态含义：`工作中` · `思考中` · `浏览网页` · `需要帮助` · `空闲` · `已完成`
- 角色头顶状态灯与地面光环会变色；`需要帮助` 时额外显示感叹号
- **空闲** 时角色会走向本层休息点；其他状态走回工位（简单折线，避开桌子）
- **已完成** 时播放一次节制的撒彩带（粒子数量与寿命有限）
- 侧栏短说明经过过滤（限制长度，去掉疑似密钥/金额/邮箱），仅为安全示例文案（如「生成日报」「代码完成」）

## 楼层场景

| 楼层 | 板块 | 场景重点 | 角色 |
|------|------|----------|------|
| 顶层 | 协调层 / 总监室 | 行政办公 + 玻璃会议室（公开 BTC）+ 战略板 | 全球独立站自动化开发 牛金金（协调员） |
| 6F | 培育钻石 | 展柜、绒面托盘、工坊台灯、咨询桌 | 培育钻石助理 |
| 5F | 投流 | 数据看板墙、战役长桌、排期板 | 投流助理 |
| 4F | 素材 | 背景布、柔光、相机架、剪辑双屏 | 素材助理 |
| 3F | 建站 | 双屏工位、主题白板、**Codex 预留接入位** | 建站助理 · Codex 预留 |
| 2F | 选品 | 样品架、比价桌、调研屏 | 选品助理 |
| 1F | 运营 | 多工位、工单看板、打包发货角 | 运营助理 |
| 地面 | 大厅 | 前台、**休息区**、**茶水间**、目录墙、电梯厅 | 大楼接待 |

会议室 BTC：前端请求公开市场接口（CoinGecko / Binance 公共行情），**无交易账户**；失败时显示友好降级文案，不打断场景。


## 角色资产（游戏角色）

Bot 使用 **Quaternius** 的模块化低多边形角色（CC0），本地 vendor 在 `models/characters/`，不依赖外部直链：

| 文件 | 角色 | 原包装备型 |
|------|------|------------|
| `niujinjin.glb` | 协调员 牛金金 | Ultimate Modular Women · Suit |
| `selection.glb` | 选品助理 | Women · Casual |
| `builder.glb` | 建站助理 | Men · Casual |
| `creative.glb` | 素材助理 | Women · Punk |
| `ads.glb` | 投流助理 | Men · Suit |
| `ops.glb` | 运营助理 | Men · Worker |
| `diamonds.glb` | 培育钻石助理 | Women · Adventurer |
| `codex.glb` | Codex 预留位 | Men · Spacesuit |
| `guide.glb` | 大厅接待 | Women · Worker |

- 许可证：**CC0 1.0**（详见 `models/LICENSE.txt`）
- 上游：https://quaternius.com/packs/ultimatemodularcharacters.html 、 https://quaternius.com/packs/ultimatemodularwomen.html
- 走路 / 闲置 / 打字 / 审阅 / 展示 / 求助动画为项目自制关键帧（绑在 CharacterArmature 骨骼上），不是 Mixamo 再分发
- 衣装会按各 Bot 品牌色做轻度染色，并保留独立造型差异（西装 / 工装 / 朋克 / 冒险装 / 宇航服等）

## 技术

- 静态单页 + CDN [three.js](https://threejs.org/)（import map，r170；含 GLTFLoader / SkeletonUtils / AnimationMixer）
- 主要文件：`js/main.js`、`js/building.js`、`js/furniture.js`、`js/avatars.js`、`js/character-anims.js`、`js/data.js`、`js/demo.js`、`js/btc.js`、`js/confetti.js`
- 角色模型：`models/characters/*.glb`（约 7–8MB）
- 保留 `.nojekyll`，可直接部署到 GitHub Pages
- 未提交任何密钥；网页不展示账号、私信、金额

## 灵感致谢（概念参考，未照抄源码）

- [develop212/agent-floor](https://github.com/develop212/agent-floor)（MIT）
- [kangkungmozzarella/kantor-ai](https://github.com/kangkungmozzarella/kantor-ai)
- [Gaurav2693/ai-office](https://github.com/Gaurav2693/ai-office)（MIT）
- [bermarques/worktown3d](https://github.com/bermarques/worktown3d)
- [geovane-gc/agent-hq](https://github.com/geovane-gc/agent-hq)（MIT）
- [JuniorXcoder/hermes-virtual-office](https://github.com/JuniorXcoder/hermes-virtual-office)（MIT）

## 预览图

见 `previews/`：

- `building-exterior.png` — 整栋外观（白天）
- `floor-lobby.png` — 地面大厅
- `floor-interior.png` — 4F 素材层

本地重截：

```bash
python3 -m http.server 8766
node scripts/capture-previews.mjs
```

（需本机 Chrome + 仅用于截图的 `npm i`）

## 已知限制（诚实清单）

- **无实时后端**：状态不是 Bot 真机上报，仅为前端演示循环
- **未做**：上报 API、Token、CLI、云主机部署、鉴权
- 人物为 Quaternius 风格化游戏角色（非扫描写实）；未做完整导航网格（走路为折线 + 骨骼动画）
- 公开 BTC 接口可能被网络/CORS/限流影响，已做降级文案
- 移动端可浏览；大量透明幕墙在低端 GPU 上可能降帧
- 实盘广告、主题发布与客户回复不在本可视化内自动执行
