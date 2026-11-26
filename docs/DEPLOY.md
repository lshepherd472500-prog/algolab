# 部署到 GitHub Pages

> 目标：拿到一个能直接发给别人的 `https://…` 地址。
> 全流程只有 **3 个需要账号的动作**，其余已经在仓库里准备好了。

## 已经准备好的（不用你动手）

| 项 | 状态 |
|---|---|
| `.gitignore` | 已排除 `node_modules/`、`dist/` |
| `vite.config.ts` | `base: './'`，子路径部署不会 404 |
| 路由 | 全 hash 路由，不需要服务器重写规则 |
| `.github/workflows/deploy.yml` | push 到 `main` 自动构建并发布 |
| `pnpm-workspace.yaml` | 已允许 esbuild 构建脚本（不加会卡在 CI 安装阶段） |
| 本地 git 仓库 | 已初始化、文件已暂存，等你的身份信息后提交 |

## 你需要做的三步

### 第一步：在 github.com 建一个空仓库

- 名字建议 `algolab`
- 选 **Public**（私有仓库发布 Pages 需要付费计划）
- **不要**勾选 "Add a README"、"Add .gitignore"、"Choose a license" —— 空仓库就行

### 第二步：把本地仓库推上去

在项目目录（`E:\ASheep'sBFS\TaskArea\Study\algolab`）里执行，把前两行换成你自己的名字和 GitHub 邮箱：

```powershell
git config user.name  "你的名字"
git config user.email "你的GitHub邮箱"
git commit -m "feat: AlgoLab 算法执行调试台"
git remote add origin https://github.com/你的用户名/algolab.git
git push -u origin main
```

首次 push 会弹浏览器让你授权，凭据由 GitHub 自己保管，不需要贴给任何人。

> 若这台机器上 `git` 不在 PATH 里，用完整路径：
> `& "E:\ASheep'sBFS\tools\mingit\cmd\git.exe" <命令>`

### 第三步：打开 Pages

- 仓库 → **Settings** → 左侧 **Pages**
- **Source** 选 **GitHub Actions**（不要选 "Deploy from a branch"）
- 回到 **Actions** 标签，看 `Deploy to GitHub Pages` 跑完（约 1 分钟）

## 得到的地址

- 仓库名是 `algolab` → `https://你的用户名.github.io/algolab/`
- 仓库名是 `你的用户名.github.io` → `https://你的用户名.github.io/`

两种都能用。第二种是根路径，第一种是子路径——`base: './'` 对两者都成立。

## 以后怎么更新

改完代码：

```powershell
git add -A
git commit -m "说明这次改了什么"
git push
```

推上去即自动重新部署，不用再碰 Pages 设置。

## 出问题怎么查

| 现象 | 原因 | 处理 |
|---|---|---|
| Actions 红在 Install 步骤 | pnpm 版本或 Node 版本不对 | workflow 里已锁 pnpm 11 / Node 22，改这两行即可 |
| 页面 404 | Pages 的 Source 选成了 branch | 改回 GitHub Actions |
| 页面白屏、控制台报 404 | 资源路径是绝对路径 | 检查 `vite.config.ts` 的 `base: './'` 没被改动 |
| 样式全丢 | 构建产物没上传 | 看 Actions 日志里 `Upload artifact` 是否成功 |
| 访问子路径 404 但根路径正常 | 仓库名和 base 不匹配 | 我们的产物用相对路径，理论上不会出现；若出现，检查是否用了 `<base href>` |

## 一个不需要 GitHub 的备选

只想马上拿到链接：把 `dist` 文件夹拖到 [app.netlify.com/drop](https://app.netlify.com/drop)，几秒出地址。
缺点是每次更新都要重新拖，长期维护还是 GitHub 这条路省事。
