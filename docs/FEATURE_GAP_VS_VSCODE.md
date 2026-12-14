# dsh-git-graph v0.7.2 与 VS Code Git Graph v1.30.0 功能差距

> **历史资料**　本文记录以 v0.7.2 为基线的功能对比及后续阶段记录。当前功能、权限和安装方式请参阅[使用说明](../README.zh.md)，各版本变更见[版本记录](../CHANGELOG.md)。

2026-11-28 复核。DSH 插件基线是 [v0.7.2](https://github.com/WhitePlusMS/dsh-git-graph/releases/tag/v0.7.2)，本地 `master` 的后续提交 `77ab93b` 只更新安装文档。参考项目是 [mhutchie 的 VS Code Git Graph v1.30.0](https://github.com/mhutchie/vscode-git-graph/releases/tag/v1.30.0)，扩展 ID 为 `mhutchie.git-graph`。旧版分析见 [v0.6.2 对照和 v0.5.3 历史快照](https://github.com/WhitePlusMS/dsh-git-graph/blob/77ab93b3228befeb7c910aba6b90b41aec4d247c/docs/FEATURE_GAP_VS_VSCODE.md)。

## 已集成的 Stash 写操作及提交说明工单链接

- 在「未提交变更」行的右键菜单保存 Stash，可填写说明、包含未跟踪文件。Stash 行、标签和图节点提供应用、创建分支、弹出、丢弃与复制操作。Apply 和 Pop 分别读取恢复索引的默认值。确认时核对完整对象和栈位置；Pop 冲突时 Git 保留原条目与冲突索引。
- 设置中的工单链接可针对当前仓库设置，也可用于当前浏览器同一 DSH Web 来源的全部仓库。提交标题、正文和附注 Tag 的说明按规则显示链接，单击打开，右键可打开或复制 URL。浏览器仅打开绝对 HTTP(S) 目标。
- 原版对照以同一上游提交为准。[操作菜单](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts) · [Git 数据源](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts)

## 阶段 10.3 · 拣选与还原提交

提交行右键菜单中，「拣选提交」「还原提交」位于检出之后、合并之前。普通还原仅需确认；拣选提供「记录来源」「暂不提交」。合并提交按原始父节点次序列出短 Hash 和已加载的提交说明，默认主线 1。选中的父节点序号以 Git 的 1 基索引传递。菜单可见性、拣选选项默认值以及提交签名沿用参考配置名称，由 DSH 从 Git 配置读取。

Git 命令使用原版的 cherry-pick、revert --no-edit、-m、-S、-x 和 --no-commit 组合。原版在成功暂存后打开 VS Code SCM，DSH 展开选中仓库的工作区改动。DSH 额外校验确认时的仓库目标、当前分支和 HEAD，并根据单提交操作标记提供继续、跳过、中止。没有对应操作标记时不展示恢复按钮。

[提交菜单与父节点选择](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1127-L1186) · [拣选命令](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L1048-L1064) · [还原命令](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L1099-L1110)

## 阶段 10.2 · 合并到当前分支

本地非当前分支、远端跟踪分支和提交的右键菜单提供同一个合并确认框。三项复选框依次控制强制创建合并提交、Squash 和暂不提交，读取各自的仓库配置。操作使用当前仓库已有对象，不获取远端。Squash 优先于强制创建合并提交，可配合暂不提交检查暂存区；只选暂不提交仍允许 Git 直接快进。默认普通合并保留父提交关系，Squash 自动提交支持原版消息格式及签名配置。

普通合并保留 MERGE_HEAD 时，显示中止；冲突解决并暂存、刷新后可继续。Squash 依照 Git 语义没有 MERGE_HEAD，界面不会给出无效的继续或中止命令。DSH 将单工作树的恢复操作放在图谱内，并在执行前复核 HEAD、分支和待合并提交。

[原版三个选项](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1619-L1628) · [原版 Git 参数](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L962-L980)

## 阶段 10.1 · 拉取到当前分支

右键远端分支标签或下拉列表中的远端分支，确认来源和当前分支。按原版顺序显示「即使可以快进，也创建新的合并提交」和「压缩提交（Squash）」，默认均关闭，读取仓库的 `git-graph.dialog.pullBranch.noFastForward` 和 `squashCommits`。两项同时选择时 Squash 优先。普通拉取交由 Git 处理快进、分叉、合并或变基。

Squash 完成后有暂存改动才提交；默认说明为 `Merge branch '<远端>/<分支>'`，也支持 `git-graph.dialog.pullBranch.squashMessageFormat=Git SQUASH_MSG`。提交遵循 Git 自身的签名配置及 `git-graph.repository.sign.commits`。发生冲突时保留 Git 的冲突索引和操作状态。

**宿主实现差异**：原版直接调用 `git pull <remote> <branch>`。DSH 先获取到私有引用，复核当前工作树及 HEAD，再让 Git Pull 从本地已固定的提交执行整合。普通合并的 Git 自动说明、FETCH_HEAD 来源与 reflog 可以和直接从远端拉取不同。远端选择与本地目标绑定到打开确认框时的仓库。

[原版确认框](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1272-L1283) · [拉取命令](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L922-L938) · [Squash 提交](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L1650-L1665)

## 阶段 9.3 · 普通推送本地分支

本地分支右键菜单在有远端且启用该菜单项时提供「推送分支…」。单远端直接确认，多远端可多选。默认依次取所选分支的 pushRemote、remote、仓库 remote.pushDefault、origin、首个可用远端。设置上游默认勾选。依次推送，遇到错误停止并显示已完成的远端。使用完整的同名分支引用，避免同名标签歧义；跟随标签遵循 Git 配置。强推与带租约强推按计划单列阶段 11.5。

[原版菜单](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1012-L1052) · [原版多远端处理](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L783-L797) · [真实页面用例](../scripts/acceptance/push-local-branch.mjs)

## 阶段 9.2 · 获取到同名本地分支

右键远端分支标签或分支下拉中的远端分支，选择「获取到本地分支…」。仅当已配置远端、存在同名本地分支且当前未检出该分支时显示。确认框同时显示来源和目标，默认关闭「强制获取」。普通获取只允许快进；明确选择强制获取允许替换分叉的本地分支。由另一工作树检出的目标会收到错误。

DSH 通过 Git 配置承接原版的 `git-graph.dialog.fetchIntoLocalBranch.forceFetch` 和 `git-graph.contextMenuActionsVisibility.remoteBranch.fetch`。为避免网络等待时覆盖用户刚更新的目标，Host 先获取到一次性私有引用，再用 Git 按确认时的旧 Hash 原子更新本地分支。当前工作树和索引不切换。

[原版菜单](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1255-L1265) · [原版命令](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L904-L911) · [浏览器用例](../scripts/acceptance/fetch-into-local-branch.mjs)

## 阶段 9.1 · 远端配置与 Fetch

开发版复现 v1.30.0 的两个入口。顶栏下载图标直接获取所有远端；设置中的远端表显示名称、Fetch URL、Push URL 和操作。名称旁的眼睛只改变仓库图的显示。每个远端依次提供获取、清理、编辑和删除。新增远端默认立即获取，Push URL 留空时回退到 Fetch URL。刷新图谱只读本地数据。

工具栏采用上游云下载图标。单远端确认框在图谱面板中居中，远端名称加粗斜体，主操作在左、取消在右。Enter 提交、Esc 关闭，输入法选词回车保留给输入法。各 URL 的悬停提示区分 Fetch 和 Push。

单远端 Fetch 确认框有独立的 Prune 与 Prune Tags 复选框。只选 Prune Tags 会报错。独立 Prune 有确认，执行 Git 的 remote prune 命令。按上游源码，这里没有预览清单或额外的 Tag 确认框。DSH 通过同名 Git 配置项承接 VS Code 的四个设置：`git-graph.repository.fetchAndPrune`、`git-graph.repository.fetchAndPruneTags`、`git-graph.dialog.fetchRemote.prune`、`git-graph.dialog.fetchRemote.pruneTags`，四项均默认关闭。

[上游设置控件](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/settingsWidget.ts#L385-L450) · [上游 Git 命令](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L602-L672) · [浏览器验收用例](../scripts/acceptance/remote-operations.mjs)

## 阶段 8.3 · 检出历史提交

右键提交行或图节点，在「创建分支」后选择「检出此提交…」。默认先确认目标短 Hash 和游离 HEAD 状态；勾选「总是接受」并确认后，同一浏览器的后续检出可直接执行。顶栏显示游离 HEAD 和短 Hash，双击本地分支标签即可返回。Host 在所选仓库校验完整提交对象并回读 HEAD，Git 自行检查工作区和索引能否安全切换。 [上游菜单](https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts) · [浏览器验收用例](../scripts/acceptance/checkout-commit.mjs)

## 开发分支更新 · 2026-12-02

以下对照表记录已发布 v0.7.2 的历史状态。开发提交 `cb4153e` 已补齐第一批 Tag 操作。 [上游 Tag 菜单][vs-tag-stash]

| 场景 | 当前开发版行为 |
| --- | --- |
| 右键 Tag | 附注 Tag 依次显示查看详情、删除 Tag、推送 Tag、创建归档、复制 Tag 名称。轻量 Tag 省略详情，无远端时省略推送。 |
| 推送 | Git 按用户配置推送。开启 `push.followTags` 时会附带符合条件的附注 Tag。多个远端依次执行，首个失败后停止，界面列出已尝试远端的结果。 |
| 删除 | 默认仅删除本地 Tag。单远端可勾选，多远端可指定一个。远端确认成功后才删除本地，并检查本地对象仍与确认时一致。 |
| 创建归档 | 浏览器下载选中 Tag 对应的 ZIP 或 TAR。即使 HEAD 和工作区文件内容不同，解压得到的仍是 Tag 指向的版本。 |

真实 DSH Web 与无头 Chrome 已覆盖上述路径，推送和删除使用隔离裸仓库回读，归档解压后与 Git 对象逐字节比较。原有浏览器回归中的分支聚焦和提交审阅各有一次等待超时，同一安装包独立复验通过。 [浏览器用例](../scripts/acceptance/tag-actions.mjs) · [Git 回归用例](../tests/tag-and-rename.test.ts)

## 1. 当前阶段

当前交互采用行内提交关系，点开才查询 Git。在线头像与淡化非 HEAD 历史均需手动开启。以下是 v0.7.2 发布时的对照。

**基础显示已经完成，下一轮优先补图上的操作。** 已完成的显示工作包括提交拓扑、列宽与显隐、引用合并和摆放、行内详情展开后的连线对齐、文件树和单列 Diff、窄侧栏和明暗主题。提交图、两提交逐文件比较、历史原文、未提交变更，以及主仓库与直接子模块之间的切换均已发布。v0.7.2 的主要变化是发布渠道和 Git 读取修复。并排 Diff、语法高亮、提交归属的悬停提示仍有差异，可以按各自场景单独排期。 [显示阶段验收](P0_TEST_REPORT.md) · [图谱对齐验证](ARCHITECTURE_FIX_REPORT_20261022.md) · [v0.7.2 功能清单](../README.zh.md#功能)

**用户点到分支、提交或 Tag 后，能做的事差得最多。** DSH 里可以看、找、复制、比较。VS Code 扩展还把定位、筛选、文件操作和 Git 命令放在具体对象上。对 DSH 来说，「聚焦分支」只改变图中显示的历史，「检出分支」会改变当前仓库的 HEAD，并按目标分支更新索引和工作区。v0.7.2 的 Host 只提供读取，启用检出需要独立的写入能力。 [本项目分支聚焦][dsh-focus] · [Host 端点][dsh-host] · [Git switch 文档][git-switch]

## 2. 分支标签、双击及右键

| 入口 | VS Code Git Graph v1.30.0 | dsh-git-graph v0.7.2 |
| --- | --- | --- |
| 顶栏分支选择 | 搜索后可以多选分支，也可以选择全部或预设 glob。改变图的查询范围。 [上游分支选择][vs-filter] | 搜索本地或远端分支，单选聚焦其历史并跳到最新提交。筛选面板支持手输 glob。 [分支下拉][dsh-branch] · [查询构造][dsh-focus] |
| 单击图中分支标签 | 标签截住点击，提交详情由点击提交行打开。 [图表事件][vs-events] | 标签单击复制名称。合并显示时，本地名和每个远端缩写可分别复制。 [引用标签][dsh-refs] |
| 双击本地分支标签 | 直接向扩展 Host 发出 Checkout。双击走同一条检出路径，包括点当前本地分支。右键菜单会隐藏当前分支的 Checkout。 [图表事件][vs-events] · [检出逻辑][vs-checkout] · [本地分支菜单][vs-local] | 没有分支标签双击动作。现有的顶栏分支聚焦会保留工作区分支。 [引用标签][dsh-refs] · [分支聚焦][dsh-focus] |
| 双击远端分支标签 | 先询问本地分支名。如有同名本地分支，可改用新名称，部分条件下可选检出已有分支并 Pull。合并标签根据点到的本地名称或远端部分区分目标。 [图表事件][vs-events] · [检出逻辑][vs-checkout] · [合并标签][vs-combined] | 远端标签可复制，顶栏可聚焦远端历史。创建本地跟踪分支和检出尚未提供。 [引用标签][dsh-refs] · [分支聚焦][dsh-focus] · [Host 端点][dsh-host] |
| 双击 Tag 或 Stash | 图表事件只把本地和远端分支标签交给 Checkout。Tag 和 Stash 有各自的右键菜单。 [图表事件][vs-events] · [Tag 和 Stash 菜单][vs-tag-stash] | Tag 单击复制，Stash 在底部列表提供复制。 [引用标签][dsh-refs] · [Tag / Stash 列表][dsh-metadata] |
| 右键图中的标签或提交 | 按命中的本地分支、远端分支、Tag、Stash、提交或未提交行显示不同菜单。 [右键分发][vs-events] | 图中没有插件右键菜单。分支下拉里的单击用于聚焦，提交行单击展开详情。 [分支下拉][dsh-branch] · [提交行][dsh-row] |

上游 Host 实际执行 `git checkout <branch>` 或 `git checkout -b <new> <remote-ref>`。因此，复现上游双击的完整含义需要两部分，一是手势能识别要操作的分支，二是 Host 完成工作区检出并回读状态。 [上游 Git 调用][vs-git-checkout] · [Git checkout 文档][git-checkout]

### 右键菜单差在哪

| 对象 | VS Code Git Graph 的典型可用项 | DSH 当前可用入口和缺口 |
| --- | --- | --- |
| 本地分支 | 检出、重命名、删除、合并、Rebase、Push、预填 PR、归档、加入或移出图筛选、复制名。可用项随当前分支、远端和配置变化。 [源码][vs-local] | 标签可复制，顶栏可聚焦。缺少分支就地操作入口和 Git 写命令。 [引用标签][dsh-refs] · [分支聚焦][dsh-focus] |
| 远端分支 | 检出、远端删除、Fetch 到满足条件的同名本地分支、合并、Pull、预填 PR、归档、筛选、复制名。 [源码][vs-remote] | 可复制和聚焦。缺少远端分支菜单及这些操作。 [分支下拉][dsh-branch] · [Host 端点][dsh-host] |
| 提交 | 打 Tag、从此建分支、检出提交、Cherry-pick、Revert、Drop、合并、Rebase、Reset、复制 Hash 或标题。 [源码][vs-commit] | 详情有复制 Hash 和两提交比较按钮，父提交只可复制。缺少就地比较入口、复制标题和图中跳转，写操作也尚未提供。 [提交详情][dsh-details] · [比较面板][dsh-compare] |
| Tag | 附注 Tag 有详情，另有删除、推送、归档和复制名。 [源码][vs-tag-stash] | 底部列表区分附注 Tag 并用提示展示部分信息。Host 已返回 tagger、日期、正文、签名等字段，适合接入按需详情。 [元数据读取][dsh-read-meta] · [Tag / Stash 列表][dsh-metadata] |
| Stash | 图中可定位并查看变化，右键可 Apply、Pop、Drop、从 Stash 建分支、复制选择器和 Hash。 [官方功能][vs-readme] · [菜单][vs-tag-stash] · [详情读取][vs-data-details] | 仅在底部列表显示名称、日期和提示。缺少详情、按文件 Diff 和图中定位。 [元数据读取][dsh-read-meta] · [Tag / Stash 列表][dsh-metadata] |
| 未提交变更 | 右键可 Stash、Reset、Clean 或打开 VS Code 源码管理。也可与任意历史提交比较。 [菜单][vs-working] · [官方功能][vs-readme] | 可展开工作区文件列表及 Diff。比较基准是 HEAD 或空树，重建文件有专门处理，尚无任意历史基准和写操作。 [工作区面板][dsh-worktree] · [工作区 Diff][dsh-worktree-git] |
| 文件 | View Diff、历史原文、与工作区文件对比、打开工作区文件、审阅标记、恢复文件、复制相对或绝对路径。菜单项按文件状态及上下文判断。 [源码][vs-file-menu] | 点击已能打开文件 Diff，历史文件可切换原文，行内可复制相对路径。缺少工作区对比入口、绝对路径复制、审阅和恢复文件操作。 [文件行][dsh-file-row] · [文件查看器][dsh-file-view] |
| 列头 | 右键可设列显隐和提交排序。 [源码][vs-header] | 设置和筛选面板已经提供对应能力，双击列宽手柄可复位。入口位置的差异优先级较低。 [设置][dsh-settings] · [筛选][dsh-filters] |

## 3. 其他功能差距

| 场景 | v0.7.2 已有能力 | 仍可补的能力及建议顺序 |
| --- | --- | --- |
| 快速比较两提交 | 从提交详情打开「比较提交…」，在已加载的提交中选基准，再看逐文件 Diff。 [本项目][dsh-compare] | 增加图中比较入口，缩短操作路径。上游是选中一条提交后 Ctrl/Cmd 单击另一条。可先复用现有比较面板；跨当前加载范围选择基准独立处理。 [上游][vs-events] |
| 沿提交关系跳转 | 可选提交行或节点，可定位 HEAD，查找结果可打开详情，父 Hash 可复制。 [本项目][dsh-details] · [键盘和导航][dsh-navigation] | 先补已加载父提交的点击跳转，再考虑未加载时的定向查找。沿父子关系的快捷键、节点显示包含它的分支/Tag/Stash 价值次之。 [上游][vs-readme] |
| 分支筛选与记忆 | 单分支聚焦、引用类型、glob、排序、全部引用、仅第一父。显示设置按仓库保存。 [本项目][dsh-focus] · [筛选][dsh-filters] · [显示设置][dsh-storage] | 多分支选择能让用户同时观察主线和功能分支。其次考虑按仓库保存选择和排序、隐藏远端、命名 glob 预设。Host 的查询已支持分支数组。 [本项目查询类型][dsh-query] · [上游][vs-filter] |
| 工作区与历史比较 | 工作区对 HEAD 或空树，历史提交之间已有比较和逐文件 Diff。 [本项目][dsh-worktree-git] | 增加「与当前工作区比较」，统一定义已暂存、未暂存、未跟踪、冲突和 rename。把比较锚点放进提交菜单，工作区行可作为另一侧。 [上游][vs-readme] |
| Tag / Stash 内容 | 按需读取两类元数据，Tag 和 Stash 都可复制名称。 [本项目][dsh-read-meta] | 先接附注 Tag 详情，再做 Stash 文件变化。Stash Diff 要覆盖第三父提交保存的未跟踪文件，再决定是否增加图上节点。 [上游][vs-data-details] · [本项目 Stash 数据][dsh-read-meta] |
| 浏览大仓库 | 手动加载，每次增加 100 条，上限 500。Host 搜索最多扫描 2,000 条，面板内查找针对当前数据。 [本项目][dsh-query] · [使用范围](../README.zh.md#使用范围) | 滚动自动加载、可设步长和更深历史；验证性能后决定放开范围。reflog 来源和日期查找放后。 [上游][vs-settings] |
| Diff 展示与审阅 | 单列 Diff、历史原文、行号和复制。 [本项目][dsh-file-view] | 上游调用 VS Code 的原生 Diff，并支持逐文件审阅进度。DSH 的并排和高亮可在宽屏有明确需求时优化。审阅进度适合另做独立能力。 [上游 Diff][vs-native-diff] · [官方功能][vs-readme] |
| 仓库和子模块 | 主仓库与直接子模块切换已落地，未初始化项不可选。 [本项目菜单][dsh-repo-menu] · [Host 发现][dsh-repos] | 上游递归登记子模块，还能添加普通嵌套仓库。多层子模块是剩余差异，有实际项目依赖时再补。 [上游][vs-repos] |
| 宿主与仓库辅助 | DSH 原生右侧栏、会话仓库绑定。 [本项目][dsh-host] | VS Code 的状态栏、终端和源码管理是宿主入口。Issue 自动链接、预填 PR、配置导入导出可按 DSH 工作流选做。 [上游][vs-readme] |

## 4. 建议优先级

### 第一批：分支右键和只读导航

1. **先在图中引用和分支列表补分支菜单。** 本地与远端先共用「聚焦分支」「定位到最新提交」「复制名称」，菜单根据上下文避免重复入口。如果已有一条「聚焦并定位」能满足操作，先保留这一条。复用现有分支查询和滚动定位。单击复制继续沿用。为右键菜单提供键盘入口，关闭后把焦点还给原对象。 [本项目引用][dsh-refs] · [现有分支聚焦][dsh-focus] · [上游菜单分发][vs-events]
2. **再补提交菜单。** 优先「与选中的提交比较」、复制 Hash/标题，以及详情中的父提交跳转。复用现有比较数据和文件 Diff，先把手势接进已有流程。验收以用户操作为准：能从图中比较两条不同提交，能跳到已加载的父提交，目标超出范围时有明确提示。 [本项目比较][dsh-compare] · [上游图表事件][vs-events]
3. **附注 Tag 详情可跟进。** 直接使用已返回的 Tag 对象、tagger、日期、正文和签名信息，显示签名时明确数据的现有语义。Stash Diff 单独验证多父提交及未跟踪文件。 [本项目元数据][dsh-read-meta] · [上游读取][vs-data-details]

关键验收：合并标签中本地名和远端小标各自命中，常规与图节点旁布局均可使用。右键或键盘打开菜单不会顺带复制、展开提交或改变分支。只读操作前后 HEAD、索引和工作区保持一致。

### 第二批：如果目标包含实际切分支，先做最小的本地检出

1. **先做本地分支右键「检出分支」，再让双击复用这一条动作。** 用户可以清楚分辨「聚焦分支」和「检出分支」。双击时应避免现有单击复制逻辑抢先执行或把标签变成「已复制」。如果继续采用只读定位，双击可以留空，分支聚焦已有清晰的菜单入口。 [本项目复制行为][dsh-refs] · [上游检出手势][vs-events] · [Git switch 文档][git-switch]
2. **由 DSH Host 校验当前会话、所选仓库和确切的本地引用。** 当前分支、已删除目标、前置状态已变化、目标被其他 worktree 占用、工作区或未跟踪文件与目标冲突等，均需有可辨认的结果。保留 Git 对本地改动的保护。成功或失败后按真实结果回读 HEAD、分支、图和工作区，避免重试或双击发出重复写入。写入端点与现有只读方法分别设计。 [本项目 Host 范围][dsh-host] · [Git switch 文档][git-switch]
3. **远端分支单独扩展。** 明确远端引用、要创建的本地分支、同名处理和跟踪关系。若需要 Pull，独立呈现其目标和结果。首批本地检出先验证正常切换、兼容的未提交改动、会覆盖的改动被拒绝、已占用 worktree 和切换仓库时定位正确。 [上游远端检出][vs-checkout] · [Git checkout 文档][git-checkout]

如果下一版主要解决「得开终端才能切分支」，第一批的分支菜单和第二批的本地检出可以先交付同一条流程，提交比较捷径、Tag 详情和其他只读增强随后补。

### 后续批次

- 日常查看能力优先做多分支选择、任意提交与工作区比较、Stash 只读 Diff。按使用频率再决定排序筛选记忆、回溯深历史、审阅记录和并排 Diff。 [上游功能][vs-readme]
- 仓库写入如果继续扩展，优先评估明确目标的 Fetch、从提交建本地分支或打 Tag，再按实际工作流做普通 Push/Pull。Fetch 会更新本地的远端跟踪引用，应与 v0.7.2 的「刷新本地数据」区分。 [Git Fetch 文档][git-fetch] · [远端管理与推送计划](https://github.com/WhitePlusMS/dsh-git-graph/blob/master/docs/BRANCH_ACTIONS_PLAN.md#阶段-9--远端管理fetch-与普通-push)
- Merge、Rebase、Cherry-pick、Revert、Reset、Clean、强推及远端删除涉及冲突处理、历史改写或删除后果，单独验收。把它们放进菜单的决定应建立在对应 Git 能力上。 [上游提交菜单][vs-commit] · [合并与冲突处理计划](https://github.com/WhitePlusMS/dsh-git-graph/blob/master/docs/BRANCH_ACTIONS_PLAN.md#阶段-10--合并类操作与冲突状态)

## 5. 验证范围

- 对照 v0.7.2 的界面事件、Host 端点及 Git 读取器，对照上游 v1.30.0 固定源码和官方设置。用 JSDOM 运行上游原始表格事件处理函数，覆盖本地、远端、合并标签、Tag、Stash、右键分发和两提交手势，15 条断言通过。此处验证的是事件路由，Git 命令由固定版本 Host 源码确认。 [上游事件][vs-events] · [上游 Git 调用][vs-git-checkout]
- 本地 TypeScript 检查通过。默认并行测试有一条 partial clone 用例触发 5 秒超时。用 `npm test -- --maxWorkers=1 --testTimeout=15000` 重跑全套，8 个测试文件通过，85 项通过，3 项 TODO。
- 隔离 VS Code 窗口中 Git Graph 命令未出现，桌面端手势未完成实测。本轮也未重新验收 DSH Web。版本发布时的真实 DSH 图谱、子模块切换和文件 Diff 记录见 [v0.7.2 Release](https://github.com/WhitePlusMS/dsh-git-graph/releases/tag/v0.7.2)。

[dsh-refs]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L75-L137
[dsh-row]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L317-L350
[dsh-branch]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1334-L1386
[dsh-focus]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1596-L1702
[dsh-host]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/remote-service.ts#L37-L110
[dsh-worktree]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L805-L887
[dsh-worktree-git]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/git.ts#L1042-L1131
[dsh-metadata]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L988-L1040
[dsh-read-meta]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/git.ts#L620-L683
[dsh-details]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L575-L633
[dsh-compare]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L889-L962
[dsh-file-row]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L440-L470
[dsh-file-view]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L643-L803
[dsh-settings]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1043-L1189
[dsh-filters]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1388-L1447
[dsh-query]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/domain.ts#L78-L99
[dsh-storage]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/settings.ts#L61-L123
[dsh-navigation]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1812-L1909
[dsh-repo-menu]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/client/GitGraphView.tsx#L1289-L1332
[dsh-repos]: https://github.com/WhitePlusMS/dsh-git-graph/blob/8f1e68c67df0935f9f80d916e2fceea44da1357a/src/git.ts#L778-L854
[vs-events]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L2142-L2287
[vs-filter]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L82-L92
[vs-checkout]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1561-L1591
[vs-combined]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L827-L858
[vs-git-checkout]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L821-L834
[vs-local]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L969-L1094
[vs-remote]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1236-L1331
[vs-commit]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1096-L1233
[vs-tag-stash]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1333-L1459
[vs-working]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1461-L1507
[vs-file-menu]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L2949-L3018
[vs-header]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/web/main.ts#L1749-L1806
[vs-data-details]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/dataSource.ts#L358-L385
[vs-native-diff]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/utils.ts#L418-L439
[vs-repos]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/src/repoManager.ts#L508-L528
[vs-readme]: https://github.com/mhutchie/vscode-git-graph/blob/881a9e613045bacbbadf8940f6b6c5b8bd699335/README.md#features
[vs-settings]: https://github.com/mhutchie/vscode-git-graph/wiki/Extension-Settings
[git-switch]: https://git-scm.com/docs/git-switch
[git-checkout]: https://git-scm.com/docs/git-checkout
[git-fetch]: https://git-scm.com/docs/git-fetch
