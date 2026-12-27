# 开发说明

[使用说明](../README.zh.md) · [English README](../README.md)

构建使用 DSH 0.3.0-rc.1 和 Cordis 4.2，CI 使用 Node.js 24.24.0 与 pnpm 11.22.0。Git Graph 1.2.2 支持 DSH 0.2 和 0.3 全部已发布版本，以及 0.4.0 RC1。最低版本为 `0.2.0-rc.1`，不含 0.4 的 alpha 版。详见 [版本范围与实测记录](../README.zh.md#安装并打开)。设置 DSH_GRAPH_MULTI_DIR=1 可在 0.4.0-rc.1 上运行双目录 baseline 验收。Node.js 至少 24.9.0，且须符合所用 DSH 要求。

升级 SDK 时只固定开发依赖。旧 DSH 校验 SDK peer，新 DSH 优先校验 `engines.dsh` 并计入预发布版。普通 semver 对不同补丁版本的预发布包需要分别列出范围。修改声明后运行 `node scripts/verify-package.mjs`，并在各目标版本的隔离 Web 配置中验证同一份归档。

## 本地安装与自定义 profile

在源码目录生成安装包：

```powershell
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm pack --pack-destination .scratch/release
# 包名带 scope，产物文件名会随版本变化；从目录里取最新产出的那个，避免命令里写死版本号。
$pkg = Get-ChildItem .scratch/release/*.tgz | Sort-Object LastWriteTime | Select-Object -Last 1
dsh plugin --profile web add $pkg.FullName
dsh web
```

`pack` 会执行构建，包内包含 `lib/`，演示图片保留在线链接而不打入安装包，使用者从 GitHub 归档安装时无需本地构建。已有 `.tgz` 时可直接将包路径传给 `dsh plugin --profile web add`。更新已运行的 profile 前先停止它，安装后重启，加载新包。

首次安装到不存在的 `web` profile 时，CLI 会按 Web 模板创建它。自定义 Web profile 可以执行：

```powershell
dsh --profile my-web --from-default-profile web --dump-config
dsh plugin --profile my-web add $pkg.FullName
dsh --profile my-web
```

安装、启动和卸载必须使用同一个 profile 名称。

## 开发时的实时预览

`dsh-client-hmr` 每 500ms 轮询已安装插件的 `lib/client.js` 入口（`mtime`、`ctime` 与大小），产物一变就通过 `/plugins/events` 把新 bundle 推给已打开的页面并**热替换该插件**——不需要发布、不需要刷新页面、不需要重启 Host。被替换插件内的 React 状态会重置，会话与工作区状态保留。Host 半侧（`lib/index.js`）只在 Host 启动时加载一次，所以**宿主侧改动必须重启**。

不要用软链方式安装（`dsh plugin --profile web add file:<目录>`）。本插件 Host 半侧在运行时真实 import `@deepseek-ai/dsh-typert-protocol` 与 `@deepseek-ai/dsh-tools`，软链会让 Node 从本工作区的 `node_modules` 解析出第二份协议模块实例。正确做法是保留 profile 里的安装副本，把构建产物同步进去：

```powershell
pnpm run dev
```

`scripts/dev.mjs` 构建后在安装目录旁准备完整副本，再整目录替换。打包产物复制失败时保留已安装版本。第二次重命名失败时恢复上一版，若文件系统也拒绝恢复，日志会给出备份路径。脚本监听 `src/`、`locale/`、`cordis.patch.yml` 和 `package.json`。侧栏界面字典来自 `src/client/locales.ts`。

默认自动发现 `~/.dsh/profiles/*/node_modules/@whiteplusms/dsh-git-graph`，也可以通过 `DSH_PLUGIN_DIR` 指定安装位置。

```powershell
$env:DSH_PLUGIN_DIR = 'C:\Users\me\.dsh\profiles\my-web\node_modules\@whiteplusms\dsh-git-graph'
pnpm run dev
```

| 改了什么 | 生效方式 |
| --- | --- |
| `src/client/**` | 构建同步后约 500ms 内热替换，无需刷新页面 |
| `src/*.ts`（Host 半侧）、`cordis.patch.yml`、`package.json` | 重启 `dsh web` |

热替换失败**不会回滚**旧 bundle。失败会显示在 **设置 → 插件 → 插件列表**，可在那里重试；刷新页面也会重新加载。恢复到发布版只需重新执行一次 `dsh plugin --profile web add <Release 包地址>`。

## 构建与客户端接入

```powershell
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
```

构建生成独立 Host 和浏览器端产物到 `lib/`，安装包不要求检出 Harness monorepo。根 TypeScript solution 分别引用 Host、Client 和测试程序。客户端通过 Cordis effect、类型化本地化及 DSH 原生侧栏服务注册，并使用目标版本的主题别名。

源码与 `lib/` 产物需要一起提交，供 GitHub 标签归档安装；不保留旧 DSH API 兼容分支。

npm 包名、Host 导出名和浏览器模块注册 ID 都是 `@whiteplusms/dsh-git-graph`。侧栏标题和插件列表显示短名 `dsh-git-graph`。修改注册名称后须重新生成 `lib/`，再打包安装。

## 发布 GitHub Release 成品包

同步 `package.json` 版本、源码、`lib/` 和 `CHANGELOG.md` 后，将以 `release:` 开头的发布提交合入 `master`，例如 `release: <版本号>`。也可在 GitHub Actions 网页手动运行 `Package release`。

`.github/workflows/release.yml` 先执行类型检查和测试，通过后运行 `pnpm pack`，成功后以本次提交创建对应版本标签与 Release，附带含 `lib/` 的版本化 `.tgz`、供市场跟随最新版本的固定名 `dsh-git-graph.tgz` 和 `SHA256SUMS.txt`；发布说明取自 `CHANGELOG.md` 的当前版本。普通提交不会发布，已发布版本不会被覆盖。检查 Actions 成功且附件可下载后，再用 README 中的地址安装。该过程不自动完成市场目录收录。

## 发布到 npm

插件以 `@whiteplusms/dsh-git-graph` 发布到 npm。市场目录（`awesome-dsh-plugin`）用 npm 近 30 天下载量作为卡片上的 ↓ 数字，且只在该目录条目的 npm 映射能对上时显示；映射由目录 CI 依据仓库根 `package.json` 的 `name` 与 `repository` 归档关系判定，因此这两个字段不能各自漂移：

- `name` 必须是本仓库实际发布的包名（**不要**用无 scope 的 `dsh-git-graph`，该名属于 `enoughpower` 的另一个插件）。
- `repository.url` 必须指回 `https://github.com/WhitePlusMS/dsh-git-graph`，否则目录不会把该 npm 包映射到本条目，卡片只显示 ★。

发布前在本机确认产物与包名一致：

```powershell
node scripts/build.mjs      # 客户端 bundle 的注册 id 由 package.json 的 name 派生
npm pack --dry-run          # 确认 cordis.patch.yml、lib/、locale/ 都在包内，且体积远小于 1 MiB
```

后续版本跟随 Release 一起发：把版本号同步到 `package.json`、`CHANGELOG.md` 与 `lib/`，在 `release.yml` 的 `package` 任务末尾由 CI 执行 `npm publish`（需要在仓库 Secrets 中配置 `NPM_TOKEN`）。npm 上已发布的版本号不可复用，重发前先提升版本号。

未配置 `NPM_TOKEN` 时，工作流会跳过 npm 发布。请下载并校验 GitHub Release 的版本化附件，再使用已登录的发布账号执行 `npm publish ./dsh-git-graph-<版本号>.tgz --access public`。用 `npm view @whiteplusms/dsh-git-graph@latest version` 和 `npm pack @whiteplusms/dsh-git-graph@<版本号> --ignore-scripts` 核对版本及下载内容。

如果已配置令牌且 GitHub Release 已成功，但 npm 步骤失败，可以重跑原提交。工作流先核对现有 Release 的标签提交、两份安装包和 SHA256 清单，确认一致后继续 npm 步骤。

## 同版本重建

同版本重建可以手动运行 `Package release` 并选择 `rebuild`，也可用 `rebuild:` 开头的提交触发。GitHub 预发布标签为 `v<版本>-build.<提交前 12 位>`，包内版本保持原值。按该发布页的明确地址安装并重启 DSH。市场的 `latest/download` 链接继续指向正式版本。

## Git 数据与路径处理

Host 通过固定、不经过 shell 的 subprocess 参数读取 Git 数据，采用字面路径匹配，禁用可选索引更新和对象惰性获取。部分克隆缺少对象时提示使用完整本地历史。界面按需读取仓库状态、HEAD、有界历史、提交详情、文件 Diff、工作区变更和提交比较。历史文件查看器使用 `readFileDiff` 读取带原始 hunk 的统一 Diff，使用 `readFile` 按需读取完整原文，两个接口沿用 domain DTO 与 `RemoteResult`。

`readFileDiff` 接收 `hash`、仓库相对 `path` 及可选 `baseHash`。明确基准时比较两端树，不使用 merge-base；未指定时比较目标与首父提交，根提交比较空树。两端变更列表决定文件状态和重命名前后的路径，即使目标最后一次提交未修改该文件也能读取范围 Diff。`readFile` 只接收 `hash` / `path`，单文件上限为 1 MiB；新增、删除、重命名读取各自存在的一端，空文件、二进制和超限分别展示。

侧栏通过 `repositories` 获取会话主仓库、子模块及工作区内的其他仓库。未初始化的子模块置灰。刷新或重新打开侧栏时重新发现仓库，切换仓库时取消旧视图的请求。

侧栏读取时传入 `{ repository, input }`，无需业务参数时只传 `{ repository }`。文件 `path` 相对于选中仓库。请直接使用 Host 返回的仓库标识。

| `repository` | Host 如何定位仓库 |
| --- | --- |
| `null` | 使用当前会话工作目录。 |
| `sub:modules/api` | 相对于主仓库根目录，核对索引中的 gitlink 和子模块工作树。 |
| `ws:services/api` | 相对于会话工作区，核对路径位于工作区内且指向独立的工作树根目录。 |

图快照的 `path` 为 Git 工作树根目录，`branches` 与 `searchTruncated` 为必填字段；显示设置和头像缓存使用这一仓库身份。搜索多取一条判断是否达到 2000 条扫描预算；即使匹配为空，截断仍会明确呈现。文件请求必须使用仓库相对路径；绝对路径和仓库外路径被拒绝。非 Git 目录和无提交仓库有独立空状态；无提交仓库仍可查看暂存文件。

Host 按 Git 共享目录协调侧栏写入。关联 worktree 共享分支和 Tag，各自保留 HEAD。覆盖 Tag 使用旧对象比较，推送和合并使用确认时的对象。Stash 在 files 存储格式下锁定引用后再次校验要删除的记录。使用 reftable 的仓库仍可在侧栏应用 Stash，管理会删除记录的操作需通过 Git 完成。Tag 归档按字节流读取，单项上限 8 MiB，同时最多生成两项。

同源页面通过 IndexedDB 事务串行更新文件审阅进度，浏览器禁用持久存储时仍可在当前页内标记文件。

独立模型工具 `git_graph` 的参数如下：

```text
git_graph({
  path?: string,          // 仓库目录，默认当前会话工作区
  max_commits?: number,   // 1..2000 的整数，默认 100
  all?: boolean,          // 包含所有可达 refs，默认 true
  first_parent?: boolean, // 只跟随首父提交，默认 false
  glob?: string[],        // 分支名通配符（OR），最多 64 项，有效过滤条件优先于 all
  search?: string,        // Hash、主题、作者、邮箱、引用名、日期；扫描上限 2000
  sort?: string           // date、author-date、topological，默认 date
})
```

模型工具的 `path` 仅作为 Git subprocess 工作目录，不拼接到 shell 命令。提交数据显示姓名和邮箱时采用 Git mailmap，记录作者日期与提交者日期；引用合并依据实际远端名称和同一提交上的本地分支名。

## 真实头像

每仓库默认使用本地首字母。只读取用户明确设置的 onlineAvatarsEnabled，旧 showAvatars 值不授权联网。开启后浏览器只提交当前会话的提交 Hash 和头像来源；Host 从 Git 读取原始 / mailmap 作者身份。取图顺序为：GitHub noreply 邮箱（`<id>+user@users.noreply.github.com` 直接取账号头像）→ 仓库所在 Git 服务（`{remote 的 origin}/avatar/<邮箱md5>`，Gitea/Gogs 的 Gravatar 兼容接口，未命中再试 SHA256）→ GitHub 公开提交（仅 `github.com` 远端，用原始作者邮箱）→ Gravatar（映射邮箱的 SHA-256 摘要）。浏览器接收栅格图片数据 URL。

请求只允许已知域名、仓库自身 origin 及 `/avatar/<32~64 位十六进制>` 路径；跨服务重定向被拒绝，remote 中带账号密码时直接忽略该来源。缓存最多 128 条，成功缓存 24 小时、失败缓存 15 分钟；缓存仅存在于 Host 内存，重启清空，不写仓库文件。关闭头像、切换仓库或来源会取消旧请求，失败使用首字母头像。域名、大小、时间、并发限制及实际联网验证范围见[显示功能报告](DISPLAY_TEST_REPORT.md)与[0.5.2 验收记录](REFS_AVATAR_TEST_REPORT.md)。

## 引用显示与行高

提交行的引用不再折叠为「+N」：徽标保持原尺寸，放不下时在容器内换行；说明文字使用 `flex: 1 1 0` 与 `min-width: min(14ch, 100%)`，能保留一行就保留一行，挤不下才整行下移，行高随内容增长。因此行高不是常量：`GitGraphContent` 用 `useLayoutEffect` + `ResizeObserver` 量出每行（含未提交行、行内展开面板）的 `top` / `height`，`GraphSvg` 的顶点、连线按这份实测数据定位。分支和 Tag 随提交说明换行。`ResizeObserver` 同时监听 `[data-commit-hash]` 与 `[data-inline-details]`，异步文件内容加载或折叠引起的详情高度变化也会重新测量；新增可折叠内容不需要单独上报空档高度。

## 设置面板

设置入口位于顶栏，点击打开下拉面板，再次点击或按 Esc 收起。仓库、分支、筛选和设置共用单一浮层状态。下拉容器以顶栏为定位基准，设置面板最大高度为 `min(72vh, 540px)`，内容区可滚动，底部「恢复默认显示 / 关闭设置」保持可见。

面板按引用、日期、作者与头像、显示列、图形分为五组；用 `repeat(auto-fit, minmax(200px, 1fr))` 自适应列数，容器达到 500px 时图形组跨两列。保留 `data-settings-panel` 定位属性，以及实际构建标识与行高测量诊断信息。


## 验收依据

从 0.6.0 起，测试源码随仓库交付；`pnpm test` 自动发现 `tests/**/*.test.ts` / `tests/**/*.test.tsx`。PR 与 master 推送执行类型检查和测试，发布任务必须等待验证通过。历史验收数字仍按各版本当时的证据记录。

| 验收阶段 | 自动测试 | 浏览器检查 | 详细报告 |
| --- | --- | --- | --- |
| 0.7.0 直接子模块 | 33 项通过 | 真实 DSH 中验证标准子模块、未初始化置灰、刷新，以及实际 MinerU 提交和 Diff | [0.7.0 发布记录](../CHANGELOG.md#070--2026-11-13) |
| 0.6.2 的 DSH 0.2.2-rc.1 适配 | 31 项通过 | 真实 DSH 右侧栏、Git Diff 与受控模型工具通过 | [验收记录](DSH_0.2.2_RC1_TEST_REPORT.md) |
| DSH 0.2 适配 | 78 项通过 | 48 项通过 | [DSH 适配报告](DSH_0.2_TEST_REPORT.md) |
| 0.3.0 的 P0 显示优化 | 88 项通过 | 56 项通过 | [P0 报告](P0_TEST_REPORT.md) |
| 0.4.0 的显示更新 | 106 项通过 | 26 项通过 | [显示功能报告](DISPLAY_TEST_REPORT.md) |
| 0.5.0 的两提交 Diff 与完整原文 | 115 项通过 | 18 项通过 | [提交比较与原文报告](COMPARE_SOURCE_TEST_REPORT.md) |
| 0.5.2 的引用显示、头像来源与子目录 Diff | 回归 6 项 + 校验 30 项通过 | 未执行（改用组件级渲染测量） | [引用与头像验收记录](REFS_AVATAR_TEST_REPORT.md) |
| 0.5.3 的设置面板重排 | 回归 6 项通过 | 未执行（三种宽度的组件级渲染截图核对） | 见[版本说明](../CHANGELOG.md) |
| 0.6.0 的分支导航与读取修复 | 31 项通过 | 真实 DSH 中 23 次逐态坐标测量通过，最大偏差 0.5px | [修复与验证记录](ARCHITECTURE_FIX_REPORT_20261022.md) |

各阶段数量不相加。P0 验收时临时包为 0.1.0，后纳入 0.3.0；0.4.0 显示实现验收时临时包仍为 0.3.0；0.5.0 比较与原文实现验收时临时包仍为 0.4.0。0.5.2 与 0.5.3 的验收在检出中缺少历史测试集的情况下进行，未重做真实 DSH 浏览器检查。版本调整另行通过类型检查、构建和打包，未因版本号变化重复浏览器验收。正式版本记录见[版本说明](../CHANGELOG.md)。
