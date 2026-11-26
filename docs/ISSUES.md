# 踩坑记录

> 记录开发过程中真实撞到的错误、原因和最终解法。不是教程，是病历。
> 每条都标注了「现象 → 原因 → 解决」，方便以后重跑或换机器复现。

---

## 1. 双击 `index.html` 白屏：`<script type="module">` 在 `file://` 下根本不执行

**现象**：把构建产物用浏览器直接打开（`file:///.../index.html`），页面停在初始状态，标题不变，控制台没有明显报错，`document.body` 里只有原始 HTML。

**验证方式**：写了三个对照文件放在同一个目录里打开。

| 打开方式 | `<script type="module" src="a.js">` | 普通 `<script src="b.js">` | `fetch('./data.json')` |
|---|---|---|---|
| `file://` | **完全不执行**（标题停在 PENDING） | 执行 | **`Failed to fetch`** |
| `http://` | 执行 | 执行 | 正常 |

**原因**：模块脚本要经过网络栈加载，`file://` 的源是 `null`，被 CORS 拦掉；`fetch` 同理。

**解决**：交付形态改成"必须经由 http 打开"。

1. 主交付给部署链接（GitHub Pages）；
2. 本地兜底写 `tools/serve.mjs`（20 行零依赖 Node 静态服务器），配 `启动.cmd` 双击起服务；
3. README 明写"双击会白屏"。

**教训**：纯静态 ≠ 双击可开。选题阶段就要确认评审是"收文件"还是"看链接"，两者交付物不一样。

---

## 2. `ERR_PNPM_IGNORED_BUILDS`：pnpm 11 默认拦截依赖的构建脚本

**现象**：

```
[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: esbuild@0.28.2
Run "pnpm approve-builds" to pick which dependencies should be allowed to run scripts.
```

装完依赖后 `pnpm test` 直接失败，提示 install 未通过、`node_modules` 可能与 lockfile 不同步。

**原因**：pnpm 10 起默认禁止依赖执行 postinstall 脚本（供应链安全）。esbuild 需要跑一次安装脚本确认平台二进制。

**走错的一步**：先在 `package.json` 里加了 `"pnpm": { "onlyBuiltDependencies": ["esbuild"] }`，结果 pnpm 11 明确警告：

```
The "pnpm" field in package.json is no longer read by pnpm.
```

**解决**：设置搬到 `pnpm-workspace.yaml`（pnpm 11 的新位置）：

```yaml
onlyBuiltDependencies:
  - esbuild
verifyDepsBeforeRun: false
```

`verifyDepsBeforeRun: false` 是为了让 `pnpm run xxx` 不再每次先跑一遍 install 校验——否则那个校验本身就会因为 ignored builds 失败。

**教训**：pnpm 大版本迁移时，配置键的位置会变；看到 `no longer read` 别硬改，去看官网 settings 页。

---

## 3. `'node' is not recognized`：pnpm 跑脚本时找不到 node

**现象**：`pnpm test` 输出里出现

```
'node' is not recognized as an internal or external command, operable program or batch file.
```

**原因**：这台机器的 Node 是 DSH 内置运行时（`...\primary-runtime\dependencies\node\bin\node.exe`），没加进系统 PATH。pnpm 本身是通过绝对路径调起来的，但它派生的 npm script 依赖 PATH 里的 `node`。

**解决**：执行前把 node 目录塞进 PATH：

```powershell
$nodeDir = "E:\ASheep'sBFS\DSH\resources\runtime\primary-runtime\dependencies\node\bin"
$env:PATH = "$nodeDir;$env:PATH"
```

**教训**：用绝对路径调 `node.exe` 只能解决第一层，脚本内部还会再找 `node`。要改 PATH，不是改命令。

---

## 4. 冒泡少比较一次：1953 ≠ 2016

**现象**：`counts.spec.ts` 里两条断言红了

```
- Expected 2016
+ Received 1953
```

以及"末帧一定已排好序"失败。

**原因**：内层循环写成 `for (let j = 0; j < n - 2 - i; j++)`，每轮少扫一个元素，比较次数变成 `(n-1)(n-2)/2`。

n=64 时 `(63×62)/2 = 1953`，正好对上失败输出。

**解决**：边界改为 `j < n - 1 - i`，恢复 `n(n-1)/2`。

**教训**：这就是"计数即断言"的价值。如果只测"最后数组有序"，n=64 随机输入下这个 bug 有相当大概率仍然通过；拿理论值当断言，off-by-one 立刻现形。

顺带注意：`n=64` 时冒泡比较次数**恒为** 2016（无提前退出），但**交换次数随输入变化**，别把两者混为一谈。

---

## 5. SVG 柱状图上下各留 100px 黑边

**现象**：卡片是竖长的（约 818×551），`viewBox="0 0 1000 420"` + `preserveAspectRatio="xMidYMid meet"`，结果柱子只占中间 344px 高，上下各空出约 100px。

**原因**：`meet` 会保持长宽比缩放，容器比例与 viewBox 比例不一致时必然留白。改成 `none` 则会拉伸变形（柱子高度和宽度比例失真），两个都不能要。

**解决**：放弃缩放，直接按真实像素画。

```tsx
const [size, setSize] = useState({ w: 0, h: 0 });
useEffect(() => {
  const ro = new ResizeObserver(([e]) => {
    const box = e.contentRect;
    setSize({ w: Math.round(box.width), h: Math.round(box.height) });
  });
  ro.observe(wrapRef.current!);
  return () => ro.disconnect();
}, []);
// 然后 width={w} height={h} viewBox={`0 0 ${w} ${h}`} —— 1:1 映射，无缩放
```

**教训**：viewBox + preserveAspectRatio 适合"固定比例插图"，不适合"填满容器的可视化画布"。后者应该拿真实尺寸算坐标。

---

## 6. 空格键：按一下切换两次，等于没反应

**现象**：点过播放按钮后按空格，播放状态不变，帧计数继续往前走。

**原因**（两层叠加）：

1. 点击按钮后焦点停在按钮上，按空格会触发按钮的**原生 click**；同时全局 `keydown` 监听也在处理空格。两次 `toggle()` 互相抵消。
2. 某些输入法／自动化工具会先发一个 `key === ''` 的 keydown，再发真正的那个，于是全局监听被调用两次。

**解决**（三道一起上）：

```tsx
// 1) 鼠标点击不抢焦点
const keepFocus = (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault();

// 2) 焦点在按钮上时，空格放行给原生点击
if (e.code === 'Space' && tag === 'BUTTON') return;

// 3) 忽略未识别按键
if (!e.key || e.key === 'Unidentified') return;
```

**教训**：全局快捷键和原生控件语义会打架，尤其空格。做快捷键前先想清楚"焦点在哪"这一种状态。

---

## 7. 改完代码看不到效果：拿到的是旧 bundle

**现象**：改完样式重新 build，浏览器里还是旧界面；`--1/+1` 按钮的改动完全没生效。

**原因**：页面已经停在同一个 URL 上，`ego_navigate` 到 `#/lab/bubble` 只改 hash，不会重新加载文档，于是加载的还是缓存里的旧 `index-*.js`。

**验证方式**：读 `performance.getEntriesByType('resource')` 里实际加载的文件名，与 `dist/assets/` 下的新文件名对比。

**解决**：验证时用带随机 query 的 URL 强刷，绕开文档缓存：

```js
await page.goto('http://127.0.0.1:4173/?v=' + Date.now() + '#/lab/bubble');
```

**教训**：hash 路由 + 浏览器缓存 = 验证时极容易自欺。每次验证前先确认真正加载的产物文件名。

---

## 8. 工具 API 与预期不符：`page.click is not a function`

**现象**：在 ego 浏览器脚本里写 `await page.click('.selector')`，报 `TypeError: page.click is not a function`。

**原因**：该运行时暴露的是 locator 风格接口，不是 Playwright 的 page 对象。

**解决**：改用 locator：

```js
await page.locator('.pb-buttons button.play').click();
await page.locator('.pb-seek').selectOption('4');
```

**教训**：报"某方法不存在"时先探一下 API 形状，别按另一个库的习惯连着重试。

---

## 9. 非致命噪音：pnpm store 跨盘警告

**现象**：

```
[WARN] The store at C:\Users\sheep\AppData\Local\pnpm\store\v11 is not used
because packages cannot be hard linked from it into this project.
Using the store at E:\.pnpm-store\v11 instead.
```

**原因**：项目在 E 盘，默认 store 在 C 盘，跨盘无法硬链接。

**解决**：不影响使用，自动换到 E 盘 store 了。要彻底消掉可以设 `store-dir`。

**教训**：区分"报错"和"警告"。这条全程没有造成任何功能问题，只是第一次看到时容易误判。

---

## 10. 归并按元素身份渲染会撞 React key

**现象**：接入归并排序后，`元素集合与 id 不增不减` 这条测试失败：

```
expected [ 1, 1, 3, 3, 5, 7, 9 ] to deeply equal [ 1, 3, 3, 5, 5, 7, 9 ]
```

**原因**：归并是「先拷贝、再写回」，写回时 `a[k] = 取出的值`，而原位置上的那个元素还没被覆盖。于是数组里会短暂出现同一个元素两次——这在真实归并里是正常的（还没写到，旧值仍在），但意味着"每一帧都是输入的排列"这个假设不成立，元素 id 也会重复。用 `id` 当 React key，撞 key 是必然的。

**解决**：把渲染模型从"按元素身份"改成"按槽位"。

- `SortState` 从 `{ items: BarItem[]; fixed }` 简化为 `{ values: number[]; fixed }`；
- 柱子位置恒由下标决定，`key={index}` 永远不会重复；
- 高度变化改用 `transform: scaleY()` + `transform-origin: bottom` 过渡（SVG 的 `height` 是属性，改它没法用 CSS transition）；
- 帧里的 `marks` 从"元素 id"改成"槽位下标"。

顺带的好处：交换型算法（冒泡/快排）看起来是两根柱子换高度，写回型（归并）看起来是某个槽位被覆盖——正好对应各自的真实语义。测试也改成只断言首末帧的元素集合，中间帧不管。

**教训**：可视化的状态模型要和算法的数据流对齐。交换型算法保留元素身份有意义，写回型没有——强行统一就会撞 key。

---

## 11. 详情页迷你画布一根柱子都不渲染

**现象**：详情页的迷你画布区域是空的，`document.querySelectorAll('.minicard .sortview rect').length` 返回 0，但控制台无报错。

**原因**：`SortView` 的外层是 `<div class="sortview-wrap">`，样式为 `flex: 1; min-height: 0`。它靠父容器是 flex 布局来分配高度；而 `.mini-stage` 只是个固定 `height: 220px` 的普通 div，里层 `flex: 1` 不生效，高度算出来是 0。ResizeObserver 报 `h = 0`，SVG 被 `w > 0 && h > 0` 的判断挡住，于是什么都不画。

**解决**：

```css
.mini-stage {
  height: 220px;
  display: flex;
  flex-direction: column;
}
.mini-stage .sortview-wrap {
  flex: 1;
  min-height: 0;
}
```

**教训**：`flex: 1` 只在 flex 容器里成立。组件被复用到新位置时，先确认外层是否还是那个布局上下文。

---

## 12. 伪代码面板把变量面板挤出屏幕，还多出横向滚动条

**现象**：归并的伪代码有 13 行，工作台右栏放不下，变量面板被顶出可视区；并且长行（`L ← a[lo..mid]; R ← a[mid+1..hi]`）撑出了横向滚动条，当前高亮行恰好被滚出视野。

**原因**：`.pseudo li` 用的 `white-space: pre` 不换行，长行撑宽；面板没有高度上限，行数一多就挤压兄弟节点。

**解决**：

- 面板封顶 `max-height: 320px; overflow-y: auto; overflow-x: hidden`；
- 长行改 `white-space: pre-wrap; overflow-wrap: anywhere`，保留缩进但允许折行；
- 组件里加一段 effect，在 `active` 变化时把当前行滚进可视区（`offsetTop` 比较，不用 `scrollIntoView`，避免连带滚动整个页面）。

**教训**：把"当前状态"高亮出来还不够，还得保证它真的在用户视野里。列表类面板一有滚动就必须配套自动跟随。

---

## 13. 用 PowerShell 批量改源文件，中文全变乱码

**现象**：用 `Get-Content -Raw` 读一个 `.tsx`、做两次字符串替换、再 `Set-Content` 写回。结果文件里的中文全变成 `鍚屼竴缁勮緭鍏ワ細` 这种乱码，`read` 工具直接报 `invalid UTF-8 text`。

**原因**：Windows PowerShell 的 `Set-Content` 默认按 ANSI（本机是 GBK）编码写入，而源文件是 UTF-8。读进来是对的，写出去就换了编码，整个文件报废。

**解决**：删掉重写，改用文件写入工具（它固定 UTF-8）。教训比修复更重要：

- **不要用 shell 命令做源码的字符串替换**，尤其是含中文的文件；
- 非要用 PowerShell，必须显式指定：`Set-Content -Encoding utf8`；
- 替换后立刻用 `read` 读一次确认，别等到构建才发现；
- TypeScript 对乱码中文不报错（它在字符串字面量里），`tsc` 是查不出来的。

**教训**：工具选错了，一次"顺手的小改动"就能毁掉一个文件。改源码用编辑工具，改数据用脚本。

---

## 14. 删一段 CSS，连带删掉了别的页面还在用的类

**现象**：首页改版后，使用指南页的三张卡片变成裸文字（无边框无背景），顶栏的「对比台」和「冒泡排序」退回浏览器默认的蓝色下划线链接。

**原因**：改版时把旧的「算法库」CSS 整段删掉了，那一段里除了 `.hero`、`.card`，还顺带住着 `.ghost.small` 和 `.crumb-link`——它们被指南页和顶栏共用。类名没删，规则没了，元素就退回浏览器默认样式。

**解决**：重新定义这两个类，并顺手把它们和「参考 ▾」按钮统一成同一套尺寸（32px 高、1px 边框、10px 圆角）：

```css
.ghost.small, a.ghost.small { height: 32px; padding: 0 14px; text-decoration: none; ... }
.crumb-link { color: var(--text); text-decoration: none; border-bottom: 1px dashed transparent; }
.crumb-link:hover { color: var(--accent); border-bottom-color: currentColor; }
```

**教训**：删 CSS 前先搜一遍类名在 TSX 里的引用，别只看这个类"当前页面还用不用"。同一个坑在本次开发里踩了两次（`.card` 和 `.ghost.small`），根因都是"按区块删 CSS，而不是按引用删"。

顺带一个观察：**裸 `<a>` 的默认样式在暗色站点里非常刺眼**（蓝色 + 下划线）。以后任何用作按钮/导航的 `<a>`，都必须显式写 `color` 和 `text-decoration`，别指望浏览器。

---

## 附：几条经验

1. **先量再猜**。第 4、5 条都是靠具体数字定位的（1953 对 2016；344px 对 551px），不是靠看代码。
2. **验证要用真实交付路径**。不要用 `vite dev` 的 HMR 结果当验收，那和 `dist/` 行为不同（第 1、7 条都是这么发现的）。
3. **测试要断言"可推出的常量"**。`n(n-1)/2 = 2016` 这种由算法定义直接推出的值，比"看起来有序"强得多。
4. **配置类的坑优先查版本**。pnpm、Vite 这类工具大版本之间会搬配置项位置（第 2 条）。
