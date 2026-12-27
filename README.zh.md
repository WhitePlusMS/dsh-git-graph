<p align="center">
  <img src="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.gif" width="100%" alt="WhitePlusMS 的 dsh-git-graph 在 DeepSeek Harness Web 右侧栏显示 Git 提交图">
</p>

<p align="center">
  <a href="https://awesome-dsh-plugin.com"><img src="https://awesome-dsh-plugin.com/badge.svg" alt="Listed in Awesome DSH Plugin"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/releases/latest"><img src="https://img.shields.io/github/v/release/WhitePlusMS/dsh-git-graph?display_name=tag" alt="Latest GitHub Release"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-0.2.x%20%7C%200.3.x%20%7C%200.4%20RC1-blue" alt="支持的 DSH 版本范围"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/WhitePlusMS/dsh-git-graph/release.yml?branch=master&amp;label=build" alt="Build and test status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/project%20code-MIT-blue" alt="Project code licensed under MIT"></a>
</p>

<p align="center">
  <a href="https://whiteplusms.github.io/zh/dsh-git-graph/">Git Graph 官网</a> · <a href="https://whiteplusms.github.io/zh/dsh-git-graph/install/">安装指南</a> · <a href="README.md">English</a>
</p>

# dsh-git-graph — DeepSeek Harness 的 Git 图形化客户端

**支持 DSH 0.2 和 0.3 全部已发布版本，以及 0.4.0 RC1。**

WhitePlusMS 开发的 **dsh-git-graph** 把 Git 提交图放在 DeepSeek Harness（DSH）Web 的右侧栏。你可以沿分支查看提交历史、比较文件差异、逐个审阅文件，也可以在多个仓库和子模块之间切换。

在侧栏里，你可以创建和合并分支、拣选或还原提交、拉取和推送代码，用 Stash 保存改动。查看图谱无需发送聊天消息或填写模型 API Key。

**基本信息**

| 项目 | 说明 |
| --- | --- |
| 插件 | DSH 侧栏名称为 `dsh-git-graph` · [WhitePlusMS/dsh-git-graph](https://github.com/WhitePlusMS/dsh-git-graph) |
| 安装来源 | npm 包 `@whiteplusms/dsh-git-graph` 或 [GitHub Release 成品包](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest) |
| 运行要求 | [查看 DSH 兼容范围](#安装并打开) · `dsh` CLI、pnpm 和 Host 上的 Git |
| Git 操作权限 | 你在侧栏执行的 Git 操作可以修改选中的仓库。模型的 `git_graph` 工具只读，可查询历史、引用和工作区状态。 |
| 语言与许可 | 中英文界面 · [MIT](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md) |

<p align="center">
  <a href="#功能">功能</a> · <a href="#安装并打开">安装</a> · <a href="#git-操作">Git 操作</a> · <a href="#快捷键">快捷键</a> · <a href="#常见问题">常见问题</a> · <a href="#使用范围">使用范围</a> · <a href="#升级与卸载">升级与卸载</a> · <a href="#更多文档">更多文档</a>
</p>

[查看 14 段操作实录和完整界面截图](https://whiteplusms.github.io/zh/dsh-git-graph/#features)

---

## 功能

- **找仓库和分支。** 在工作树和子模块之间切换，按路径区分同名仓库，沿着分支找到最新提交。[选择仓库](#选择仓库)
- **追溯一次改动。** 点开提交看父提交和提交关系，从文件补丁切换到当时的完整原文。[比较与审阅](#比较与审阅)
- **接着上次审阅。** 可比较两个提交，也可对照历史提交与当前工作区。审阅单次提交或两提交之间的变更时，可逐个记录已阅文件，下次继续。[逐文件审阅方法](#比较与审阅)
- **执行 Git 操作。** 在侧栏获取、拉取、推送、合并、拣选或还原，使用 Stash 保存和恢复现场，也可将某个 Tag 对应的版本归档。[Git 操作](#git-操作)
- **关联日常工作。** 把提交中的工单号连到跟踪系统，保存分支筛选条件，调整作者和日期的显示方式。[设置与快捷操作](#设置与快捷操作)

## 安装并打开

先运行 `dsh --version`。安装时请使用带 `@whiteplusms/` 的完整包名，同名的无作用域包属于另一个项目。

Git Graph `1.2.2` 使用同一个安装包。下表按 2026 年 12 月 27 日 npm 已发布版本与插件依赖声明核对。

| DSH 系列 | 支持的版本 | Chrome 基础验收通过 |
| --- | --- | --- |
| 0.2 | 全部 23 个版本，从 `0.2.0-rc.1` 起 | `0.2.2-rc.5` |
| 0.3 | 全部 6 个版本，含 alpha.1 和 RC1–RC5 | `0.3.0-rc.5` |
| 0.4 | `0.4.0-rc.1`，支持多目录工作区 | `0.4.0-rc.1` |

最低版本为 `0.2.0-rc.1`。不支持 DSH 0.1 系列和 `0.4.0-alpha.1` 至 `0.4.0-alpha.3`。

请在 DSH 主机上安装 Git 和 pnpm，先停止正在运行的 Web 服务，再选择下面一条命令。

### 首次安装

```sh
dsh plugin --profile web add @whiteplusms/dsh-git-graph
```

### 更新插件

```sh
dsh plugin --profile web add @whiteplusms/dsh-git-graph@latest
```

这条命令从 npm 获取更新。如果之前安装的是本地压缩包，执行后会改用 npm。

### 检查版本并启动

运行 `dsh plugin --profile web list @whiteplusms/dsh-git-graph` 可查看实际安装版本。Git Graph 要求 Node.js ≥24.9.0，同时需要满足 DSH 自身的要求。例如 DSH 0.4.0-rc.1 要求 `^24.22.3 || >=26.13.1`。

若 pnpm 暂缓选用刚发布的版本，可直接安装 [GitHub Releases](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest) 里的成品包 **dsh-git-graph.tgz**。把下载地址粘贴到 DSH 插件安装页，或在终端执行：

```sh
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

运行 `dsh web`，点 **选择工作区**，打开右侧栏，在起始页选 **dsh-git-graph**。侧栏入口用短名，npm 安装命令要带上 `@whiteplusms/`。

## 选择仓库

使用 DSH 0.4 时，可以在工作区设置中添加互不隶属的目录，再回到 Git Graph 点 **扫描仓库**。额外目录中的仓库显示完整路径，目录增删由 DSH 管理。Git Graph 手动添加路径仍相对于会话主目录。

点工具栏的仓库名，打开 **切换仓库**。可以选主仓库、已初始化的子模块，或工作区内其他 Git 工作树。切换后，提交图、文件和 Git 操作都指向选中的仓库。未初始化的子模块会显示为不可选，初始化后刷新即可。

- 当工作区是多个仓库的上层目录时，设置 **扫描深度**，再点 **扫描仓库**。扫描遇到工作树根目录就停止向下查找。如果工作区本身已在仓库内，其中另行嵌套的独立仓库需要按路径添加。
- 已知位置时，在 **仓库路径** 中输入相对于工作区的仓库根目录，点 **添加仓库**。图中的两个仓库都叫 `atlas`，看 `apps/api/atlas` 和 `apps/web/atlas` 就能区分。从列表移除只会隐藏该条目，再次扫描也会保留这个选择。重新添加路径即可找回，主仓库可点 **恢复主仓库**。

![在 Git 仓库切换器中扫描工作区，按路径区分 apps/api/atlas 和 apps/web/atlas](https://whiteplusms.github.io/media/zh/repositories.png)

打开 **分支** 下拉，单击某个分支可以只看它的历史，并定位到最新提交。右键菜单的 **聚焦并定位** 也只改变视图，HEAD 和磁盘上的文件保持原样。要切换工作分支，右键另一个本地分支标签，选 **检出分支**，也可以双击图上的该标签。对远端跟踪标签选择 **跟踪分支检出**，会先让你确认创建跟踪分支，或明确选用已有本地分支。

## 比较与审阅

**看一次提交。** 单击提交行或图节点，详情会在行内展开。再展开 **提交关系**，可查看它与 HEAD、分支、Tag 和 Stash 的关系。点变更文件名打开 **Diff**，可切换 **并排** 与 **单列**。选 **完整原文**，再选可用的 **旧版本** 或 **新版本**，即可阅读和复制当时的整个文件。遇到重命名，两侧分别使用当时的路径。

![查看单次提交的文件差异和文件历史](https://whiteplusms.github.io/media/zh/commit-diff.gif)

**选对比较对象。** 点历史上方的 **未提交变更**，查看暂存、未暂存和未跟踪文件。要对照某次提交与此刻磁盘上的内容，右键该提交，选 **与当前工作区比较**。要比较两个提交，先点基准，再按住 Ctrl 单击目标（macOS 用 Cmd），范围按 **基准 → 目标** 显示。也可右键目标，选 **与选中提交比较**，或在目标详情里点 **比较提交…** 后选择基准。

**逐个审阅文件。** 在提交详情或比较面板的变更文件标题旁点 **开始审阅** 图标。待审文件名加粗，打开文件或 Diff 就会记为已阅，文件名恢复普通字重。需要纠正时，右键文件选 **标记为已阅** 或 **标记为未阅**。关闭比较后，在同一浏览器、同一仓库按原方向重开这两个提交，会接着上次的进度。反向比较有独立进度。看完最后一个待审文件会自动结束，也可点 **结束审阅** 提前清除本次进度。

![比较两次提交并逐个审阅文件](https://whiteplusms.github.io/media/zh/compare-review.gif)

重开比较后，**clock.ts** 和 **example.txt** 仍为粗体，表示待审。format.ts 已恢复普通字重，表示已阅。

## Git 操作

点击工具栏的**提交**，分别查看已暂存和未暂存的改动。文件暂存后又有修改时，只有暂存的版本会进入提交。勾选**修改上次提交**会改写最近一次提交。

右键历史文件可逐行追溯作者，或预览并恢复到工作区。恢复操作保留暂存区内容。服务重启前，若文件没有再次修改，可在提交面板撤销最近 10 次恢复。右键分支可打开 PR 或 MR 创建页，也可删除未被工作树占用的本地分支。

下表的命令由**你在侧栏里主动执行**。提供给模型的 `git_graph` 是只读工具，可以查询提交历史、引用、HEAD 和工作区状态。

| 想做什么 | 从哪里开始 |
| --- | --- |
| 获取远端更新（Fetch） | 点工具栏的 **从所有远端获取**，会直接获取已配置的全部远端。**刷新** 只重读本地 Git 状态。要单独获取某个远端或清理失效引用，打开 **设置 → 远端配置**。右键远端跟踪分支时，如果有同名本地分支且它不是当前分支，还可选 **获取到本地分支…**。 |
| 拉取到当前分支（Pull） | 右键**远端跟踪分支**，选 **拉取到当前分支…**。确认框会写出来源和接收分支，可以选择即使能快进也创建合并提交，或压缩提交。 |
| 推送本地分支（Push） | 右键**本地分支**，选 **推送分支…**。确认远端，有多个时可选择目的地。对话框会显示普通推送模式，适用时可设置上游。 |
| 把分支或提交合入当前分支（Merge） | 右键**来源**分支标签或提交，选 **合并到当前分支…**。下图中 `time-labels` 提供改动，当前分支 `main` 接收改动。选择 **暂不提交** 可先审阅暂存的合并结果。快进时 Git 会直接移动分支。 |

![合并确认框写明将来源分支 time-labels 合并到当前分支 main](https://whiteplusms.github.io/media/zh/merge-direction.png)

**拣选与还原。** 右键提交，选 **拣选提交…**（Cherry-pick），将该提交的改动应用到当前检出位置。**还原提交…**（Revert）会创建一条抵消原改动的新提交。处理合并提交时，要选择主线父提交，Git 以它为基准计算要应用或撤销的改动。拣选也可以记录来源，或只暂存改动、稍后自行提交。

**遇到冲突。** 在工作树里解决冲突，用 Git 暂存处理好的文件，再刷新图谱。有进行中的合并时，可选 **中止合并**；冲突全部解决并暂存后，可选 **继续合并**。拣选或还原进行中可选 **跳过** 或 **中止**，解决后可选 **继续**。这些按钮取决于 Git 记录的进行中操作。如果只有冲突文件、没有进行中操作标记，就在工作树中处理。

**Stash 保存与恢复。** 右键 **未提交变更 → 保存未提交的更改到 Stash…**，可填说明。要一起保存新文件，勾选 **包含未跟踪文件**。恢复前，先单击图中对应的 Stash，在该行下方展开变更文件，再点文件名查看 Diff。核对内容后，右键这条 Stash，**应用 Stash…** 恢复改动并保留记录，**弹出 Stash…** 成功恢复后移除记录。勾选 **恢复索引** 会尝试还原原来的暂存状态。弹出遇到冲突时记录会保留。菜单里也有 **从 Stash 创建分支…** 和 **丢弃 Stash…**。

使用 `reftable` 存储引用的仓库可以应用 Stash 和复制名称或哈希。侧栏不提供弹出、丢弃或从 Stash 创建分支，这些操作需要在 Git 中完成。

**Tag 创建、推送与归档。** 右键提交，选 **新建 Tag…**。轻量 Tag 为版本命名，始终不签名。附注 Tag 还保存说明，在侧栏中创建时默认不签名。设置 `gitgraph.signTags=true` 后，侧栏才使用仓库的 Git 签名身份为附注 Tag 签名。关闭该选项时，侧栏显式传入 `--no-sign`，即使设置了 `tag.gpgSign=true` 也不会签名。默认在本地创建。遇到同名 Tag 会另行确认。若指定远端，插件会先创建并回读本地 Tag，再推送。推送失败时本地 Tag 仍然可用。右键 Tag 标签，选 **推送 Tag…** 可再次推送，选 **创建归档…** 可将该版本下载为 ZIP 或 TAR。每个归档最大 8 MiB，同一 Host 服务最多同时生成两个归档。菜单还可查看附注详情、删除 Tag 或复制名称。

<details>
<summary>高级选项：Tag 对话框的 Git 配置</summary>

| Git 配置项 | 作用 |
| --- | --- |
| `gitgraph.dialogAddTagType` | 默认创建附注 Tag，也可设为 `lightweight`。 |
| `gitgraph.dialogAddTagPushToRemote` | 是否在创建对话框中预选推送。默认关闭。 |
| `gitgraph.signTags` | 默认关闭。开启后，使用仓库的 Git 签名身份为附注 Tag 签名。关闭时显式传入 `--no-sign`，优先于 `tag.gpgSign=true`。轻量 Tag 始终不签名。 |
| `remote.pushDefault` | 创建时预选的推送远端。 |

</details>

## 设置与快捷操作

- **工单链接。** 打开 **设置 → 工单链接 → 添加工单链接**。例如，正则填 `#([0-9]+)`，URL 填 `https://github.com/OWNER/REPO/issues/$1`，再换成自己的仓库地址。之后点提交说明中的 `#123` 就会打开第 123 号工单，右键可复制 URL。勾选 **全局使用** 可设为默认，各仓库仍可单独覆盖。
- **历史与显示。** 在分支下拉中勾选多个分支，可查看它们合在一起的历史。在 **筛选** 面板可以保存命名的分支通配符预设。要更改提交排序，右键图谱列头，选择排序方式。设置中可调分页、reflog 历史、列和日期，也保留了 **淡化非 HEAD 历史**。作者头像默认用首字母。为当前仓库开启 **获取真实作者头像** 后才会访问外部头像服务。
- **其他分支操作。** 提交菜单的 **创建分支…** 会从该提交建立分支，**检出此提交** 会进入游离 HEAD。本地分支菜单可选 **重命名分支…**。要回到分支上，双击相应的本地分支标签。
- **文件菜单。** 右键路径可以复制路径、查看历史原文，或与当前工作文件比较。Host 支持打开该文件时，还可选 **在系统应用打开**。

## 快捷键

在 Git Graph 中操作时可使用以下手势。

| 操作 | 效果 |
| --- | --- |
| Ctrl/Cmd+F · Ctrl/Cmd+Shift+F | 查找已加载的提交 · 打开或收起设置 |
| ↑ / ↓ · H | 上下选择提交 · 定位 HEAD |
| Ctrl/Cmd 单击第二个提交 | 以先选中的提交为基准，与刚点击的目标比较 |
| 右键或 Shift+F10 · Esc | 打开当前项目的菜单 · 关闭菜单 |
| 双击分支标签 | 检出本地分支，或打开远端分支的跟踪检出确认框 |
| 拖动或双击列分隔线 | 调整列宽或恢复默认宽度 |

## 使用范围

**查找** 默认在已加载的提交中匹配。要查看更早的记录，可以继续加载，或用完整提交 Hash 定位。**完整原文** 支持每个版本最大 1 MiB 的文本文件。遇到二进制或超限文件，查看器会说明原因。

## 常见问题

### DeepSeek Harness 有类似 VS Code Git Graph 的插件吗？

有。安装 WhitePlusMS 的 `@whiteplusms/dsh-git-graph`，在 DSH Web 右侧栏打开提交图，点击提交即可查看文件变更。[安装步骤](#安装并打开)

### 如何查看 Git 提交历史和分支图？

打开 **分支** 下拉框，点选分支即可查看它的历史。只看历史不会切换工作分支。[选择仓库和分支](#选择仓库)

### 如何比较两个 Git 提交？

先点基准提交，再按住 Ctrl 点击目标提交（macOS 用 Cmd）。点文件名看并排或单列 Diff。[比较与审阅](#比较与审阅)

### 如何切换、创建或合并分支？

双击本地分支标签即可检出。右键提交可创建分支。要合并，先检出接收改动的分支，再右键来源分支，选 **合并到当前分支…**。[Git 操作](#git-操作)

### 可以在 DSH 里 Fetch、Pull 和 Push 吗？

可以。工具栏能获取远端更新，右键远端跟踪分支可拉取，右键本地分支可推送。[远端操作](#git-操作)

### 一个工作区有多个 Git 仓库怎么办？

点工具栏的仓库名，扫描工作区或按路径添加仓库。切换后，图谱和 Git 操作都指向选中的仓库。[管理仓库](#选择仓库)

### 支持 Git 子模块吗？

支持。已初始化的子模块可直接选中。未初始化的子模块需要先初始化，再刷新列表。[切换子模块](#选择仓库)

### 如何用 Stash 保存和恢复改动？

右键 **未提交变更** 保存到 Stash。**应用 Stash…** 会保留记录。使用默认的 `files` 引用存储时，还可以选择 **弹出 Stash…**，成功后移除记录。[Stash 操作](#git-操作)

### 查看 Git 提交图需要模型 API Key 吗？

不需要。侧栏直接使用 DSH Host 上的 Git。

### AI 能通过 Git Graph 修改仓库吗？

本插件提供给模型的 `git_graph` 工具只能查询。你在侧栏执行检出、合并或推送时，可以修改本地仓库或远端。[Git 操作](#git-操作)

### 我该安装哪个版本？

Git Graph 1.2.2 支持 DSH 0.2 和 0.3 全部已发布版本，以及 0.4.0 RC1，均可[使用同一条安装命令](#安装并打开)。可查看 [GitHub 正式版](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest) 或运行 `npm view @whiteplusms/dsh-git-graph version` 核对发布版本。

### 移动本地安装目录后，为什么 DSH 提示 `cannot resolve profile bundle`？

先停止对应的 Web profile，在同一个 profile 中重新安装带作用域的 npm 包或 Release 成品包，再启动 DSH Web，让它加载已安装的插件。[安装命令](#安装并打开)

### 上次的审阅进度去哪了？

用原来的浏览器打开同一仓库、同一提交。如果审阅的是两个提交，要按原来的「基准 → 目标」方向重开比较。粗体文件仍待审。读完最后一个文件，或点击 **结束审阅**，都会清除本次进度。

### 点了刷新，为什么还看不到同事刚推送的提交？

**刷新** 只重读本地仓库。先点 **从所有远端获取** 来更新远端引用。如果还要把改动合入当前分支，再右键远端跟踪分支，选 **拉取到当前分支…**。

## 升级与卸载

先停止正在运行的 Web profile，重跑原来的 npm 或 Release 安装命令，再启动 DSH Web 即可升级。在安装时的 profile 中查询版本：

```sh
dsh plugin --profile web list @whiteplusms/dsh-git-graph
```

要卸载插件，先停止该 profile，移除包后再启动 DSH Web：

```sh
dsh plugin --profile web remove @whiteplusms/dsh-git-graph
```

## 更多文档

[版本说明](CHANGELOG.md) · [术语表](GLOSSARY.md) · [AI 阅读指南](llms.txt) · [开发与打包](docs/DEVELOPMENT.md) · [问题反馈](https://github.com/WhitePlusMS/dsh-git-graph/issues)

---

本项目的交互设计参考了 [vscode-git-graph](https://github.com/mhutchie/vscode-git-graph)。项目自有代码采用 [MIT 许可证](LICENSE)。上游许可及署名见[第三方声明](THIRD_PARTY_NOTICES.md)。
