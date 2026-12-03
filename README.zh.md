<p align="center">
  <img src="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.gif" width="100%" alt="dsh-git-graph — 为 DeepSeek Harness Web 提供 Git Graph">
</p>

<p align="center">
  <a href="https://awesome-dsh-plugin.com"><img src="https://awesome-dsh-plugin.com/badge.svg" alt="Listed in Awesome DSH Plugin"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/releases/latest"><img src="https://img.shields.io/github/v/release/WhitePlusMS/dsh-git-graph?display_name=tag" alt="Latest GitHub Release"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-%3E%3D0.2.2--rc.1%20%3C0.3.0-blue" alt="支持的 DSH 版本范围"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/WhitePlusMS/dsh-git-graph/release.yml?branch=master&amp;label=build" alt="Build and test status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/WhitePlusMS/dsh-git-graph" alt="License"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.svg">静态标题</a>
</p>

# dsh-git-graph

[dsh-git-graph](https://github.com/WhitePlusMS/dsh-git-graph) 是 **WhitePlusMS** 开发的 **DeepSeek Harness（DSH）Web** Git 可视化插件，位于原生右侧栏。直接浏览工作区的提交历史、分支和文件变更，无需 API Key 或发送对话消息。侧栏也可在你明确选择时检出已有本地分支；所有图谱/文件读取和模型侧 `git_graph` 工具仍只读。

**基本信息**

| 项目 | 取值 |
| --- | --- |
| 插件名 | `dsh-git-graph`（仓库名与 DSH 组合包行 ID） |
| 仓库 | https://github.com/WhitePlusMS/dsh-git-graph |
| 安装来源 | GitHub Release 成品包（`dsh-git-graph.tgz`）或 Awesome DSH Plugin 社区目录 |
| 依赖 | DSH **0.2.2-rc.1 及以上**（`>=0.2.2-rc.1 <0.3.0`）、Node.js **24.9+**、`dsh` CLI、pnpm、DSH Host 上的 Git |
| 操作性质 | 图谱读取和模型侧 `git_graph` 只读；侧栏支持显式检出／创建本地分支、从远端跟踪引用创建或选择本地分支、新建或明确覆盖本地 Tag、按仓库配置签名附注 Tag，并在确认后把 Tag 推送到一个或多个已配置远端。顶栏可获取所有远端，设置里可管理、获取或清理指定远端 |
| 语言与许可 | 中 / 英界面 · MIT |

<p align="center">
  <a href="#安装与更新">安装</a> · <a href="#使用">使用</a> · <a href="#快捷键">快捷键</a> · <a href="#常见问题">常见问题</a> · <a href="#使用范围">使用范围</a> · <a href="#卸载">卸载</a> · <a href="#更多文档">更多文档</a>
</p>

![原生侧栏、提交图与筛选演示](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/demo.gif)

GIF 录制于 0.4.0，下方两提交 Diff 与完整原文截图来自 0.5.0，均保留历史版本标注。0.6.0 新增的分支导航、下拉控件和详情展开时的图形对齐已在真实 DSH 中检查，见[修复与验证记录](docs/ARCHITECTURE_FIX_REPORT_20261022.md)。

<details>
<summary>更多截图：两提交比较、完整原文、英文及窄屏</summary>

![真实作者头像与行内提交详情](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-avatar.png)

![两提交逐文件 Diff](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/compare-diff-0.5.0.png)

![完整历史原文](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/source-0.5.0.png)

![360px 完整原文](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/source-360-0.5.0.png)

![英文浅色主题](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-light-en.png)

![360px 窄侧栏](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-360.png)

</details>

## 0.7.2 更新

- 提交行与图节点共用右键菜单：复制完整 Hash、复制提交标题、与当前选中提交比较。`Ctrl/Cmd` 单击另一提交可按任一方向比较；详情列出每个父 Hash，已加载且可见的父提交可跳转并同步选中与焦点，其余父提交保留复制和状态提示。
- 图上远端标签、合并远端小标、详情引用和顶栏远端行共用跟踪分支检出确认。对话框显示完整远端引用、建议一个避开冲突的本地名，支持换名或明确选择已有同名分支；确认前不改动 Git，已有分支及其 upstream 不会被覆盖。
- 分支面板可勾选任意数目的本地／远端完整 ref，历史取并集；多选、启动方式、筛选和排序按仓库保存，并支持命名 glob 预设。匹配仍由 Host 的真实 Git 通配符完成。
- 插件改为以 scoped 包名 `@whiteplusms/dsh-git-graph` 发布到 npm，可直接用 `dsh plugin --profile web add @whiteplusms/dsh-git-graph` 安装与升级；GitHub Release 成品包继续提供。无 scope 的 npm 包名 `dsh-git-graph` 属于另一个插件。
- Loader 名称、Typert 命名空间与客户端 bundle id 跟随包名；组合包行 ID 仍为 `dsh-git-graph`，既有安装原地升级即可。
- 修复 DSH 过滤继承环境变量 `GIT_CONFIG_KEY_n`、但保留 `GIT_CONFIG_COUNT` 时 Git 读取失败的问题。
- 补齐 Tag 创建、可配置签名、同名显式覆盖和完成确认后的 Tag 推送；默认仍只创建本地 Tag，普通推送永不强制，且每次创建和推送都以 Git 回读结果为准。详见[Tag 操作与 DSH 配置映射](#tag-操作与-dsh-配置映射)。

## 0.7.1 更新

- 成品包不再包含演示截图，减少下载体积；文档中的截图仍可在线查看。

## 0.7.0 更新

- **在右侧栏切换子模块。** 点分支左侧的仓库名，在主仓库和直接子模块之间切换。提交图、提交详情和文件 Diff 都会随之更新。
- 未初始化的子模块会置灰，初始化后点刷新即可选择。像 `third_party/MinerU` 这样已被主仓库记录、并且本地存在独立 Git 工作树的仓库，即使主仓库没有 `.gitmodules`，也可以切换查看。
- 已在 **DSH 0.2.2-rc.1** 中使用标准 Git 子模块和现有 MinerU 工作树验证。首版支持直接子模块。

## 0.6.2 更新

- 适配 **DSH 0.2.2-rc.1**，要求 Node.js **24.9 或更高版本**；已在真实 DSH Host 与右侧栏验证，见[验收记录](docs/DSH_0.2.2_RC1_TEST_REPORT.md)。

## 0.6.1 更新

- 适配 **DSH 0.2.1-rc.5**，同步升级 DSH 依赖和 Cordis **4.0.5**。本版本面向该运行时，更新后请重启 DSH。

## 0.6.0 更新

- 选中本地或远端分支即可聚焦其历史并定位到最新提交，不切换工作区。分支、筛选、设置统一从顶栏下拉打开。
- 提交详情、文件 Diff、未提交变更展开或收起时，图形节点持续跟随实际行高；切换和关闭视图取消旧读取，标签 / Stash 展开时才加载。
- 搜索达到 2000 条扫描上限时明确提示；修正含逗号的引用名、原生 Git 分支模式与文件类型变化。仓库根目录和子目录会话共用仓库设置。

完整修复与升级说明见 [0.6.0 版本记录](CHANGELOG.md#060--2026-10-22)。

## 功能

- **提交历史**：提交拓扑、分支、Tag、HEAD，以及提交搜索和历史筛选。
- **分支查看**：点标题栏的分支名打开分支面板，本地 / 远端分组，可搜索名字，选中即只显示该分支的提交并定位到它的最新提交；只读，不切换工作区。
- **分支操作**：右键图上分支标签、提交详情引用或顶栏分支行，可选择「聚焦并定位」「检出分支」「跟踪分支检出」「加入／移出分支筛选」或「复制分支名」；菜单键 / `Shift+F10` 也打开同一菜单。本地检出项只出现在真实、非当前的本地分支上。双击图上非当前本地标签会走同一检出流程；双击远端标签会打开跟踪检出确认。复制仍保留在右键菜单。
- **提交操作**：右键提交行或 SVG 节点（也可按菜单键 / `Shift+F10`），可复制完整 Hash、复制提交标题，或与当前选中提交比较。`Ctrl/Cmd` 单击另一提交时，先选中者作为基准，第二个作为目标。比较面板保持基准到目标的文件状态与重命名方向。
- **父提交**：详情显示每个父 Hash。已加载且可见的父提交可跳转，并同步选中、滚动和焦点；被筛选、未加载、浅历史或已删除的父提交仍可复制完整 Hash，并显示明确状态。
- **分支筛选与预设**：可勾选任意数目的本地／远端完整 ref，历史取去重并集。多选、启动方式、glob、引用类型和排序按仓库保存；命名 glob 预设复用 Host 的 Git 通配符匹配。
- **子模块**：从顶栏仓库菜单切换主仓库和直接子模块，查看各自的提交历史。
- **提交详情**：行内展示作者与提交者日期、父提交、引用、签名状态和复制操作。
- **引用显示**：同一提交上的引用全部展示，同名本地 / 远端分支可合并；放不下时换行、行高自适应，另有两种引用布局可选。
- **文件变更**：文件树 / 列表、逐文件 Diff、未提交变更；选择两次提交后，可以打开每个变更文件的 Diff。历史提交可与实际磁盘工作区共用同一比较区，覆盖已暂存、未暂存、两者同文件、未跟踪、暂存删除后重建、重命名、二进制、冲突和文件缺失。文件行菜单可复制相对／绝对路径、查看历史原文、与当前工作文件比较或打开当前文件。
- **逐文件审阅**：在提交详情和两提交比较中点击审阅图标开始。待审文件会加粗，打开 Diff 或文件会将该项记为已阅，也可以从文件右键菜单标记或撤销。进度按仓库和比较方向保存在当前浏览器，全部看完后自动结束；审阅图标也可以提前结束当前记录。
- **远端与 Fetch**：顶栏下载图标获取全部远端。「设置 → 远端配置」支持获取、清理、编辑、删除及添加远端。新增默认立即获取；单远端获取可选 Prune 和 Prune Tags。
- **Tag 与 Stash**：右键提交行或图节点可「新建 Tag…」。名称、附注／轻量类型、说明和最近 Tag 提示沿用上游行为；默认仅在本地创建，按所选仓库配置默认推送时仍把创建与推送分成两步。本地已有同名 Tag 时先显示「覆盖现有 Tag / 换个名字」二次确认，只有覆盖才替换，并把确认时的旧 Tag 对象一并校验。右键 Tag 可查看附注详情、删除、推送、下载对应版本的 ZIP 或 TAR，以及复制名称。删除默认仅作用于本地；选择远端时先删远端。推送采用 Git 配置，遇到首个失败即停止。图中 Tag 标签与底部元数据打开同一精确 Tag 详情，显示附注对象、目标、标注者、时间、长正文和签名状态。Stash 按完整 Hash 并在当前 reflog 校验后打开，展示原基准、索引、可选未跟踪第三父提交的改动，并可用前后按钮切换相邻条目。
- **深历史与关系**：初始条数、增量、滚动续载可配置，安全上限 2000 条，区分“到尾”和“到限额”；可选 reflog 历史；搜索覆盖正文、Hash、日期和引用；完整 Hash 可跨已加载范围定位；支持父／子跳转与在行内详情展开「提交关系」，查看包含该提交的 HEAD、分支、Tag 和 Stash。
- **打开文件**：复用安装版 DSH 的 Session Remote 契约（`canOpenWorkspacePath()` / `openWorkspacePath`）；只有 Host 明确返回可用且文件行对应当前工作文件时才显示“在系统应用打开”。内置只读原文始终可用；宿主拒绝或打开失败会明确提示，本插件不自行启动系统程序，也不使用 `file://` URL。
- **历史原文**：查看和复制旧 / 新版本的完整文本，显示对应路径、提交 Hash、行号及大小。
- **正文与头像**：正文链接、粗体、斜体、行内代码，以及 GitHub、Gravatar、仓库所在 Git 服务（Gitea/Gogs）的真实作者头像。
- **显示设置**：可调列宽、日期显示、紧凑行高、非 HEAD 历史淡化和配色，按仓库保存设置。
- **界面适配**：中英文、明暗主题、面板全屏和窄屏显示。

**提交详情与逐文件 Diff**

![提交详情与逐文件 Diff 演示](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/diff.gif)

**提交比较与未提交变更**

![两提交变更清单与工作区 Diff 演示](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/compare.gif)

## 安装与更新

需要 **DSH 0.2.2-rc.1 及以上**（`engines.dsh: >=0.2.2-rc.1 <0.3.0`）、**Node.js 24.9 或更高版本**、可用的 `dsh` CLI、用于安装插件的 pnpm，以及 DSH Host 上已安装的 Git。

可以通过 DSH 插件页、命令行或 [Awesome DSH Plugin 社区目录](https://awesome-dsh-plugin.com/)安装。社区目录中可搜索 **WhitePlusMS/dsh-git-graph**；目录按 npm 包统计下载量，因此推荐用下面的 npm 方式安装。

**npm（推荐）**：插件发布在 npm 上，包名即安装名，升级只改版本号：

```powershell
dsh plugin --profile web add @whiteplusms/dsh-git-graph
```

**Release 成品包**：不经过 npm 时，在 DSH 中打开 **插件 → 添加插件**，粘贴下面的地址，安装后选择**立即启用**：

```text
https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

也可以在终端安装：

```powershell
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

归档已包含构建后的 `lib/` 入口，无需克隆仓库、在本机构建，或保留固定路径的开发目录。

插件页和命令行使用同一个安装地址。这个地址始终指向最新 Release，包里包含 DSH 加载插件所需的文件。

> **名称说明**：npm 上的 `dsh-git-graph`（无 scope）是**另一个不相关的插件**（作者 `enoughpower`，0.1.x，带暂存与提交功能），所以本项目发布在 `@whiteplusms/dsh-git-graph` 下。`dsh-git-graph` 仅用作 DSH 组合包行 ID。


查看已安装的版本：

```powershell
dsh plugin --profile web list @whiteplusms/dsh-git-graph
```

使用 `dsh web` 启动 DSH Web。升级不需要在命令里写版本号：npm 包名和 `latest/download` 归档地址都会跟随最新 Release。重跑同一条安装命令，再重启原来的 DSH 实例即可。

```powershell
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

安装、启动和卸载使用同一个 profile。

自定义 profile、本地 `.tgz` 安装和源码构建见[开发指南](docs/DEVELOPMENT.md#本地安装与自定义-profile)。

## 使用

1. 在 DSH Web 中选择工作区，打开右侧栏。
2. 从侧栏开始页选择 **dsh-git-graph**。
3. 工作区有直接子模块时，点顶栏仓库名进入子模块。要返回时，在同一个菜单选主仓库。
4. 点击提交查看行内详情，点击文件查看 Diff；点击 **未提交变更** 查看工作区改动。
5. 右键分支标签或顶栏分支行（也可按 Menu / Shift+F10），选择「聚焦并定位」「检出分支」「跟踪分支检出」或「复制分支名」。双击图上远端标签也打开同一确认对话框。
6. 右键提交行或节点选择「新建 Tag…」，填写名称、类型和说明；需要时勾选或选择「推送到远端」。同名 Tag 已存在时，只有点击「覆盖现有 Tag」才替换本地对象，选择「换个名字」会回到表单并保留所有输入。右键图上 Tag 标签可打开「推送 Tag…」，多远端按复选框选择，逐项显示结果。
7. 右键提交行或节点可复制 Hash / 标题，或「与选中提交比较」；`Ctrl/Cmd` 单击第二个提交会复用同一比较面板。关闭面板回到正常详情。
8. 在分支面板勾选精确 ref 组成并集筛选，或在筛选面板保存、应用命名 glob 预设。分支选择与排序按仓库记忆。
9. 点击 **比较提交…** 并选择基准提交，再点击变更文件。在历史文件查看器中切换 **Diff / 完整原文**，并选择旧 / 新版本。

通过 **设置** 调整显示效果，设置按仓库分别保存。

默认显示本地首字母。在当前仓库的设置中开启真实头像后，才会访问外部服务。GitHub 仓库按提交作者邮箱查询公开提交；其他仓库先问所在 Git 服务（Gitea/Gogs 的 `/avatar` 接口），再查 Gravatar；GitHub noreply 邮箱可直接取图。没有公开头像或请求失败时显示首字母头像。

## Tag 操作与 DSH 配置映射

Tag 创建从提交行或图节点右键菜单进入。单远端时显示「推送到远端」复选框；多远端时显示同名原生选择框，选项为「不推送」和实际远端名。选择推送后，插件先创建 Tag、从 Git 回读实际 ref 与对象，再单独调用推送操作。推送失败不会回滚或隐藏本地 Tag，界面保留「Tag 已在本地创建，推送失败」及 Git 返回的原因，之后可从 Tag 右键菜单重试。覆盖确认也只替换本地对象，普通推送永远不带 `--force`。

选中仓库的有效 Git 配置决定对话框默认值；这些键由 Host 读取，浏览器只收到布尔值、类型、远端默认名和公开远端名，不包含签名私钥：

| DSH 映射键（Git 配置） | 默认值 | 行为 |
| --- | --- | --- |
| `gitgraph.dialogAddTagPushToRemote` | `false` | 打开创建对话框时是否默认选中「推送到远端」；没有远端时不显示该字段 |
| `gitgraph.dialogAddTagType` | `annotated` | 默认 Tag 类型；可设为 `lightweight`（大小写不敏感） |
| `gitgraph.signTags` | `false` | 为 `true` 时，附注 Tag 使用 `git tag -s` 和仓库现有 SSH/GPG 签名配置；轻量 Tag 永不签名 |
| `remote.pushDefault` | 未设置 | 默认推送目标；不可用或未设置时依次尝试 `origin`、已配置远端列表第一项 |

例如只对当前仓库启用附注签名并默认推送：

```powershell
git config --local gitgraph.signTags true
git config --local gitgraph.dialogAddTagPushToRemote true
git config --local remote.pushDefault origin
```

模型侧 `git_graph` 工具不读取或写入这些设置，也没有任何 Tag／推送工具。Tag 推送只接受当前仓库 `git remote` 列出的名称，远端名、完整 Tag ref 和需要时的对象 Hash 都会在 Host 重新校验；远端字符串不会作为 URL、Git 选项或 refspec 使用。

## 卸载

```powershell
dsh plugin --profile web remove dsh-git-graph
```

卸载命令使用安装时的 profile 名称，移除后重启该 profile。

## 快捷键

| 操作 | 效果 |
| --- | --- |
| `Ctrl/Cmd+F` | 在已加载结果中查找 |
| `Ctrl/Cmd+Shift+F` | 切换显示设置 |
| 分支上的右键 / 菜单键 / `Shift+F10` | 打开分支菜单：聚焦并定位、可检出时显示检出分支、跟踪分支检出、加入／移出分支筛选、复制分支名 |
| 双击图上非当前本地标签 | 检出该精确本地分支；复制仍保留在分支菜单 |
| 双击图上远端标签 | 打开跟踪分支检出确认；确认前不写入 Git |
| 提交行或节点上的右键 / 菜单键 / `Shift+F10` | 打开提交菜单：复制完整 Hash、复制提交标题、与选中提交比较、新建 Tag |
| Tag 标签上的右键 / 菜单键 / `Shift+F10` | 打开「推送 Tag…」；无已配置远端时不显示操作，也不弹浏览器原生菜单 |
| `Ctrl/Cmd` 单击另一提交 | 先选中者作为基准，当前单击者作为目标进行比较 |
| `Esc` | 先关闭提交／分支菜单或跟踪确认，再关闭仓库、分支、筛选或设置菜单，最后关闭查找条 |
| `↑` / `↓` / `Home` / `End` | 在打开的操作菜单中移动 |
| `Tab` / `Shift+Tab` | 按对应方向离开操作菜单 |
| `↑` / `↓` | 关闭并清空查找后，选择提交 |
| `H` | 定位 HEAD，超出范围则提示 |
| 行或节点上的 `Enter` / `Space` | 选择提交 |
| 拖拽列分隔线 / `←` / `→` | 调整列宽；方向键需先聚焦分隔线 |
| 双击分隔线 | 恢复默认列宽 |

快捷键在 Git Graph 获得焦点时生效，普通导航键不会拦截输入框中的文字输入或文件查看器中的滚动。

## 常见问题

**如何在 DeepSeek Harness Web 查看提交和文件 Diff？**

为 DSH 0.2.2-rc.1 及以上版本[安装插件](#安装与更新)，再从原生右侧栏打开 **dsh-git-graph**。两提交比较和完整历史原文的操作见[使用说明](#使用)。

**为什么提示 `cannot resolve profile bundle "dsh-git-graph"`？**

此前从本地目录安装时，插件可能仍链接到已经移动或删除的文件夹。在同一 profile 中重新安装 Release 成品包；先移除再添加，也能让 DSH 在旧安装未启用时重新登记 bundle：

```powershell
dsh plugin --profile web remove dsh-git-graph
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

之后重启该 DSH Web 实例。单独运行 `dsh plugin --profile web install` 会沿用已保存的安装来源，无法修复指向不存在目录的链接。

**`dsh-git-graph` 在 npm 上吗？**

不在。npm 上同名包属于另一个作者的项目；本项目只从上面给出的 Release 成品包地址安装。用 `dsh plugin --profile web add dsh-git-graph`（只给包名）会装到那个项目。

**它和其他 DSH Git 插件是同一个吗？**

不是。`kp-z/dsh-dev-git-graph`、`lengmoXXL/dsh-git`、`EasyTZ/dsh-git`、`LeonZ666/dsh-gitworktree-gui` 等都是各自独立维护的项目。本项目是原生右侧栏的 Git Graph，只从本仓库的 Release 安装。

**需要 API Key 或发送对话消息吗？**

不需要。Git Graph 直接读取当前工作区的本地 Git 数据。

**插件会提交、合并、推送、拉取或 Fetch 吗？**

不会自动执行。侧栏只在你明确选择时检出或创建本地分支、创建／覆盖本地 Tag；推送只发生在明确点击「推送」之后，Git 会按仓库的 `push.followTags` 配置附带符合条件的附注 Tag。插件不能暂存、提交、合并、Rebase、Reset 或 Pull 分支历史；模型侧 `git_graph` 工具仍只读，刷新也不会 Fetch 远端变更。

## 使用范围

- 分支与 Tag 检出／创建仅限侧栏中明确选择的已有或新本地 ref，不自动 Stash、不丢弃改动、不拉取，也不隐式写远端引用。Git 会拒绝其他 worktree 已占用的分支，以及覆盖已跟踪、未跟踪或已忽略文件的操作，界面会展示拒绝原因。模型侧 `git_graph` 工具保持只读。
- 初始加载 100 条提交，手动加载最多 500 条；搜索最多扫描 2000 条，仍有更早历史未扫描时会明确提示；查找仅针对已加载结果。引用类型筛选只显示直接带对应标签的提交。
- 分支面板本身仍是只读导航：选中分支等于把它变成查询范围并定位到它的最新提交。只有右键菜单的「检出分支」或图上非当前本地标签双击会调用 `git switch`，且仅限已有本地分支；远端引用、Tag、符号 alias 和当前分支不触发写入。检出会按 Git 语义同步 HEAD、工作区和索引。Tag 写入只在创建或覆盖确认后发生；推送只在「推送」确认后发生，且使用 argv 参数、远端白名单和参数终结符，不执行 `merge`、`rebase`、`cherry-pick`、`reset` 或 `pull`。
- 历史文件查看器提供统一 Diff 和完整文本，单文件读取上限为 1 MiB。二进制和超限文件会显示状态，不会将截断文本当作完整内容；重命名、新增和删除按实际存在的版本及对应路径读取。
- 尚无左右 Diff、语法高亮或 Stash Diff；Tag 签名验证状态已在 Tag 详情显示。

## 更多文档

- [DSH 0.2.2-rc.1 验收记录](docs/DSH_0.2.2_RC1_TEST_REPORT.md)
- [DSH 0.2.2-rc.5 兼容性验收](docs/DSH_0.2.2_RC5_TEST_REPORT.md)

- [0.6.0 修复与验证记录](docs/ARCHITECTURE_FIX_REPORT_20261022.md)

- [llms.txt](llms.txt)——供 AI 助手与索引读取的精简摘要
- [与 vscode-git-graph 的功能差距报告](docs/FEATURE_GAP_VS_VSCODE.md)——逐项对比、可只读补齐清单与「不做」边界
- [开发、本地安装与 API 说明](docs/DEVELOPMENT.md)
- [版本说明](CHANGELOG.md) · [引用与头像验收报告](docs/REFS_AVATAR_TEST_REPORT.md)
- [提交比较与完整原文验收报告](docs/COMPARE_SOURCE_TEST_REPORT.md)
- [显示功能验收报告](docs/DISPLAY_TEST_REPORT.md)
- [P0 报告](docs/P0_TEST_REPORT.md) · [DSH 适配报告](docs/DSH_0.2_TEST_REPORT.md)

---

参考项目：[vscode-git-graph](https://github.com/mhutchie/vscode-git-graph)，感谢其作者和贡献者。

许可证：[MIT](LICENSE)。
