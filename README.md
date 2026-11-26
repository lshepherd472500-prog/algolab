# AlgoLab · 算法执行可回放的调试台

**线上地址：<https://lshepherd472500-prog.github.io/algolab/>**

纯静态网页，无后端。把排序与图算法的执行过程切成**帧**，支持单步、回退、跳到任意一帧，
伪代码与变量同步还原，计数结果可与理论边界对拍。

> 不是动画播放器。动画播放器只能从头播到尾；这里每一帧都是可寻址、可回退、可分享的真实执行状态。

![工作台](docs/screens/w1-lab.png)

---

## 快速开始

```bash
pnpm install          # 依赖
pnpm dev              # 开发服务器，http://127.0.0.1:5173
pnpm test             # 69 个单元测试
pnpm build            # 类型检查 + 产出 dist/
pnpm serve            # 起静态服务预览 dist/（默认 4173）
```

Windows 下也可以直接双击 `启动.cmd`：它会起一个零依赖静态服务器并打开浏览器。

### 为什么不能双击 `dist/index.html`

`file://` 协议下 `<script type="module">` 会被 CORS 拦掉，页面一片空白；`fetch` 本地 JSON 同样失败。
这是浏览器的安全策略，不是配置问题。**必须经由 http 打开**——用 `启动.cmd`、`pnpm serve` 或任何静态托管。

---

## 功能

| 模块 | 内容 |
|---|---|
| 工作台 | 5 个算法（冒泡 / 快排 / 归并 / BFS / Dijkstra），单步、回退、进度条跳转、0.5–4x 调速、键盘快捷键（空格 / ← / →） |
| 详情页 | 排序算法各一页：可跑迷你画布 + 核心思想 + 可点击跳帧的执行步骤 + 复杂度 + 易错点 |
| 对比台 | 两个算法共用同一组输入同步播放，同屏对照统计与帧数；下方是比较次数随规模增长的曲线 |
| 参考页 | 使用指南（三条路径 + 快捷键 + 温馨提示）、复杂度速查（理论值 + 实测均值）、术语表（18 条） |
| 分享 | `#/lab/quick?in=5,3,8,1&f=87` —— 精确还原到第 87 帧 |
| 导出 | 一键导出 PNG 学习报告（Canvas 重绘，不截 DOM） |

---

## 架构

```
                    ┌──────────────────────────┐
   输入（URL/随机）  │  InputSpec               │
                    │  {n, seed} | {values}    │
                    └────────────┬─────────────┘
                                 │
              ┌──────────────────▼──────────────────┐
              │  algorithms/*.ts                    │
              │  build(input, seed) → Frame[]       │
              │  纯函数：禁 Math.random / Date.now   │
              └──────────────────┬──────────────────┘
                                 │  Frame[]
                    ┌────────────▼─────────────┐
                    │  core/player.ts          │
                    │  index 是唯一真相         │
                    │  play / pause / step / seek │
                    └────────────┬─────────────┘
                                 │  version（订阅信号）
              ┌──────────────────▼──────────────────┐
              │  render/  SortView · GraphView · Curve │
              │  只消费当前帧，不持有状态              │
              └──────────────────────────────────────┘
```

三个约束撑起了整个设计：

1. **算法不碰 DOM**。`build()` 只产出数据，因此可以在 Node 里跑测试、可以预生成基准、可以 JSON 序列化做快照对拍。
2. **帧是唯一真相**。播放器只维护下标，回退就是 `index--`，不需要反向算法，也不会出现"倒回去数字对不上"。
3. **纯函数换可复现**。`build()` 里禁用 `Math.random` / `Date.now`，随机只能由 seed 派生 —— 同样的 `input + seed` 必然产出同样的帧序列，分享链接才能精确落到某一帧。

### 目录

```
src/
├─ core/         types（帧协议）· player（播放器）· rng · url · usePlayer
├─ algorithms/   bubble quick merge bfs dijkstra（每个一个 build 函数）
├─ data/         presets（预设图）· meta（详情页内容）· bench.json（预生成计数）· docs
├─ render/       SortView · GraphView · Curve
├─ pages/        Library · SortLab · GraphLab · Detail · Compare · Docs
├─ components/   PlayerBar · PseudocodePanel · VarsPanel · MiniCanvas
├─ export/       report.ts（Canvas 重绘报告）
└─ state/        store.ts（zustand + 两个播放器实例）
scripts/
├─ gen-bench.mjs      用 esbuild 打包 TS 后跑基准，产出 bench.json
└─ bench-entry.ts
tools/serve.mjs       零依赖静态服务器（交付兜底用）
```

---

## 关键技术决策

| 决策 | 取舍 |
|---|---|
| 每帧存**全量快照** | 省事、可回退 O(1)、可 JSON 化对拍；代价是内存，用 n ≤ 64 兜住 |
| **按槽位**渲染柱子，不按元素身份 | 归并写回时数组会短暂出现重复元素，用 id 当 key 必撞；改成槽位后三种排序共用一套视图 |
| 导出 PNG **用 Canvas 重绘**，不截 DOM | html2canvas 在暗色主题 + 自定义字体 + SVG 下不稳，导出一片空白是常态 |
| 计数**预生成**，耗时**不测** | 计数是确定性的，可预生成、可当断言；浏览器计时精度被粗化，跨设备无意义 |
| 不引入 UI 库 / 动画库 / 图表库 | 运行时依赖只有 3 个，产物约 100 KB gzip（JS 96 KB + CSS 4.4 KB） |

---

## 测试

```
tests/player.spec.ts     14 条  状态机：单步、回退、seek 收敛、倍速、时间累加、末帧、订阅
tests/counts.spec.ts      8 条  冒泡帧序列：n=64 恒为 2016 次比较、快照互不共享、行号合法
tests/algorithms.spec.ts 24 条  三种排序的共用性质 + 理论边界对拍
tests/graph.spec.ts      17 条  BFS/Dijkstra 的最短路、不可达、路径合法性、可复现
tests/content.spec.ts     6 条  每个算法都有 meta、步骤行号指向真实伪代码行、related 不指向空
```

**计数即断言**：冒泡（无提前退出）比较次数恒为 `n(n-1)/2`，n=64 必须是 2016；归并落在 `[192, 321]`；
Lomuto 快排对已排序输入退化到 2016。这些值都能从算法定义直接推出，写错一位测试就红。

---

## 已知限制

- 排序规模上限 n = 64、图节点上限 12 —— 来自"每帧全量快照"的取舍。
- 不支持拖拽建图、不做跨设备耗时对比。
- 不做补间动画：每一帧就是一真实执行状态，中间态不插值。

---

## 文档

- [`docs/REPORT.md`](REPORT.md) —— 实现报告：架构、数据契约、算法策略、质量保障、取舍与限制
- [`algolab-PLAN.md`](../algolab-PLAN.md) —— 方案框架与排期
- [`docs/ISSUES.md`](ISSUES.md) —— 14 条踩坑记录（现象 / 原因 / 解决 / 教训）
- [`docs/METHOD.md`](METHOD.md) —— 完整口径：帧生成、计数器定义、为什么不用耗时、已知限制
- [`docs/DEMO.md`](DEMO.md) —— 3 分钟演示脚本与兜底预案
