# Changelog

## 1.2.2 — 2026-12-27

- 同一安装包支持 DSH 0.2 和 0.3 全部已发布版本（最低 `0.2.0-rc.1`），新增 DSH `0.4.0-rc.1` 和 Cordis 4.3 支持，不含 DSH 0.4 alpha 版。复用仓库切换器显示当前工作区的额外目录，按路径区分同名仓库，操作前重新核对目录。
- Added DSH 0.4.0 RC1 and Cordis 4.3 support in the same package as all published DSH 0.2 and 0.3 releases (minimum `0.2.0-rc.1`). DSH 0.4 alpha builds are excluded. The picker includes additional workspace directories, identifies repositories by path and rechecks membership before operations.

## 1.2.1 — 2026-12-15

- 修复提交、逐行追溯、恢复文件、删除分支和 PR/MR 弹窗背景透明的问题。弹窗现在继承 Git Graph 面板的主题颜色，图谱文字不会再透过弹窗。Git 操作与安装命令保持不变。
- Fixed transparent backgrounds in commit, blame, restore, branch deletion and pull request dialogs. Dialogs now inherit the sidebar theme. Git operations and installation commands are unchanged.
- [中文操作实录](https://whiteplusms.github.io/zh/dsh-git-graph/#features) · [Video walkthroughs](https://whiteplusms.github.io/dsh-git-graph/#features)

## 1.2.0 — 2026-12-14

- 重排工具栏、设置和提交详情，支持拖动详情高度、浏览文件历史、展开差异上下文和自动刷新。筛选支持分支规则与预设，修复快速切换引用类型时显示旧结果的问题。
- 新增上游领先和落后计数、空白差异选项、逐行追溯和图片对比。
- 可预览并恢复单个历史文件到工作区、撤销恢复、删除本地分支，以及打开 PR 或 MR 创建页。
- 新增暂存、取消暂存、提交和修改上次提交。写操作由用户在侧栏发起，模型工具保持只读。

- The redesigned sidebar adds resizable commit details, file history, expandable diff context and automatic refresh. Filters support branch presets and keep pending results when switching reference types.
- Inspect upstream counts, ignore whitespace, trace line authors and compare images.
- Preview and restore a historical file without changing the index, undo a restore, delete a local branch or open a PR or MR creation page.
- Stage, unstage, commit and amend in the sidebar. The model tool remains read-only.

## 1.0.5 — 2026-12-14

- 从 DSH 0.2.0-rc.1 到 0.3 系列共用同一份插件包与安装命令。恢复宿主依赖兼容范围，保留现有 Git 操作和模型只读权限。
- Git Graph now supports DSH 0.2 starting at 0.2.0-rc.1 and DSH 0.3 in one package. Git operations and read-only model access are unchanged.

## 1.0.4 — 2026-12-14

- 修正中英文插件简介和侧栏入口。用户可在侧栏执行 Git 操作，模型的 `git_graph` 工具保持只读。
- 更新 npm 描述、关键词与中英文安装指南，补充分支操作、代码审阅、版本选择等常见问题，修复文档导航。Git 功能和权限未变。
- 补充 reftable 仓库的 Stash 操作限制和 Tag 归档限制，纠正仓库标识、模块名称和提交数量上限。新增中英术语表与 AI 阅读指南，标注历史资料。
- 模型工具提示补全 `glob`、`search` 和 `sort`，参数和只读权限不变。

## 1.0.3 — 2026-12-14

- 适配 DSH 0.3.0-rc.1 与 Cordis 4.2，同步 Node.js 运行要求。该版仅支持 DSH 0.3.0-rc.1。

## 1.0.2 — 2026-12-08

- 修复侧栏删除、弹出 Stash 和从 Stash 创建分支时的序号解析。普通仓库按已确认的对象操作，弹出发生冲突时保留条目。reftable 仓库提供应用和复制操作。
- 单独推送分支时只发送所选分支。推送同名分支与 Tag 时可准确指定 Tag，远端 Tag 在确认后有变化时会拒绝删除。
- 工作区子模块 Diff 显示新旧提交，文件 Diff 保留 CRLF 行尾。改进长历史图谱的连线和显示。
- 修复多标签页同时审阅文件时可能漏记进度的问题。修正最近 Tag 的跨时区排序、工单链接占位符校验和手动仓库达到上限时的提示。

## 1.0.1 — 2026-12-04

- 修复窄侧栏中的布局问题，分支右键菜单现在可以用方向键选中筛选命令。
- 修正提交行 Tag 徽标的操作提示，并在后续操作时清理过期的成功或错误提示。
- 修复不自动提交的 Cherry-pick 发生冲突时的操作状态，校验远端清理选项组合。
- 浏览器实测记录见 [Git Graph 侧边栏测试报告](docs/UI_CLICK_TEST_20261204.md)。

## 1.0.0 — 2026-12-03

- 在 DSH Web 中切换多个 Git 仓库，按仓库恢复分页和分支筛选；从提交或比较详情逐文件查看 Diff、保存审阅进度。
- 从图谱操作分支与 Tag，执行 Fetch、Pull、推送、合并、Cherry-pick 和 Revert。Stash 支持保存、查看文件、应用、弹出、建分支与删除。
- Tag 覆盖确认绑定用户看到的旧对象；同一工作树中的并发请求分别核对确认条件。Pull 成功后若图谱刷新失败，可单独重试刷新。
- 在线头像由用户按仓库开启；提交关系在行内详情按需查询。

## 0.7.2 — 2026-11-28

- 插件改为以 scoped 包名 `@whiteplusms/dsh-git-graph` 发布到 npm，可用 `dsh plugin --profile web add @whiteplusms/dsh-git-graph` 安装；GitHub Release 成品包继续提供。无 scope 的 `dsh-git-graph` 属于另一个插件，本项目不再使用该名字发布。
- Loader 名称、Typert 命名空间和客户端 bundle id 改为跟随 `package.json` 的包名，`verify-package` 的身份断言继续成立。组合包行 ID 仍为 `dsh-git-graph`，既有安装升级后不受影响。
- 正式发布时由 CI 同步发布 npm；未配置 `NPM_TOKEN` 或该版本已存在时自动跳过，不影响 GitHub Release。
- 修复 DSH 过滤继承环境变量 `GIT_CONFIG_KEY_n`、但保留 `GIT_CONFIG_COUNT` 时 Git 读取失败的问题，并补充回归测试。
- 兼容范围明确为 DSH `>=0.2.2-rc.1 <0.3.0`，更新后重启 DSH。

验证：TypeScript、85 项自动测试、构建与打包校验通过；实际安装的 DSH 0.2.2-rc.5 中验证侧栏图谱、子模块切换与文件 Diff。

### English

- Publish to npm as the scoped package `@whiteplusms/dsh-git-graph`, installable with `dsh plugin --profile web add @whiteplusms/dsh-git-graph`; the GitHub Release archive stays available. The unscoped `dsh-git-graph` name belongs to another plugin and is no longer used for publishing.
- The Loader name, Typert namespace and client bundle id now follow the `package.json` name, keeping the `verify-package` identity assertions valid. The bundle row id remains `dsh-git-graph`, so existing installations upgrade in place.
- CI publishes to npm on a release, skipping automatically when `NPM_TOKEN` is absent or the version already exists, so the GitHub Release is never blocked.
- Fix Git reads failing when DSH filters inherited `GIT_CONFIG_KEY_n` variables while keeping `GIT_CONFIG_COUNT`, with a regression test.
- Declare the supported range as DSH `>=0.2.2-rc.1 <0.3.0`; restart DSH after updating.

Verified by TypeScript, 85 automated tests, and build plus archive checks; graph rendering, submodule switching and file diffs checked with a real DSH 0.2.2-rc.5 installation.

## 0.7.1 — 2026-11-15

- 安装包移除演示图片，保留插件运行文件与文档；文档图片改为在线地址，降低慢网络下下载超时的风险。
- 保留固定的 Release 安装地址；发布流程检查包体大小、固定名附件和实际下载内容。
- 包含 0.7.0 重建版的 Git 读取、图谱和交互修复。

### English

- Exclude demonstration images from the install archive while retaining runtime files and online documentation images, reducing download size.
- Keep the stable Release URL and verify archive size and the published fixed-name download in CI.
- Include the Git reading, graph, and interaction fixes from the 0.7.0 rebuild.

## 0.7.0 rebuild — 2026-11-14

- Git 读取保留本地对象库，缺失父提交或原文对象时提示；修复浅克隆、重命名 Diff、工作区状态与冲突，并支持 SHA-256 仓库。
- 修复分支聚焦、分页、查找、比较基准、图谱和键盘导航。图谱引用可水平滚动，仓库设置按路径隔离。
- 模型输出报告搜索截断与父级。头像跨请求复用并限制并发，临时故障可重试。
- CI 校验实际安装包，GitHub 预发布使用提交专属标签，安装包仍为 `0.7.0`。

### English

- Keep Git reads local and report missing objects. Correct shallow history, rename and working-tree diffs, and support SHA-256 repositories.
- Fix branch focus, pagination, find, comparison, graph rendering and keyboard navigation. Graph references can scroll horizontally, and preferences follow the working tree.
- Report search truncation and parents in tool output. Share in-flight avatar requests and retry temporary provider failures.
- Verify the package archive in CI. The GitHub prerelease uses a commit-specific tag and retains package version `0.7.0`.

## 0.7.0 — 2026-11-13

- 在 DSH 右侧栏自动发现直接 Git 子模块，通过顶栏仓库菜单切换主仓库和子模块。提交图、详情、文件 Diff、历史原文和工作区状态随仓库切换。
- 未初始化的子模块置灰，初始化后可刷新。也支持已被主仓库索引记录、且有独立本地 Git 工作树的内嵌仓库，即使主仓库缺少 `.gitmodules`。
- 继续适配 DSH **0.2.2-rc.1** 和 Node.js **24.9+**。更新后重启 DSH。

验证：TypeScript、33 项自动测试和构建通过。真实 DSH 中验证标准子模块发现与切换，并从现有主仓库切到 MinerU 查看实际提交和文件 Diff。覆盖直接子模块。

### English

- Discover direct Git submodules and switch between them and the main repository from the DSH sidebar. The graph, details, file diff, historical source, and working-tree status follow the selected repository.
- Uninitialized submodules are listed but disabled. Refresh after initializing one. Tracked embedded repositories with their own local Git worktree are also discoverable when `.gitmodules` is absent.
- Targets DSH **0.2.2-rc.1** and Node.js **24.9+**. Restart DSH after updating.

Validation: TypeScript checks, 33 tests, and the build passed. Tested standard submodule discovery and switching in a real DSH session, and opened a real MinerU commit and file diff from its containing repository. This release covers direct submodules.

## 0.6.2 — 2026-11-12

- 适配 DSH **0.2.2-rc.1**、Cordis **4.1.0** 和 Node.js **24.9+**；本版本不声明兼容旧版 DSH。
- 发布包同时提供版本化文件名和固定文件名，后者供市场通过 `latest/download` 跟随最新版本；两个文件均纳入 SHA-256 校验。

验证：Node 24.22.1 下 TypeScript 检查、31 项自动测试和构建通过；真实 DSH Host 加载插件，右侧栏读取测试仓库的提交、工作区状态及文件 Diff；可控模型适配器通过真实 Agent 调用 `git_graph` 并收到结果。未使用真实模型，详情见[验收记录](docs/DSH_0.2.2_RC1_TEST_REPORT.md)。

### English

- Target DSH **0.2.2-rc.1**, Cordis **4.1.0**, and Node.js **24.9+**. Older DSH versions are not declared compatible.
- Publish both a versioned archive and a fixed-name archive for marketplace `latest/download` links, with SHA-256 checksums for both.

Validation: TypeScript checks, 31 tests, and the build passed on Node 24.22.1. The plugin loaded in a real DSH Host; its sidebar read fixture commits, working-tree status, and a file diff. A deterministic adapter drove the real Agent to invoke `git_graph` and receive its result; no real model was used. See the [validation record](docs/DSH_0.2.2_RC1_TEST_REPORT.md).


## 0.6.1 — 2026-11-04

- 适配 DSH **0.2.1-rc.5**：更新运行时要求及 DSH peer、开发依赖，并将 Cordis 升级至 **4.0.5**。本版本不声明兼容旧版 DSH。
- 更新双语 README、开发说明及机器摘要中的版本和安装地址。

验证：TypeScript 类型检查、31 项自动测试、构建及 peer 依赖检查通过；本机 DSH 配置加载检查通过。本次未进行真实 DSH 浏览器功能验收。

### English

- Target DSH **0.2.1-rc.5** and update DSH dependencies and Cordis to **4.0.5**. Older DSH versions are not declared compatible.
- Update both READMEs, development documentation, and machine-readable installation details.

Validation: TypeScript checks, 31 automated tests, the build, and peer dependency checks passed. The local DSH profile configuration loaded the bundle. Browser functionality was not revalidated for this release.

## 0.6.0 — 2026-10-22

- **只读分支导航与顶栏下拉**：本地 / 远端分支分组、名称筛选、精确聚焦并定位分支最新提交；分支、筛选、设置从顶栏打开，重复点击或 Esc 可收起，不改写工作区或引用。
- **展开后图形对齐**：监听行内详情区域的实际高度变化。提交详情、历史文件 Diff、未提交列表和文件 Diff 加载、展开或收起后，节点与提交标题保持对齐。
- **数据与搜索修复**：Host / Client / 模型工具的分支与搜索截断契约一致；搜索仍最多扫描 2000 条，但明确提示未扫描的历史。保留引用名中的逗号，分支 glob 使用 Git 原生语义，详情 / 比较 / 工作区纳入文件类型变化，修正 porcelain 重命名目标路径。
- **按需读取与刷新**：切换、关闭或卸载视图会取消旧读取；标签 / Stash 展开时才请求，标签详情合并为一次 Git 命令。比较刷新重新读取数据并保留基准选择。
- **仓库身份与交付**：同一 Git 工作树的根目录 / 子目录会话共用显示设置和头像缓存身份。测试源码随仓库交付，CI 校验类型和测试通过后才打包发布。双语 README、安装地址与机器摘要同步更新。

适配 DSH **0.2.0-rc.2**，继续仅通过本仓库 GitHub Release 成品包分发，不发布到同名 npm 项目。升级后请重启同一 profile 的 DSH，确保 Host / Client 严格契约同时生效；原先按子目录保存的显示设置不迁移。

验证：Host / Client / 测试三个 TypeScript 程序检查通过，4 个测试文件共 **31 项**通过；真实 DSH 页面 **23 次**逐态坐标测量通过，41 个节点和分支聚焦后的 35 个节点最大偏差不超过 **0.5px**，并确认旧详情请求取消、metadata 按需读取、比较刷新保留基准。2001 条历史的搜索截断由真实 Git 回归覆盖。详细范围见[修复与验证记录](https://github.com/WhitePlusMS/dsh-git-graph/blob/v0.6.0/docs/ARCHITECTURE_FIX_REPORT_20261022.md)。

### English

- Add read-only branch navigation with local/remote groups, name search, exact history focus, and tip location. Branch, filter, and settings controls open as top-bar dropdowns; repeated clicks or Escape close them.
- Observe inline detail height changes so graph nodes remain aligned while commit details, historical diffs, and uncommitted changes load, expand, or collapse.
- Align Host, Client, and tool data contracts. Report when the 2,000-commit search budget leaves earlier history unscanned; preserve commas in reference names, use native Git branch patterns, include file type changes, and correct porcelain rename destinations.
- Cancel obsolete reads when views change or close. Fetch tag/stash metadata only on expansion and read all tag details in one Git command. Refresh comparisons without resetting the selected base.
- Share repository settings across root/subdirectory sessions in one worktree. Include regression tests in Git and require typecheck/tests before CI packaging. Update both READMEs, installation links, and the machine-readable summary.

Requires DSH **0.2.0-rc.2**. Install from this repository's GitHub Release, not the unrelated npm package. Restart the same DSH profile after updating; old subdirectory-specific settings are not migrated.

Validation: three TypeScript programs and **31 tests** passed; **23 real-DSH layout checks** passed with a maximum node offset of **0.5px**, including branch focus, cancellation, lazy metadata, and comparison refresh. A real 2,001-commit Git fixture covers search truncation. See the [validation record](https://github.com/WhitePlusMS/dsh-git-graph/blob/v0.6.0/docs/ARCHITECTURE_FIX_REPORT_20261022.md).

## 0.5.3 — 2026-10-21

- **设置面板重排**：原来把 15 个控件平铺成三四行的做法改为按问题分组的栅格——引用、日期、作者与头像、提交列表、图形各自成组，组内标题在左、控件在右对齐，控件宽度不再随文字抖动。宽度够时三列并排，变窄依次降到两列、一列；图形三项横向展开并跨列，行末不留空洞。
- **高度可控**：去掉原来 200px 高的滚动小窗。常规宽度下整块约 150–200px 一次看全，只有面板真的很窄时才滚动，且「恢复默认显示 / 关闭设置」固定在底部，不随内容滚走。
- **状态与文案**：工具栏「设置」「查找」用按下态标出对应面板已展开；头像来源改为「自动获取 / 仅 Gravatar」，窄列下不再被截断，完整取值顺序由面板底部的说明承担。

适配 DSH **0.2.0-rc.2**，设置项本身与按仓库保存的语义均未改动。

验证：三个 TypeScript 程序类型检查通过，`lib/` 已重新构建；组件级渲染在 872 / 560 / 360 px 三种宽度下截图核对（三个宽度见[872](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/settings-panel-872-0.5.3.png)、[560](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/settings-panel-560-0.5.3.png)、[360](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/settings-panel-360-0.5.3.png)），面板与图形区无重叠，窄宽度时底部按钮固定可见；本次未触及的提交行图形对齐复测 6 行顶点偏差仍为 0。未在真实 DSH 中做点击验收，上述截图来自组件级 demo，仅以 DSH 深色主题变量近似配色。

### English

- Rebuild the settings panel as a grid of named groups — references, dates, author and avatars, commit list, graph. Captions share one column and controls another, so values no longer shift with the label text; three columns on a wide pane, two and then one as it narrows, with the graph row spreading over the remaining columns instead of leaving a gap.
- Remove the old 200px scrolling box. At normal widths the whole panel fits in roughly 150–200px and only scrolls when the pane is genuinely narrow, where the reset and close actions stay pinned to the bottom.
- The Settings and Find buttons now show a pressed state while their panel is open, and the avatar source reads "Automatic" / "Gravatar only" so it is not clipped in a narrow column; the full lookup order stays in the note under the groups.

Requires DSH **0.2.0-rc.2**. No setting was added or removed, and settings are still stored per repository.

## 0.5.2 — 2026-10-21

- **文件 Diff 路径修正**：会话工作目录位于仓库子目录时，文件 Diff 不再匹配错路径。此前 `git diff` 静默返回空，界面显示「该文件在工作区没有行级变更」，旁边却仍是正确的增删行数；现在先按 `rev-parse --show-toplevel` 取仓库根再校验路径并读取，未提交变更、未跟踪文件与提交内文件 Diff 一并修正。
- **引用全量显示**：提交行不再用「+N」折叠引用。徽标保持原尺寸，放不下时换行；说明文字能留一行就留一行，挤不下才整行下移，行高随之增长。
- **图形跟随实测行高**：图列按每行实际高度绘制顶点与连线（含未提交行与行内展开面板），`引用对齐 = graph` 模式按最宽标签动态预留列宽，标签不再被压成图标。
- **头像来源扩充**：新增仓库所在 Git 服务（Gitea/Gogs 的 `/avatar/<md5>`，含 SHA256 回退）与 GitHub noreply 邮箱直取；查不到时首字母提示区分「没有公开头像」与「加载失败」。

适配 DSH **0.2.0-rc.2**。头像请求仍限制在固定域名、仓库自身 origin 与 `/avatar/<32~64 位十六进制>` 路径，跨服务重定向与带凭据的 remote 被拒绝。

验证：三个 TypeScript 程序类型检查通过；新增的仓库子目录 Diff 回归测试 6 项通过；Git 读取校验 12 项、头像解析校验 18 项通过；组件级渲染逐行核对图形顶点与行中心偏差为 0。本次未在真实 DSH 中重做浏览器点击验收，详见[验收记录](docs/REFS_AVATAR_TEST_REPORT.md)。

### English

- Fix file diffs when the session working directory is a subdirectory of the repository: resolve the path against `rev-parse --show-toplevel` instead of reading with a pathspec that no longer matches. Previously the diff silently came back empty while the `+14 −2` counters stayed correct.
- Show every reference on a commit row instead of collapsing the rest into `+N`; chips keep their size and wrap, and the subject moves to its own line only when a readable slice no longer fits.
- Draw the graph from measured row heights (including the working-tree row and inline panels), and reserve the widest label width for the graph-aligned layout so labels are no longer squeezed into icons.
- Resolve avatars from the repository's own Git service (Gitea/Gogs `/avatar/<md5>`, with an SHA256 fallback) and from GitHub noreply addresses; initials now explain whether an avatar is missing or the request failed.

Requires DSH **0.2.0-rc.2**. Avatar requests stay limited to known hosts, the repository's own origin, and `/avatar/<32-64 hex>` paths; cross-provider redirects and remotes with embedded credentials are refused.

## 0.5.1 — 2026-10-19

- **命名修正**：组合包注册 ID、Host 插件名称、中英文侧栏标题与插件元数据统一为 `dsh-git-graph`，移除早期的 `ui-git-graph` 注册标识。
- **安装说明**：中英文 README 补充 DSH 官方文档、安装检查、同一 profile 约定，以及失效本地目录链接的 remove / add 重装步骤。
- **发布包**：GitHub Actions 检查和打包成功后自动创建 Release，附带预构建 `.tgz` 与 SHA-256 校验文件，可直接通过 DSH 插件页面或 CLI 安装。

适配 DSH **0.2.0-rc.2**。npm 包名仍为 `dsh-git-graph`。

### English

- Use `dsh-git-graph` for the bundle row, Host plugin name, sidebar titles, and plugin metadata.
- Clarify the official DSH installation workflow, verification, profile selection, and reinstallation after a local checkout moves or is deleted.
- Create a GitHub Release after successful checks and packaging, with a prebuilt `.tgz` and SHA-256 checksums for installation through DSH's plugin page or CLI.

Requires DSH **0.2.0-rc.2**. The npm package name remains `dsh-git-graph`.

## 0.5.0 — 2026-10-10

- **两提交 Diff**：选择基准和目标提交后，点击变更文件即可查看两端的统一 Diff；支持文件树 / 列表、重命名、新增和删除。目标最后一次提交未改动该文件时，仍展示所选范围内的变化。
- **完整历史原文**：历史文件查看器新增“完整原文”模式，可切换旧 / 新版本，查看对应路径、Hash、行号和大小，并复制完整文本。
- **交互改进**：更换基准清除旧文件；原文方向键正常滚动，切换文件或版本忽略迟到响应，复制提示保持简短。

适配 DSH **0.2.0-rc.2**。原文单文件读取上限为 **1 MiB**；二进制与超限文件显示状态。本版本提供统一 Diff 和只读文本查看。

验证：115 项自动测试通过；实际 DSH 中 18 项浏览器检查通过，控制台错误为 0；Git 只读审计通过。详细范围与证据见[验收报告](docs/COMPARE_SOURCE_TEST_REPORT.md)。

### English

- Open each changed file's unified diff between a selected base and target commit, including renames, additions, and deletions.
- Read and copy complete historical text, choose the old or new version, and see its path, commit hash, line numbers, and size.
- Improved file-viewer scrolling, selection changes, and copy hints.

Requires DSH **0.2.0-rc.2**. Full text is limited to **1 MiB per file**; binary and oversized files show their status. Validation: 115 automated tests, 18 browser checks in real DSH, zero console errors, and unchanged Git state.
