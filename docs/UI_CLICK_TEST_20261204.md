# Git Graph 1.0.0 侧边栏浏览器实测 · 2026-12-04

本机 DSH 0.2.2-rc.5，Web profile，Codex 内置浏览器。测试仓库 .scratch/ui-005112，裸远端为临时目录 graph-ui-005112/origin.git。

## 发现

1. 连续两次先复制 main，再单击提交行标注“复制引用 v1”的 Tag 徽标，都打开详情，剪贴板仍为 main。详情内的“复制引用 v1”确实复制了 v1。行内按钮应描述为打开 Tag 详情。
2. 新建 ui-tag、推送、删除本地标签，再拣选、还原、合并。标签已从图中消失，多个旧状态仍显示已新建、已推送和早先分支改名时的 HEAD。切仓后消失。Git 引用回读正确，问题在状态展示。

## 点击记录

| 功能 | 操作和结果 |
|---|---|
| 工作区 | 打开项目工作区、右栏、Git Graph。添加测试路径、空仓库、工作树、子模块及两个同名 twin，逐个切换并回读路径。扫描深度填 1 后扫描，移除一个 twin 后添加成功。 |
| 查找 | 作者 UI-Test 命中 2 条，大小写、正则、上一条、下一条和清除逐项点击，序号在 1/2、2/2 间变化。 |
| 筛选 | 切换四种引用类型、三种恢复选项、全部 refs、仅首父提交；填写 feature 过滤条件，保存 UI-test 预设并重置。分支菜单搜索、聚焦、显示全部。 |
| 列与设置 | 四个列宽分隔条方向键调整并双击复位；列头菜单三种排序及三列可见性均点击。设置内 17 个复选框逐个开关并回读 checked，5 个下拉遍历各选项，两个分页数值编辑并恢复，点击恢复默认显示。 |
| 提交与文件 | 点击工作区行、提交、与工作区比较、比较提交、更换基准及关闭比较。复制提交和父 Hash、路径和分支名回读正确。点击列表、树、开始审阅，打开唯一文件后自动结束。 |
| Diff | 单列显示新增 after，切换完整原文、旧版、新版和 Diff；旧新版号为 7aed6a3f、c58d292a，新版显示 before 和 after。 |
| 分支与远端 | 创建 ui-created，改名 ui-renamed 并推送，裸仓库回读指向 c58d292a。执行全部获取、获取到本地分支和拉取。跟踪检出、游离检出、单远端获取、清理远端分别打开确认框并取消。添加 qa，改名 qa-edited，删除并验证行消失。 |
| 提交写操作 | 拣选 feature 生成 565f479，还原生成 012c5ab，合并生成 8d944ee。Git log 与图谱吻合。 |
| Stash | 保存含未跟踪文件的 UI stash；应用、建分支、弹出、丢弃分别打开确认框并取消，点击复制名称与哈希。再次弹出并确认，工作区恢复 dirty.txt。 |
| 标签 | 标签详情复制目标 Hash；新建附注 ui-tag 并推送，生成 ZIP 和 TAR，两份均含 sample.txt。本地删除后，裸远端仍保留指向 c58d292a 的附注标签。 |
| 工单 | 新增仓库级规则，保存后回读，进入编辑后取消，移除并确认。 |

## 未验证

本轮未达成逐控件全覆盖。没有完整控件分母或截图索引。冲突恢复、写操作各选项组合、滚动分页、重载恢复审阅、所有快捷键、系统应用打开文件、特殊文件类型尚未完整验证。设置复选框验证了值变化，未逐个验收下游效果。

## 第二轮 · 同一仓库的侧边栏补测

本轮在 DSH 0.2.2-rc.5 的 Web profile 中打开 Git Graph 1.0.0，所有写操作以 .scratch/ui-005112 或其本机裸远端为目标。Git 命令用于准备测试数据、暂存冲突解决结果和独立回读。以下结果取代首轮对应项目的“未验证”。

### 首轮仅打开确认框的八项

| 操作 | 本轮确认后的结果 |
|---|---|
| 跟踪分支检出 | 有本地修改时显示保护提示并保留修改；保存本地修改后，创建并检出 qa-track-feature，Git 回读 upstream 为 origin/feature。 |
| 游离检出 | 确认检出 1016223e，界面显示“游离 HEAD · 1016223e”。双击本地分支回到 qa-conflict-base，reflog 记录了两次切换。 |
| 单远端获取 | 勾选 Prune 与 Prune Tags 后确认从本机 origin 获取。此项检验了确认路径，未给本次 fetch 单独制造新增远端提交。 |
| 清理远端 | 预置仅本地存在的 origin/ui-obsolete，点击确认清理，Git show-ref 回读该引用已不存在。 |
| 应用 Stash | 有冲突的本地修改时明确拒绝覆盖。切回干净的 main 后应用成功，文件含 stash 1，原 Stash 仍在。 |
| 从 Stash 建分支 | 由 ui-action-2 创建并检出 qa-stash-branch，ui-note.txt 恢复修改，该条目从 Stash 列表消失。 |
| 丢弃 Stash | 确认丢弃 ui-action-3，列表首项变为 ui-action-2。 |
| 保存工单编辑 | 将 URL 从 /issue/$1 改成 /review/$1，保存后表格和图中 #12 链接同步更新，最后移除测试规则。 |

### 浏览与显示

| 项目 | 实测结果 |
|---|---|
| 文件右键菜单 | 点击查看 Diff、历史原文、与工作文件比较、查看当前文件、系统应用打开、标记已阅、标记未阅、复制相对及绝对路径。路径分别回读 ui-note.txt 和测试仓库下的完整路径；Windows 检测到 ui-note.txt - Notepad 窗口。复制原文回读 first。 |
| 审阅持久化 | 在四文件提交 83acbdac 中审阅三个文件，刷新整个页面后重新选择同一仓库和提交，仍显示已阅 3/4，随后手动结束。 |
| 特殊文件 | ui-image.bin 提示二进制无法显示原文；ui-large.txt 提示 1,050,000 字节超过上限。两项均通过浏览器读取提示。 |
| 分页 | 初始条数和增量设为 2，出现并点击“加载更多提交”。另设首屏 12、增量 2，用滚轮滚动实际图谱容器，未点加载按钮，节点从 12 增至 14。 |
| 导航与布局 | Ctrl+F 打开查找，Esc 收起；Ctrl+Shift+F 打开设置，Esc 收起；H 定位 HEAD；Shift+F10 打开菜单。从 f00479ec 按向下选中 1016223e，按向上重新选中 f00479ec。列宽用鼠标拖动实测边界从 x=1194 到 1222，随后双击复位。 |
| 提交与仓库 | 展开提交关系，点击父提交和子提交；Ctrl 点击及右键与选中提交比较分别显示对应范围。点击隐藏提交、移除并恢复主仓库、隐藏并显示远端分支。保存并重新应用 qa-only 预设，筛选计数变为 1。 |
| 标签 | 重用 v1，确认框列出旧对象 7aed6a3f；点覆盖后本地 v1 指向 83acbdac。勾选“推送到远端”创建轻量标签 qa-remove-both，再勾选“同时从 origin 删除”。本地及裸远端均查不到该标签。 |

### 冲突与恢复

- 合并 qa-conflict-other 到 qa-conflict-base，制造 ui-second.txt 内容冲突；一次通过 UI 中止，一次在暂存解决结果后刷新、继续并确认。新合并提交 2749d14 的两个父提交为 1016223e 和 e6f03541。
- 普通拣选冲突分别验证中止、跳过、暂存解决结果并继续，最后生成 0c98e00。还原合并提交时选择第二父提交，也触发了冲突并成功中止。
- **新发现：暂不提交的拣选冲突没有界面恢复入口。** 从 0c98e00 所在测试分支右键合并提交 2749d14，选择拣选、第二父提交和暂不提交。确认后 Git 报冲突。关闭提示并刷新，页面显示存在未提交变更，但没有普通拣选冲突中的继续、跳过或中止按钮。Git status 显示 UU ui-second.txt，索引有三个未合并阶段，未发现 CHERRY_PICK_HEAD 或 sequencer。使用 Git 仅将本次冲突的测试文件恢复到 HEAD，已回到 main。建议至少在此状态显示如何安全恢复的提示。

全局工单规则补测：在主测试仓设置全局 /global/$1，切到其独立子模块，#12 链接同样解析为 /global/12。返回原仓后通过“确定移除 Git Graph 的全局工单链接吗”删除测试规则。

### 证据边界

两轮记录涵盖上述实际操作。尚未逐项证明每个设置的下游视觉效果、所有写入选项组合和故障后的刷新重试。未建立所有条件控件的完整分母，不据此宣称插件全功能通过。

## 第三轮 · 显示效果、写入选项和刷新重试

在内置浏览器操作已安装的 1.0.0，目标仍为 .scratch/ui-005112。以下组合均通过界面提交。以本机两个裸仓库 origin、qa3-backup 核对远端结果。每组 Pull、Merge、Cherry-pick 使用独立测试分支；用 git rev-parse、log、write-tree、ls-files、ls-remote 和 reflog 回读实际结果。

### 拉取已成功，刷新失败后重试

测试分支 qa3-pull-0 从 f00479ec 快进到 ed0c7230。在确认框打开后，只阻断本标签页的 /api/gitGraph/read，写入请求仍正常发送。界面出现“拉取已完成，图谱刷新失败。”解除阻断，点击“重试刷新”，图中 HEAD 变为 ed0c7230，显示“拉取完成：f00479ec → ed0c7230”。

| 浏览器网络事件 | 首次确认到失败提示 | 点击重试到图谱恢复 |
|---|---|---|
| remoteOperation 中的实际 action | pullBranch ×1、list ×1 | list ×1 |
| 图谱读取 | read 请求被阻断 | read 成功，另有 readCommit 和 metadata |
| Git 回读 | 分支 reflog 只记录一次快进 | 没有第二次分支移动 |

**结论：这次重试发起了零次 Pull、Fetch 或其他 Git 写入。** 判断依据是请求体中的 action。仅统计 remoteOperation 这个接口名会把查询远端的 list 误算为再次执行。

### 显示设置的实际前后效果

| 设置 | 浏览器渲染结果 |
|---|---|
| 日期、作者、Hash 列 | 三个开关分别取消，提交行分别少了日期、UI-Test、ed0c7230 对应单元格；重新启用后恢复。 |
| 标签和引用 | 分别隐藏 Tag、Stash、分支，v1、stash@{0}、qa3-source 对应按钮从图中消失。取消合并同名引用后，该行合并徽标数从 1 变 0，本地与远端名称分开。 |
| 非 HEAD 淡化 | 开启后 16 个提交行被淡化，浏览器计算透明度为 0.42；正常行基准为 1。 |
| 列表日期 | 显示模式从 2026/12/4 变为 2026/12/4 08:24:24，再变为 2026年12月4日周五。对同一拣选提交改用提交者日期，完整时间从 08:24:24 变成 08:27:05。 |
| 图样式与配色 | 在完整和紧凑模式下实测头像宽度为 18 和 15 像素。切换易辨识配色，SVG 前两种泳道颜色从 #0085d9、#d9008f 变为 #0072b2、#d55e00。 |
| 历史和分页 | 开启 reflog 可在图上找到无分支可达的 8a7906e，关闭即消失。分页及滚动的实际增量见第二轮。 |
| 五个右键菜单开关 | 隐藏后实际打开菜单，复制 Hash、复制标题、与工作区比较、隐藏对象四项消失。先选择其他提交以满足比较条件，单独验证“与选中提交比较”从存在变为消失。 |
| 正文格式和链接 | 使用包含普通 HTTPS 地址的提交正文；关闭时可点击链接数为 0，重新开启后为 1。 |
| 头像来源 | 使用合成作者 UI-Test。在自动获取和仅 Gravatar 两种模式下，最终均显示彩色首字母 U。验证了无照片时的呈现；此样本不能证明有真实照片时的显示。 |

### Pull 与 Merge

所有目标分支起点为 f00479e，来源 ed0c723，具备快进条件。下表“新提交”表示勾选“即使可以快进，也创建新的合并提交”。文件树 8889aca 对应写入后的完整内容。

| 新提交 | Squash | Pull | Merge | Merge 再勾暂不提交 |
|---|---|---|---|---|
| 关 | 关 | 快进 ed0c723 | 快进 ed0c723 | 仍快进 ed0c723，未生成新提交 |
| 开 | 关 | 双亲 beb4a3e | 双亲 e2b1213 | HEAD 保持 f00479e，MERGE_HEAD 指向 ed0c723，新增文件已暂存 |
| 关 | 开 | 单亲 3015a4c | 单亲 ff503f4 | HEAD 保持，暂存树为 8889aca |
| 开 | 开 | 单亲 5d0ae66 | 单亲 7cd31a4 | HEAD 保持，暂存树为 8889aca |

所有产生新 HEAD 的组合都核对了父提交和文件树。“暂不提交”遇到普通快进不会停下；需要保留待提交合并时可同时选择强制创建合并提交。

### 拣选和还原

- 普通提交的“记录来源 × 暂不提交”四组均执行。自动提交时得到 ccdcf32 和 6dff93e，只有勾选记录来源的提交含源 Hash 尾注。暂不提交的两组 HEAD 均为 f00479e，暂存树均为 8889aca，实际文件包含 QA written content。
- 合并提交 2749d14 的两个主线父提交分别与上述四组交叉，共八组。四组自动提交均得到源文件树 6b630c9；有来源尾注的是 64a72b9 和 63cc195，无尾注的是 1117588 和 065f125。四组暂不提交逐项核对 HEAD 仍为所选父提交，暂存树均为 6b630c9。
- 分别以父一和父二还原同一合并提交，生成 c78e699 和 df874f1；文件树分别等于父一的 7d1090a 和父二的 c9ee7a7。

### 其他写操作

| 操作 | 选项和 Git 结果 |
|---|---|
| 推送分支 | 仅 origin、仅 qa3-backup、两者都选，各交叉设置上游开关，共六组。两远端分别收到 a/b/e/f、c/d/e/f 测试分支。关闭上游的 a/c/e 配置为空，开启的 b/d/f 分别跟踪 origin、qa3-backup、qa3-backup。双推送仍只有一个上游。 |
| 指定远端获取 | Prune 与 Prune Tags 四种组合均点击确认。两项都关时过期分支和标签均保留；仅 Prune 时删除过期分支、保留标签；两者都开均删除。仅 Prune Tags 会在提交后收到“获取时清理 Tag 需要同时启用 Prune”，该组合未执行清理。 |
| 获取到本地分支 | 选择需要非快进更新的分支，不勾强制时拒绝；强制获取后本地 qa3-fetch-target 指向远端的 f00479e。 |
| 新建远端 | 指定或留空 Push URL 与立即获取交叉四组。关闭立即获取时两个远端的跟踪引用数均为 0，开启时均为 10；git remote get-url --push 分别回读为独立推送地址或 Fetch 地址。测试后移除这四个临时远端。 |
| 创建分支 | 不勾创建后检出时留在 qa3-stash；勾选后切到 qa3-create-1。两个新分支均指向 ed0c723，reflog 记录了后一次切换。 |
| 创建、推送与删除 Tag | 轻量和附注分别交叉不推送、推 origin、推 qa3-backup，共六组。回读对象类型为 commit 或 tag，剥离后均为 ed0c723。另从已有标签独立测试推单个远端和同时推两个远端。删除测试的三个标签最初均在两端：仅删本地后两端均保留；指定远端后只在另一端保留。 |
| Stash | 关闭包含未跟踪文件时保存两个父提交，开启时为三个，第三父树含 dirty.txt 和 qa3-untracked.txt。应用及弹出都测试恢复索引的开关：开启时索引为单行 index，工作文件额外包含 worktree；关闭时本例的新增文件在索引中已经包含两行。apply 保留条目，pop 后列表回到原来的 ui-action-1。 |

本轮保留 QA 分支和裸远端引用供复查。结束时切回 main，原有 a/、b/、dirty.txt 仍为未跟踪状态。此次故障注入仅覆盖已安装版本的 Pull 后读图失败路径。

## 修复后复测 · 窄侧栏、标签和拣选冲突

仍使用侧边栏内置浏览器和 ui-005112 测试仓库。

| 复测项 | 观察结果 |
|---|---|
| 未提交变更工具栏 | 在 480、703、1024 像素视口，工具栏可用宽度分别为 180、378、699 像素，滚动宽度与可用宽度相等。窄屏标题仍是一行，选框可换行。 |
| 头像 | 用本机测试服务返回一张合成图片。打开真实头像后，浏览器成功解码图片，原始宽度为 1 像素，来源标记为 host。结束后恢复头像设置与 origin 地址。此项覆盖成功响应，公网头像服务可用性未经测试。 |
| 标签入口和操作提示 | 点击“Tag 详情：v1”打开详情，再点“复制引用 v1”，界面显示“已复制”，剪贴板回读 v1。检出后开始下一次写操作，旧检出提示消失。 |
| 暂不提交的拣选冲突 | 在 0c98e00 上拣选 2749d14，选第二父提交，分别测试中止、跳过和解决后继续。三次均能从界面恢复。继续前后 HEAD 均为 0c98e00，暂存树均为 ad0f48c6bf58d82b3d8c57302d7654ad1e775478，解决结果保留在暂存区。已有暂存内容的保护另由真实 Git 自动化用例验证。 |
| 刷新重试 | 第三轮的网络记录区分了 pullBranch 和 list。本轮再次读取 qa3-pull-0 的完整分支 reflog，创建后仅有一次 f00479e 到 ed0c723 的快进。故障注入覆盖 Pull 后读图失败。 |

类型检查、构建通过。自动化回归 26 个测试文件、220 项通过；仓库已有 3 项 TODO 涉及网关超时、未映射错误及客户端重建错误对象。指定远端获取的选项联动已修复，详见下段。测试结束时回到 main，保留 a/、b/ 和 dirty.txt，测试服务已停止。

### 远端获取选项修复后复测

在 origin 获取确认框中，初始 Prune 关闭，Prune Tags 禁用。打开 Prune 后可以勾选两项，再关闭 Prune，Prune Tags 同时显示为未选且禁用。按“确认获取”，进度对话框消失，获取按钮恢复可用，Git 回读 FETCH_HEAD 为 7aed6a3f。工具栏的“从所有远端获取”也按 Prune 开关构造请求；本次修复后的侧栏复测针对指定远端确认框。

本机 DSH web profile 已安装修复后的 1.0.0，安装目录内 client.js、git.js 的 SHA256 分别与本次构建一致，常用 profile 启动日志确认 Git Graph Host 已注册。

## 逐功能覆盖核查

目前没有可复核的逐控件覆盖率。前三轮表格按功能分组，同一功能在不同菜单、对象类型和仓库状态下可能有不同入口。

| 本次补测 | 浏览器操作与独立核对 |
|---|---|
| 从所有远端获取 | 在本地裸远端 origin 与 qa3-backup 各建立一条此前本地不存在的分支；测试仓库临时设置 fetchAndPruneTags=true，fetchAndPrune 采用默认 false。首次点击后回读尚未出现引用；第二次捕获到 list、fetch、list，请求中的 prune 和 pruneTags 均为 false。界面出现两个名称，Git 回读 origin/qa-audit-fetchall-origin 为 7aed6a3f，qa3-backup/qa-audit-fetchall-qa3-backup 为 f00479ec，均匹配远端。已恢复配置，保留测试引用。首次点击没有录制网络事件，原因未确认。 |
| 提交右键菜单键盘导航 | 对 63cc1953 打开菜单，End 将焦点从“复制完整 Hash”移到“在图中隐藏此对象”，Home 回到首项，Esc 后菜单项数从 10 变为 0。 |

仍缺的证据包括分支、文件和 Stash 菜单各自的键盘焦点行为；17 个显示复选框及 5 个下拉项与下游结果的一一对应；网关超时、未映射错误和客户端错误重建的三个 TODO。Pull 刷新失败已验证；其他写操作需要按实际提供的失败和恢复入口分别列项。首次点击为何未观察到获取结果也待排查。

## 右键菜单键盘复测与修复

测试环境为内置浏览器、ui-005112。使用 Shift+F10 打开菜单。以下数量为本次指定对象和状态下实际出现的可用项。

| 对象 | 菜单项 | 实测结果 |
|---|---:|---|
| 本地分支 qa3-parent-2-1 | 6 | 逐项向下直到回到首项；Home、End 分别到首尾，Esc 回到原分支。 |
| stash@{0} | 6 | 修复前向下键反复落在“应用 Stash”；修复后逐项经过应用、建分支、弹出、丢弃、复制名称、复制哈希，并回到首项。Esc 回到原 Stash。 |
| 轻量标签 v1 | 4 | 修复后依次经过删除、推送、归档、复制。Home、End 和 Esc 正常。 |
| 提交 83acbdac 的 ui-note.txt | 7 | 修复前在文件菜单按方向键会连带改变后台提交，退出后文件按钮消失。修复后遍历七项并循环，Esc 后提交仍是 83acbdac，文件按钮实际持有焦点。 |

四类菜单分别从首项按向上键均到达末项，Esc 均回到各自入口。以上是键盘导航验证，各写命令的执行结果见前几轮。

### 显示设置与实测记录对应

从当前设置界面重新清点到 17 个复选框、5 个下拉框和 2 个数字输入框。以下对应的是先前轮次已经观察到的效果，本轮重新核对了控件名称与数量。

| 控件 | 已观察到的结果 |
|---|---|
| 合并同名本地与远端标签；显示 Tag、分支、Stash | 合并徽标数 1→0，三类引用按钮分别消失。 |
| 滚动到底自动加载；初始提交数、每次加载条数 | 实际滚动后由 12 行增至 14 行；另以首屏 2 行验证加载按钮出现。 |
| 包含 reflog 历史；淡化非 HEAD 历史 | 切换后不可达提交出现或消失；16 行透明度变化到 0.42。 |
| 五项右键菜单可见性 | 复制 Hash、复制标题、与选中提交比较、与工作区比较、隐藏对象，均打开真实菜单比较过。 |
| 获取真实作者头像；头像来源 | 合成宿主图片成功解码；两种来源在缺图时均显示 U。未单独证明仅 Gravatar 模式的成功图片来源。 |
| 显示日期列、作者列、Hash 列 | 各自单元格消失并恢复。 |
| 提交正文格式与链接 | 同一正文的可点击链接数 0→1。 |
| 日期来源、日期格式 | 对同一提交观察到作者与提交者的不同时间；简短、完整、含周几三个输出均有记录。 |
| 图样式、泳道配色 | 两个图样式的头像宽度为 18/15 像素；两套配色的 SVG 泳道颜色均已回读。 |

剩余覆盖包括三项网关 TODO、首次获取未观察到结果的原因、仅 Gravatar 成功路径，以及其他写操作实际提供的失败与恢复入口。

## 故障注入、网关和头像补测

### 成功写入后的重试

在 83acbdac 创建本地分支时阻断图谱读取，复现“分支已出现，旧的回读失败提示仍显示”。修复后，对以下每一行重新阻断读取，等待页面报告写入完成但回读失败，解除阻断后点击图谱“重试”。逐次读取网络请求体，remoteOperation 的 action 是 list。

| 操作 | 首次写入请求 | 点击重试后的结果 |
|---|---|---|
| 创建 qa-fault-create-fixed | createBranch ×1 | 仅读取，提示消失，新分支出现。 |
| 改为 qa-fault-rename-fixed | renameBranch ×1 | 仅读取，提示消失。分支 reflog 只有创建和改名两条。 |
| 创建轻量 Tag qa-fault-tag-fixed | addTag ×1 | 仅读取，提示消失，显示目标 83acbdac。 |
| 检出 qa-fault-rename-fixed | checkout ×1 | 仅读取，提示消失，分支选择器显示新分支；最后通过界面检出 main。 |

Git 回读分支与标签均为 83acbdac98f05254e7871d850ba358d3d1024c02。Pull 的专用刷新按钮另见第三轮。

### 读取错误后的按钮

通过测试标签页的网络阻断触发失败，解除后逐项点“重试”。仓库清单重新调用 repositories；图谱与未提交清单恢复时也会查询依赖的图谱数据。提交详情调用 readCommit；提交文件 Diff 调用 readFileDiff；历史原文和当前文件原文分别调用 readFile；工作区文件 Diff 及与历史文件比较分别调用 readWorkingTreeFile；两个提交比较恢复 83acbdac → d425d165；Stash 详情重新读取 metadata 和 readCommit；底部“标签 · Stash”清单重新读取 metadata。所有对应面板都退出错误状态。

### 首次获取、头像和网关

- 在测试服务启动后的首页重新观察到宿主“开始使用”弹窗。弹窗打开时点击图谱的全部获取位置，弹窗消失，捕获到零次 remoteOperation 请求。弹窗消失后点击一次，捕获 list、fetch、list；两个图谱徽标出现，Git 回读 origin 的测试分支为 7aed6a3，qa3-backup 为 f00479e。这说明宿主弹窗可以造成上轮现象。上轮首次点击没有录制网络，无法追溯证明当时的原因。
- 仅 Gravatar 模式下，仅在隔离 DSH 进程为测试邮箱对应的 Gravatar URL 返回一张合成 GIF；主机记录一次匹配，页面出现 32 个 Gravatar 图片节点，抽检图片 complete=true、naturalWidth=1。关闭头像后数量回到 0，并恢复自动来源。测试覆盖提供方选择、解码与页面显示，公网服务可用性未实测。
- 三项网关 TODO 已替换为可执行回归。覆盖 30 秒配置的超时信号（测试时缩短等待）、普通 Git 文件错误被 SDK 编码成 gateway/internal、挂载的客户端读方法从 JSON 重建 RemoteError。编码采用 SDK 自带的共享错误编码入口，传输用内存模拟。全量 26 个测试文件、223 项通过，类型检查和构建通过。
- 仍需按 README 的条件入口继续核查，例如已有本地分支的跟踪检出、签名附注标签、两提交比较正反方向的审阅进度，以及重命名文件的新旧路径。不能从上述故障注入或 223 项自动化推导出所有 UI 条件均已实点。

## 条件入口复测 · 签名、已有分支、审阅方向和文件改名

| 场景 | 界面操作与核对结果 |
|---|---|
| 复用已有本地分支 | 从 origin/feature 的菜单打开“跟踪分支检出”，填写已有的 qa-fault-rename-fixed，勾选“不修改 upstream”后确认。界面显示已检出且 upstream 未设置。Git 回读 HEAD 为本地原 tip 83acbdac，远端仍为 c58d292a，upstream 为空。最后通过图谱切回 main。 |
| 签名附注 Tag | 为测试仓临时配置 SSH 签名。第一次使用无法无交互解锁的测试密钥时，界面显示失败，git show-ref 确认标签不存在。改用一次性测试密钥，在原确认框中重新提交，界面显示已创建 qa-signed-condition。git cat-file 判定为 tag，剥离后指向 9d21a17a；git verify-tag 验签通过，签名者 graph-qa，算法 ED25519。测试结束移除临时私钥和仓库签名配置。 |
| 比较方向与审阅 | d425d165 → 83acbdac 原有四个文件，只标记 ui-note.txt，得到 1/4。反向打开初始 0/4，标记 ui-second.txt 和 ui-large.txt 后得到 2/4。两边分别关闭再打开，正向恢复 1/4，反向恢复 2/4；结束正向审阅后，反向仍保留 2/4。最后结束反向审阅。 |
| 重命名文件 | 在独立测试分支上准备 R100 重命名，界面显示 ui-note.txt → renamed-note.txt。切换旧版和新版并等待原文加载，分别显示 f00479ec · ui-note.txt 和 9d21a17a · renamed-note.txt，均能读到 first stash 1。Git 回读两路径的 blob 均为 794bcbb2。 |
| 标签目标定位、隐藏与恢复 | 点击标签详情中的“定位到目标提交”后，图中选中 9d21a17a。隐藏该提交并单项恢复；随后同时隐藏它与 83acbdac，点“全部恢复”，两个图节点都重新出现。 |
| 工单链接菜单 | 临时配置本机 URL 规则，在 #12 的右键菜单按向下键选中复制。剪贴板回读 http://127.0.0.1:3619/#qa-issue-12；点击“打开 URL”，新标签页地址与复制值一致。关闭新标签页并移除规则后，#12 链接数为零。 |

测试仓库保留 qa-rename-paths 和签名标签供复查。正式项目本轮仅更新本报告和更新说明。仍需逐项对照的条件控件包括还原冲突后的“跳过”和“解决后继续”（早先还原实测到中止，另有普通拣选的跳过与继续），以及另一个工作树已占用分支时的界面反馈。完整逐控件覆盖率尚未核定。

## 还原冲突、工作树占用、Stash 冲突与多层文件树

| 用例 | 实际结果 |
|---|---|
| 还原冲突后跳过 | 在 0c98e00 上还原合并提交 2749d14，选第二父提交。冲突后从侧栏点击“跳过”并确认，HEAD 保持 0c98e00，git ls-files -u 为空，REVERT_HEAD 消失。 |
| 解决后继续还原 | 再次制造相同冲突。Git 记录 ui-second.txt 三个未合并阶段；手工解决并暂存后点刷新、继续并确认。新提交 7db2e28 的唯一父提交是 0c98e00，提交树与继续前的暂存树均为 433d7180，提交内文件包含手工解决文本。 |
| 其他工作树占用 | 尝试检出由 ui-005112-wt 占用的 worktree-test，界面提示已在另一个 Git worktree 中检出，当前分支未切换。发现后续操作完成仍显示旧错误；修复后再次触发占用错误，点击“从所有远端获取”，网络依次出现 list、fetch、list，旧错误消失，仍为 main。 |
| Stash 弹出冲突 | 预置测试 Stash 3f640ad，并在独立分支提交冲突内容。界面确认弹出后提示 qa-pop.txt 冲突及条目已保留。Git 仍列出同一 Stash，文件在索引中有三个冲突阶段，原 Stash f0a533d 也仍在。回读后仅清理本次测试文件及新建的 Stash。 |
| 多层文件树 | 打开 56b6f36a，收起 inner，file.txt 隐藏而 peer.txt 仍可见；再收起 qa-review-tree / outer，两者均隐藏。重新展开并点击 file.txt，差异面板路径为 qa-review-tree/outer/inner/file.txt。 |

### 源码入口核查

按 TypeScript JSX 语法树检查 src/client 下的按钮、输入框、选择框、链接、折叠标题，以及带鼠标或键盘处理器的其他元素。实际入口分布如下。动态列表会根据数据生成多个实例，通用组件也可在不同位置重复使用，因此源码元素数不能换算成点击覆盖率。

| 源文件 | 交互入口 |
|---|---|
| GitGraphView.tsx | 提交图节点与行、分支与提交菜单、Tag/Stash 菜单、跟踪与游离检出、创建及改名、标签写操作、文件菜单和树、提交关系、文件审阅、原文与 Diff、工作区与两提交比较、元数据、列宽、仓库、分支、查找、筛选、显示设置与错误反馈。 |
| RemoteSettings.tsx | 远端表格、命令确认框和操作反馈，以及各操作的动态参数。 |
| IssueSettings.tsx、IssueLink.tsx | 工单规则编辑、移除，以及提交中的链接和右键菜单。 |
| RichMessage.tsx | 提交正文中的普通链接。 |

已有报告按功能记录实测。尚缺对同一通用控件各具体入口的逐项证据，例如工作区面板内选择历史基准再点比较，以及 Stash 详情里的基准、索引和未跟踪父提交复制入口。全量 26 文件、223 项自动化通过。

## 工作区历史基准、Stash 剪贴板和分支筛选键盘回归

- 在未提交变更面板选择 83acbdac，点击“比较所选历史提交”。比较列表显示 M ui-note.txt 和三个新增项 a/twin/、b/twin/、dirty.txt。前者与 git diff --name-status 83acbdac 一致，后三项与 git ls-files --others --exclude-standard 一致。
- 单独构造含未跟踪父提交的测试 Stash。展开“详细信息”，逐个点击复制并回读剪贴板；完整 Hash 为 19336009，原基准为 f00479ec，索引为 98e77767，未跟踪父提交为 72e8b611。核对使用完整 40 位值，均与 git log --format="%H %P" 一致。首次立即读取完整 Hash 时剪贴板尚未更新，重新点击并等待“已复制”后核对通过。复制选择器实际为 refs/stash@{0}。
- 在工单规则输入无效表达式并保存，进入错误对话框；点“返回修改”保留输入，再次提交后点“关闭”回到添加入口。查找栏启用正则并输入未闭合方括号，上一条与下一条都禁用，错误可见；改成 QA 后错误消失，两项恢复可用。
- **更正前面“本地分支菜单 6 项”的记录。** qa3-parent-2-1 右键菜单实际有 7 个可操作命令。旧版把筛选命令渲染成普通按钮，鼠标可点击，方向键从推送直接跳到复制。修复后，按向下键从推送到达筛选，按 Enter 加入后页面显示正在筛选 1 个分支，再用键盘移除后计数消失。新增自动化断言验证从复制按向上键可到达筛选。

## 可复核的源码交互入口索引

按当前工作树 JSX 逐行列出原生控件和带点击、双击、右键、指针按下或键盘处理器的元素。监听事件的容器也计入，同一循环生成的菜单项只占一个声明。具体运行条件和人工结果见前文。本索引表示已盘点源码，不证明每行都已实点。

各文件声明数为 GitGraphView.tsx 191、IssueLink.tsx 4、IssueSettings.tsx 8、RemoteSettings.tsx 28、RichMessage.tsx 1。

### GitGraphView.tsx

| 行 | 所在组件或渲染函数 | 元素 | 标签或命令定位符 | 核对记录（本报告行号） |
|---|---|---|---|---|
| [444](../src/client/GitGraphView.tsx#L444) | CopyButton | button | data-copy-state {state} | 有记录 · 第 261 行 |
| [584](../src/client/GitGraphView.tsx#L584) | BranchContextMenu | div | data-branch-menu | 有记录 · 第 171 行 |
| [587](../src/client/GitGraphView.tsx#L587) | BranchContextMenu | button | data-branch-action "focus" | 有记录 · 第 540 行 |
| [589](../src/client/GitGraphView.tsx#L589) | BranchContextMenu | button | data-branch-action "checkout" | 有记录 · 第 207 行 |
| [591](../src/client/GitGraphView.tsx#L591) | BranchContextMenu | button | data-branch-action "track" | 有记录 · 第 226 行 |
| [593](../src/client/GitGraphView.tsx#L593) | BranchContextMenu | button | data-branch-action "fetch-local" | 有记录 · 第 126 行 |
| [595](../src/client/GitGraphView.tsx#L595) | BranchContextMenu | button | data-branch-action "rename" | 有记录 · 第 205 行 |
| [597](../src/client/GitGraphView.tsx#L597) | BranchContextMenu | button | data-branch-action "merge" | 有记录 · 第 107 行 |
| [599](../src/client/GitGraphView.tsx#L599) | BranchContextMenu | button | data-branch-action "pull" | 有记录 · 第 81 行 |
| [601](../src/client/GitGraphView.tsx#L601) | BranchContextMenu | button | data-branch-action "push" | 有记录 · 第 124 行 |
| [603](../src/client/GitGraphView.tsx#L603) | BranchContextMenu | button | data-branch-action "filter" | 有记录 · 第 263 行 |
| [605](../src/client/GitGraphView.tsx#L605) | BranchContextMenu | button | data-branch-action "copy" | 有记录 · 第 18 行 |
| [635](../src/client/GitGraphView.tsx#L635) | CheckoutCommitDialog | dialog | 检出此提交 | 有记录 · 第 532 行 |
| [641](../src/client/GitGraphView.tsx#L641) | CheckoutCommitDialog | input | {event => setAlwaysAccept(event.target.checked)} | 有记录 · 第 532 行 |
| [645](../src/client/GitGraphView.tsx#L645) | CheckoutCommitDialog | button | 取消 | 有记录 · 第 20 行 |
| [646](../src/client/GitGraphView.tsx#L646) | CheckoutCommitDialog | button | 确认检出 | 有记录 · 第 532 行 |
| [758](../src/client/GitGraphView.tsx#L758) | CommitContextMenu | div | data-commit-menu | 有记录 · 第 161 行 |
| [761](../src/client/GitGraphView.tsx#L761) | CommitContextMenu | button | data-commit-action "copy-hash" | 有记录 · 第 539 行 |
| [763](../src/client/GitGraphView.tsx#L763) | CommitContextMenu | button | data-commit-action "copy-subject" | 有记录 · 第 539 行 |
| [765](../src/client/GitGraphView.tsx#L765) | CommitContextMenu | button | data-commit-action "compare" | 有记录 · 第 56 行 |
| [770](../src/client/GitGraphView.tsx#L770) | CommitContextMenu | button | data-compare-working-tree | 有记录 · 第 51 行 |
| [775](../src/client/GitGraphView.tsx#L775) | CommitContextMenu | button | data-commit-action "add-tag" | 有记录 · 第 206 行 |
| [780](../src/client/GitGraphView.tsx#L780) | CommitContextMenu | button | data-commit-action "create-branch" | 有记录 · 第 204 行 |
| [785](../src/client/GitGraphView.tsx#L785) | CommitContextMenu | button | data-commit-action "checkout" | 有记录 · 第 39 行 |
| [789](../src/client/GitGraphView.tsx#L789) | CommitContextMenu | button | data-commit-action "cherryPick" | 有记录 · 第 116 行 |
| [791](../src/client/GitGraphView.tsx#L791) | CommitContextMenu | button | data-commit-action "revert" | 有记录 · 第 118 行 |
| [793](../src/client/GitGraphView.tsx#L793) | CommitContextMenu | button | data-commit-action "merge" | 有记录 · 第 108 行 |
| [795](../src/client/GitGraphView.tsx#L795) | CommitContextMenu | button | data-commit-action "hide" | 有记录 · 第 230 行 |
| [886](../src/client/GitGraphView.tsx#L886) | ReferenceMenu | div | {label} | 有记录 · 第 172 行 |
| [890](../src/client/GitGraphView.tsx#L890) | ReferenceMenu | button | data-tag-action {kind === 'tag' ? item.action : undefined} | 有记录 · 第 129 行 |
| [970](../src/client/GitGraphView.tsx#L970) | FileContextMenu | div | data-file-menu | 有记录 · 第 51 行 |
| [973](../src/client/GitGraphView.tsx#L973) | FileContextMenu | button | data-file-action "diff" | 有记录 · 第 51 行 |
| [975](../src/client/GitGraphView.tsx#L975) | FileContextMenu | button | data-file-action "history" | 有记录 · 第 51 行 |
| [977](../src/client/GitGraphView.tsx#L977) | FileContextMenu | button | data-file-action "compare-working" | 有记录 · 第 51 行 |
| [979](../src/client/GitGraphView.tsx#L979) | FileContextMenu | button | data-file-action "open-working" | 有记录 · 第 51 行 |
| [981](../src/client/GitGraphView.tsx#L981) | FileContextMenu | button | data-file-action "open-external" | 有记录 · 第 51 行 |
| [983](../src/client/GitGraphView.tsx#L983) | FileContextMenu | button | data-file-action "review" | 有记录 · 第 51 行 |
| [987](../src/client/GitGraphView.tsx#L987) | FileContextMenu | button | data-file-action "copy-relative" | 有记录 · 第 51 行 |
| [989](../src/client/GitGraphView.tsx#L989) | FileContextMenu | button | data-file-action "copy-absolute" | 有记录 · 第 51 行 |
| [1075](../src/client/GitGraphView.tsx#L1075) | TrackingCheckoutDialog | div | 跟踪分支检出确认 | 有记录 · 第 226 行 |
| [1085](../src/client/GitGraphView.tsx#L1085) | TrackingCheckoutDialog | input | 目标本地分支 | 有记录 · 第 226 行 |
| [1091](../src/client/GitGraphView.tsx#L1091) | TrackingCheckoutDialog | input | data-tracking-existing | 有记录 · 第 226 行 |
| [1106](../src/client/GitGraphView.tsx#L1106) | TrackingCheckoutDialog | button | 取消 | 有记录 · 第 20 行 |
| [1107](../src/client/GitGraphView.tsx#L1107) | TrackingCheckoutDialog | button | data-tracking-submit | 有记录 · 第 226 行 |
| [1176](../src/client/GitGraphView.tsx#L1176) | CreateBranchDialog | div | 创建分支 | 有记录 · 第 204 行 |
| [1201](../src/client/GitGraphView.tsx#L1201) | CreateBranchDialog | input | 分支名 | 有记录 · 第 204 行 |
| [1206](../src/client/GitGraphView.tsx#L1206) | CreateBranchDialog | input | data-create-branch-checkout | 有记录 · 第 128 行 |
| [1219](../src/client/GitGraphView.tsx#L1219) | CreateBranchDialog | button | data-create-branch-cancel | 有记录 · 第 539 行 |
| [1221](../src/client/GitGraphView.tsx#L1221) | CreateBranchDialog | button | data-create-branch-submit | 有记录 · 第 204 行 |
| [1338](../src/client/GitGraphView.tsx#L1338) | AddTagDialog | div | 新建 Tag | 有记录 · 第 129 行 |
| [1363](../src/client/GitGraphView.tsx#L1363) | AddTagDialog | input | 标签名 | 有记录 · 第 129 行 |
| [1372](../src/client/GitGraphView.tsx#L1372) | AddTagDialog | select | 标签类型 | 有记录 · 第 129 行 |
| [1385](../src/client/GitGraphView.tsx#L1385) | AddTagDialog | textarea | 标签说明 | 有记录 · 第 227 行 |
| [1393](../src/client/GitGraphView.tsx#L1393) | AddTagDialog | input | 推送到远端 | 有记录 · 第 57 行 |
| [1405](../src/client/GitGraphView.tsx#L1405) | AddTagDialog | select | 推送到远端 | 有记录 · 第 129 行 |
| [1434](../src/client/GitGraphView.tsx#L1434) | AddTagDialog | button | data-add-tag-rename | 有记录 · 第 531 行 |
| [1436](../src/client/GitGraphView.tsx#L1436) | AddTagDialog | button | data-add-tag-overwrite | 有记录 · 第 57 行 |
| [1446](../src/client/GitGraphView.tsx#L1446) | AddTagDialog | button | data-add-tag-cancel | 有记录 · 第 531 行 |
| [1448](../src/client/GitGraphView.tsx#L1448) | AddTagDialog | button | data-add-tag-submit | 有记录 · 第 227 行 |
| [1528](../src/client/GitGraphView.tsx#L1528) | TagActionDialog | div | data-tag-dialog {action} | 有记录 · 第 534 行 |
| [1547](../src/client/GitGraphView.tsx#L1547) | TagActionDialog | input | data-tag-push-remote {remote} | 有记录 · 第 534 行 |
| [1554](../src/client/GitGraphView.tsx#L1554) | TagActionDialog | input | {event => setDeleteRemote(event.target.checked ? dialog.remotes[0]! : '')} | 有记录 · 第 129 行 |
| [1559](../src/client/GitGraphView.tsx#L1559) | TagActionDialog | select | 仅删除本地 | 有记录 · 第 129 行 |
| [1565](../src/client/GitGraphView.tsx#L1565) | TagActionDialog | select | {event => setFormat(event.target.value === 'zip' ? 'zip' : 'tar')} | 有记录 · 第 23 行 |
| [1582](../src/client/GitGraphView.tsx#L1582) | TagActionDialog | button | data-tag-push-cancel | 有记录 · 第 534 行 |
| [1584](../src/client/GitGraphView.tsx#L1584) | TagActionDialog | button | data-tag-push-submit | 有记录 · 第 129 行 |
| [1647](../src/client/GitGraphView.tsx#L1647) | RenameBranchDialog | div | 重命名分支 | 有记录 · 第 205 行 |
| [1674](../src/client/GitGraphView.tsx#L1674) | RenameBranchDialog | input | 新分支名 | 有记录 · 第 205 行 |
| [1685](../src/client/GitGraphView.tsx#L1685) | RenameBranchDialog | button | data-rename-branch-cancel | 有记录 · 第 539 行 |
| [1687](../src/client/GitGraphView.tsx#L1687) | RenameBranchDialog | button | data-rename-branch-submit | 有记录 · 第 205 行 |
| [1907](../src/client/GitGraphView.tsx#L1907) | GraphSvg | g | data-commit-node {node.commit.hash} | 有记录 · 第 229 行 |
| [1979](../src/client/GitGraphView.tsx#L1979) | CommitRow | div | data-commit-hash {commit.hash} | 有记录 · 第 229 行 |
| [2134](../src/client/GitGraphView.tsx#L2134) | FileLeaf | button | data-graph-file {change.newPath} | 有记录 · 第 51 行 |
| [2209](../src/client/GitGraphView.tsx#L2209) | renderNode | button | data-file-review {pendingFolders.has(node.fullPath) ? 'pending' : undefined} | 有记录 · 第 243 行 |
| [2252](../src/client/GitGraphView.tsx#L2252) | ViewToggle | button | 列表 | 有记录 · 第 18 行 |
| [2253](../src/client/GitGraphView.tsx#L2253) | ViewToggle | button | 树 | 有记录 · 第 18 行 |
| [2279](../src/client/GitGraphView.tsx#L2279) | FileReviewControls | button | data-file-review-toggle | 有记录 · 第 228 行 |
| [2313](../src/client/GitGraphView.tsx#L2313) | CommitRelations | summary | 提交关系 | 有记录 · 第 56 行 |
| [2379](../src/client/GitGraphView.tsx#L2379) | CommitDetails | button | 关闭比较 | 有记录 · 第 18 行 |
| [2404](../src/client/GitGraphView.tsx#L2404) | CommitDetails | button | data-parent-jump {parent} | 有记录 · 第 56 行 |
| [2420](../src/client/GitGraphView.tsx#L2420) | CommitDetails | button | data-child-jump {child} | 有记录 · 第 56 行 |
| [2438](../src/client/GitGraphView.tsx#L2438) | CommitDetails | button | 重试 | 有记录 · 第 213 行 |
| [2442](../src/client/GitGraphView.tsx#L2442) | CommitDetails | summary | 提交说明 | 有记录 · 第 547 行 |
| [2584](../src/client/GitGraphView.tsx#L2584) | FileSource | button | 重试 | 有记录 · 第 213 行 |
| [2637](../src/client/GitGraphView.tsx#L2637) | WorktreeSource | button | 关闭 | 有记录 · 第 51 行 |
| [2639](../src/client/GitGraphView.tsx#L2639) | WorktreeSource | button | 重试 | 有记录 · 第 213 行 |
| [2706](../src/client/GitGraphView.tsx#L2706) | FileViewer | button | 关闭 | 有记录 · 第 19 行 |
| [2710](../src/client/GitGraphView.tsx#L2710) | FileViewer | button | Diff | 有记录 · 第 19 行 |
| [2711](../src/client/GitGraphView.tsx#L2711) | FileViewer | button | 完整原文 | 有记录 · 第 229 行 |
| [2714](../src/client/GitGraphView.tsx#L2714) | FileViewer | button | 该版本中不存在此文件。 | 有记录 · 第 229 行 |
| [2715](../src/client/GitGraphView.tsx#L2715) | FileViewer | button | 该版本中不存在此文件。 | 有记录 · 第 229 行 |
| [2717](../src/client/GitGraphView.tsx#L2717) | FileViewer | button | 切换并排/单列 Diff | 有记录 · 第 19 行 |
| [2723](../src/client/GitGraphView.tsx#L2723) | FileViewer | button | 重试 | 有记录 · 第 213 行 |
| [2754](../src/client/GitGraphView.tsx#L2754) | WorkingTreeChangesPanel | select | 选择历史基准提交 | 有记录 · 第 260 行 |
| [2759](../src/client/GitGraphView.tsx#L2759) | WorkingTreeChangesPanel | button | data-worktree-baseline-compare | 有记录 · 第 260 行 |
| [2761](../src/client/GitGraphView.tsx#L2761) | WorkingTreeChangesPanel | button | 关闭 | 有记录 · 第 541 行 |
| [2763](../src/client/GitGraphView.tsx#L2763) | WorkingTreeChangesPanel | button | 重试 | 有记录 · 第 213 行 |
| [2818](../src/client/GitGraphView.tsx#L2818) | WorkingTreeFileViewer | button | 切换并排/单列 Diff | 有记录 · 第 541 行 |
| [2821](../src/client/GitGraphView.tsx#L2821) | WorkingTreeFileViewer | button | 关闭 | 有记录 · 第 541 行 |
| [2823](../src/client/GitGraphView.tsx#L2823) | WorkingTreeFileViewer | button | 重试 | 有记录 · 第 213 行 |
| [2875](../src/client/GitGraphView.tsx#L2875) | WorktreeCompareFileViewer | button | 切换并排/单列 Diff | 有记录 · 第 533 行 |
| [2878](../src/client/GitGraphView.tsx#L2878) | WorktreeCompareFileViewer | button | 关闭 | 有记录 · 第 549 行 |
| [2880](../src/client/GitGraphView.tsx#L2880) | WorktreeCompareFileViewer | button | 重试 | 有记录 · 第 213 行 |
| [2934](../src/client/GitGraphView.tsx#L2934) | WorktreeComparisonPanel | button | 关闭 | 有记录 · 第 549 行 |
| [2936](../src/client/GitGraphView.tsx#L2936) | WorktreeComparisonPanel | button | 重试 | 有记录 · 第 533 行 |
| [3013](../src/client/GitGraphView.tsx#L3013) | ComparePanel | select | 比较基准提交 | 有记录 · 第 18 行 |
| [3026](../src/client/GitGraphView.tsx#L3026) | ComparePanel | button | 关闭 | 有记录 · 第 18 行 |
| [3030](../src/client/GitGraphView.tsx#L3030) | ComparePanel | button | 重试 | 有记录 · 第 213 行 |
| [3105](../src/client/GitGraphView.tsx#L3105) | MetadataStrip | summary | 标签 | 有记录 · 第 213 行 |
| [3106](../src/client/GitGraphView.tsx#L3106) | MetadataStrip | button | 重试 | 有记录 · 第 213 行 |
| [3163](../src/client/GitGraphView.tsx#L3163) | TagDetailsPanel | button | 关闭 | 有记录 · 第 142 行 |
| [3176](../src/client/GitGraphView.tsx#L3176) | TagDetailsPanel | button | 定位到目标提交 | 有记录 · 第 230 行 |
| [3260](../src/client/GitGraphView.tsx#L3260) | StashDetailsPanel | button | 重试 | 有记录 · 第 213 行 |
| [3289](../src/client/GitGraphView.tsx#L3289) | StashDetailsPanel | button | 关闭 | 有记录 · 第 261 行 |
| [3298](../src/client/GitGraphView.tsx#L3298) | StashDetailsPanel | summary | 详细信息 | 有记录 · 第 261 行 |
| [3331](../src/client/GitGraphView.tsx#L3331) | ColumnResizer | span | {t('column.resize', { column: label })} | 有记录 · 第 55 行 |
| [3370](../src/client/GitGraphView.tsx#L3370) | SettingsSelect | select | {event => onChange(event.target.value as T)} | 有记录 · 第 191 行 |
| [3384](../src/client/GitGraphView.tsx#L3384) | SettingsToggle | input | {event => onChange(event.target.checked)} | 有记录 · 第 187 行 |
| [3408](../src/client/GitGraphView.tsx#L3408) | SettingsPanel | input | 初始提交数 | 有记录 · 第 185 行 |
| [3419](../src/client/GitGraphView.tsx#L3419) | SettingsPanel | input | 每次加载条数 | 有记录 · 第 185 行 |
| [3430](../src/client/GitGraphView.tsx#L3430) | SettingsPanel | input | data-history-auto | 有记录 · 第 185 行 |
| [3435](../src/client/GitGraphView.tsx#L3435) | SettingsPanel | input | data-history-reflog | 有记录 · 第 186 行 |
| [3440](../src/client/GitGraphView.tsx#L3440) | SettingsPanel | input | data-history-show-tags | 有记录 · 第 184 行 |
| [3445](../src/client/GitGraphView.tsx#L3445) | SettingsPanel | input | data-history-show-branches | 有记录 · 第 184 行 |
| [3450](../src/client/GitGraphView.tsx#L3450) | SettingsPanel | input | data-history-show-stashes | 有记录 · 第 184 行 |
| [3458](../src/client/GitGraphView.tsx#L3458) | SettingsPanel | input | {event => onChange({ ...settings, dimNonHeadAncestors: event.target.checked })} | 有记录 · 第 186 行 |
| [3463](../src/client/GitGraphView.tsx#L3463) | SettingsPanel | button | data-unhide-hash {hash} | 有记录 · 第 230 行 |
| [3465](../src/client/GitGraphView.tsx#L3465) | SettingsPanel | button | data-unhide-all | 有记录 · 第 230 行 |
| [3470](../src/client/GitGraphView.tsx#L3470) | SettingsPanel | input | {event => onChange({ ...settings, menuCopyHash: event.target.checked })} | 有记录 · 第 187 行 |
| [3472](../src/client/GitGraphView.tsx#L3472) | SettingsPanel | input | {event => onChange({ ...settings, menuCopySubject: event.target.checked })} | 有记录 · 第 187 行 |
| [3474](../src/client/GitGraphView.tsx#L3474) | SettingsPanel | input | {event => onChange({ ...settings, menuCompare: event.target.checked })} | 有记录 · 第 187 行 |
| [3476](../src/client/GitGraphView.tsx#L3476) | SettingsPanel | input | {event => onChange({ ...settings, menuCompareWorktree: event.target.checked })} | 有记录 · 第 187 行 |
| [3478](../src/client/GitGraphView.tsx#L3478) | SettingsPanel | input | data-graph-menu-hide | 有记录 · 第 187 行 |
| [3690](../src/client/GitGraphView.tsx#L3690) | row | button | data-repository-select | 有记录 · 第 14 行 |
| [3700](../src/client/GitGraphView.tsx#L3700) | row | button | {t('repository.remove', { path: repository.label })} | 有记录 · 第 14 行 |
| [3718](../src/client/GitGraphView.tsx#L3718) | RepositoryMenu | input | {event => onDepth(Number(event.target.value))} | 有记录 · 第 14 行 |
| [3721](../src/client/GitGraphView.tsx#L3721) | RepositoryMenu | button | 正在扫描… | 有记录 · 第 14 行 |
| [3725](../src/client/GitGraphView.tsx#L3725) | RepositoryMenu | ul | 没有可显示的仓库。 | 有记录 · 第 548 行 |
| [3740](../src/client/GitGraphView.tsx#L3740) | RepositoryMenu | button | data-repository-select | 有记录 · 第 56 行 |
| [3763](../src/client/GitGraphView.tsx#L3763) | RepositoryMenu | input | "frontend/shared" | 有记录 · 第 14 行 |
| [3770](../src/client/GitGraphView.tsx#L3770) | RepositoryMenu | button | 正在添加… | 有记录 · 第 14 行 |
| [3808](../src/client/GitGraphView.tsx#L3808) | row | input | data-filter-ref {ref} | 有记录 · 第 540 行 |
| [3812](../src/client/GitGraphView.tsx#L3812) | row | button | data-current {branch.isCurrent} | 有记录 · 第 16 行 |
| [3831](../src/client/GitGraphView.tsx#L3831) | BranchMenu | input | 筛选分支名… | 有记录 · 第 16 行 |
| [3836](../src/client/GitGraphView.tsx#L3836) | BranchMenu | button | 显示全部分支 | 有记录 · 第 540 行 |
| [3853](../src/client/GitGraphView.tsx#L3853) | BranchMenu | button | data-branch-preset {preset.name} | 有记录 · 第 56 行 |
| [3896](../src/client/GitGraphView.tsx#L3896) | FilterMenu | select | 全部引用 | 有记录 · 第 16 行 |
| [3905](../src/client/GitGraphView.tsx#L3905) | FilterMenu | select | 启动时恢复 | 有记录 · 第 16 行 |
| [3916](../src/client/GitGraphView.tsx#L3916) | FilterMenu | input | 分支过滤 | 有记录 · 第 16 行 |
| [3920](../src/client/GitGraphView.tsx#L3920) | FilterMenu | input | 预设名称 | 有记录 · 第 16 行 |
| [3923](../src/client/GitGraphView.tsx#L3923) | FilterMenu | button | data-save-branch-preset | 有记录 · 第 16 行 |
| [3928](../src/client/GitGraphView.tsx#L3928) | FilterMenu | input | {event => onIncludeAll(event.target.checked)} | 有记录 · 第 16 行 |
| [3929](../src/client/GitGraphView.tsx#L3929) | FilterMenu | input | {event => onFirstParent(event.target.checked)} | 有记录 · 第 16 行 |
| [3934](../src/client/GitGraphView.tsx#L3934) | FilterMenu | button | 重置筛选 | 有记录 · 第 16 行 |
| [3935](../src/client/GitGraphView.tsx#L3935) | FilterMenu | button | 关闭 | 有记录 · 第 540 行 |
| [3953](../src/client/GitGraphView.tsx#L3953) | FindBar | button | ◂ 上一个 | 有记录 · 第 15 行 |
| [3954](../src/client/GitGraphView.tsx#L3954) | FindBar | button | 下一个 ▸ | 有记录 · 第 15 行 |
| [3955](../src/client/GitGraphView.tsx#L3955) | FindBar | button | 清除 | 有记录 · 第 15 行 |
| [3972](../src/client/GitGraphView.tsx#L3972) | ColumnContextMenu | div | 列设置 | 有记录 · 第 17 行 |
| [3984](../src/client/GitGraphView.tsx#L3984) | ColumnContextMenu | button | {() => { onDisplay(key); onClose() }} | 有记录 · 第 17 行 |
| [3989](../src/client/GitGraphView.tsx#L3989) | ColumnContextMenu | button | {() => { onSort(value); onClose() }} | 有记录 · 第 17 行 |
| [6518](../src/client/GitGraphView.tsx#L6518) | GitGraphContent | button | 关闭 | 有记录 · 第 51 行 |
| [6648](../src/client/GitGraphView.tsx#L6648) | GitGraphContent | section | dsh-git-graph | 有记录 · 第 55 行 |
| [6661](../src/client/GitGraphView.tsx#L6661) | GitGraphContent | button | 切换仓库 | 有记录 · 第 14 行 |
| [6670](../src/client/GitGraphView.tsx#L6670) | GitGraphContent | button | 分支 | 有记录 · 第 16 行 |
| [6684](../src/client/GitGraphView.tsx#L6684) | GitGraphContent | button | data-fetch-all | 有记录 · 第 217 行 |
| [6687](../src/client/GitGraphView.tsx#L6687) | GitGraphContent | button | 查找 | 有记录 · 第 55 行 |
| [6689](../src/client/GitGraphView.tsx#L6689) | GitGraphContent | button | 筛选与排序 | 有记录 · 第 16 行 |
| [6693](../src/client/GitGraphView.tsx#L6693) | GitGraphContent | button | 设置 | 有记录 · 第 55 行 |
| [6697](../src/client/GitGraphView.tsx#L6697) | GitGraphContent | button | 刷新 | 有记录 · 第 240 行 |
| [6745](../src/client/GitGraphView.tsx#L6745) | GitGraphContent | button | 关闭 | 有记录 · 第 540 行 |
| [6758](../src/client/GitGraphView.tsx#L6758) | GitGraphContent | button | 恢复默认显示 | 有记录 · 第 17 行 |
| [6759](../src/client/GitGraphView.tsx#L6759) | GitGraphContent | button | 关闭设置 | 有记录 · 第 150 行 |
| [6768](../src/client/GitGraphView.tsx#L6768) | GitGraphContent | button | 显示全部分支 | 有记录 · 第 540 行 |
| [6774](../src/client/GitGraphView.tsx#L6774) | GitGraphContent | button | 显示全部分支 | 有记录 · 第 540 行 |
| [6783](../src/client/GitGraphView.tsx#L6783) | GitGraphContent | input | 查找提交 | 有记录 · 第 15 行 |
| [6789](../src/client/GitGraphView.tsx#L6789) | GitGraphContent | button | 区分大小写 | 有记录 · 第 15 行 |
| [6791](../src/client/GitGraphView.tsx#L6791) | GitGraphContent | button | 正则 | 有记录 · 第 15 行 |
| [6806](../src/client/GitGraphView.tsx#L6806) | GitGraphContent | button | 重试 | 有记录 · 第 213 行 |
| [6807](../src/client/GitGraphView.tsx#L6807) | GitGraphContent | button | 重试 | 有记录 · 第 213 行 |
| [6809](../src/client/GitGraphView.tsx#L6809) | GitGraphContent | button | 关闭 | 有记录 · 第 551 行 |
| [6900](../src/client/GitGraphView.tsx#L6900) | GitGraphContent | button | {() => setMergeDialog({ action: 'recoverReplay', active: replay, step })} | 有记录 · 第 240 行 |
| [6904](../src/client/GitGraphView.tsx#L6904) | GitGraphContent | button | 继续合并 | 有记录 · 第 61 行 |
| [6905](../src/client/GitGraphView.tsx#L6905) | GitGraphContent | button | 中止合并 | 有记录 · 第 61 行 |
| [6909](../src/client/GitGraphView.tsx#L6909) | GitGraphContent | button | 关闭 | 有记录 · 第 550 行 |
| [6914](../src/client/GitGraphView.tsx#L6914) | GitGraphContent | button | 重试刷新 | 有记录 · 第 82 行 |
| [6915](../src/client/GitGraphView.tsx#L6915) | GitGraphContent | button | 关闭 | 有记录 · 第 550 行 |
| [6917](../src/client/GitGraphView.tsx#L6917) | GitGraphContent | button | 关闭 | 有记录 · 第 551 行 |
| [6936](../src/client/GitGraphView.tsx#L6936) | GitGraphContent | div | 列设置 | 有记录 · 第 17 行 |
| [6965](../src/client/GitGraphView.tsx#L6965) | GitGraphContent | button | 查看未提交变更 | 有记录 · 第 260 行 |
| [6999](../src/client/GitGraphView.tsx#L6999) | GitGraphContent | button | 读取中… | 有记录 · 第 54 行 |

### IssueLink.tsx

| 行 | 所在组件或渲染函数 | 元素 | 标签或命令定位符 | 核对记录（本报告行号） |
|---|---|---|---|---|
| [39](../src/client/IssueLink.tsx#L39) | IssueLink | a | data-issue-link | 有记录 · 第 231 行 |
| [48](../src/client/IssueLink.tsx#L48) | IssueLink | span | data-issue-menu | 有记录 · 第 231 行 |
| [59](../src/client/IssueLink.tsx#L59) | IssueLink | button | 打开 URL | 有记录 · 第 231 行 |
| [60](../src/client/IssueLink.tsx#L60) | IssueLink | button | 复制 URL 到剪贴板 | 有记录 · 第 231 行 |

### IssueSettings.tsx

| 行 | 所在组件或渲染函数 | 元素 | 标签或命令定位符 | 核对记录（本报告行号） |
|---|---|---|---|---|
| [44](../src/client/IssueSettings.tsx#L44) | IssueDialog | dialog | data-issue-dialog | 有记录 · 第 262 行 |
| [58](../src/client/IssueSettings.tsx#L58) | IssueDialog | input | 用正则匹配工单号，括号内的捕获组将填入工单 URL。 | 有记录 · 第 262 行 |
| [59](../src/client/IssueSettings.tsx#L59) | IssueDialog | input | 用 $1、$2 等占位符引用正则捕获的各部分。 | 有记录 · 第 262 行 |
| [60](../src/client/IssueSettings.tsx#L60) | IssueDialog | input | {e => setGlobal(e.target.checked)} | 有记录 · 第 65 行 |
| [63](../src/client/IssueSettings.tsx#L63) | IssueDialog | button | button | 有记录 · 第 262 行 |
| [64](../src/client/IssueSettings.tsx#L64) | IssueDialog | button | {close} | 有记录 · 第 262 行 |
| [77](../src/client/IssueSettings.tsx#L77) | IssueSettings | button | {() => setDialog('edit')} | 有记录 · 第 24 行 |
| [78](../src/client/IssueSettings.tsx#L78) | IssueSettings | button | 移除 | 有记录 · 第 24 行 |

### RemoteSettings.tsx

| 行 | 所在组件或渲染函数 | 元素 | 标签或命令定位符 | 核对记录（本报告行号） |
|---|---|---|---|---|
| [123](../src/client/RemoteSettings.tsx#L123) | RemoteFeedback | dialog | 远端配置 | 有记录 · 第 242 行 |
| [131](../src/client/RemoteSettings.tsx#L131) | RemoteFeedback | button | 关闭 | 有记录 · 第 242 行 |
| [212](../src/client/RemoteSettings.tsx#L212) | RemoteDialog | dialog | data-remote-dialog {form.action} | 有记录 · 第 239 行 |
| [226](../src/client/RemoteSettings.tsx#L226) | RemoteDialog | input | 分支名称 | 有记录 · 第 43 行 |
| [230](../src/client/RemoteSettings.tsx#L230) | RemoteDialog | input | {e => setReinstateIndex(e.target.checked)} | 有记录 · 第 130 行 |
| [233](../src/client/RemoteSettings.tsx#L233) | RemoteDialog | input | 选填 | 有记录 · 第 130 行 |
| [234](../src/client/RemoteSettings.tsx#L234) | RemoteDialog | input | {e => setIncludeUntracked(e.target.checked)} | 有记录 · 第 130 行 |
| [238](../src/client/RemoteSettings.tsx#L238) | RemoteDialog | select | {e => setParentIndex(Number(e.target.value))} | 有记录 · 第 117 行 |
| [242](../src/client/RemoteSettings.tsx#L242) | RemoteDialog | input | {e => setRecordOrigin(e.target.checked)} | 有记录 · 第 117 行 |
| [244](../src/client/RemoteSettings.tsx#L244) | RemoteDialog | input | {e => setPickNoCommit(e.target.checked)} | 有记录 · 第 117 行 |
| [248](../src/client/RemoteSettings.tsx#L248) | RemoteDialog | input | {e => setName(e.target.value)} | 有记录 · 第 127 行 |
| [249](../src/client/RemoteSettings.tsx#L249) | RemoteDialog | input | {e => setUrl(e.target.value)} | 有记录 · 第 127 行 |
| [250](../src/client/RemoteSettings.tsx#L250) | RemoteDialog | input | 留空以使用 Fetch URL | 有记录 · 第 127 行 |
| [252](../src/client/RemoteSettings.tsx#L252) | RemoteDialog | input | {e => setFetch(e.target.checked)} | 有记录 · 第 127 行 |
| [255](../src/client/RemoteSettings.tsx#L255) | RemoteDialog | summary | 选择远端 | 有记录 · 第 124 行 |
| [257](../src/client/RemoteSettings.tsx#L257) | RemoteDialog | input | {e => { const checked = e.target.checked; setSelectedRemotes(prev => checked ? [...prev, name] : pre | 有记录 · 第 124 行 |
| [260](../src/client/RemoteSettings.tsx#L260) | RemoteDialog | input | {e => changeUpstream(e.target.checked)} | 有记录 · 第 124 行 |
| [264](../src/client/RemoteSettings.tsx#L264) | RemoteDialog | input | {e => setCreateNewCommit(e.target.checked)} | 有记录 · 第 107 行 |
| [265](../src/client/RemoteSettings.tsx#L265) | RemoteDialog | input | {e => setSquash(e.target.checked)} | 有记录 · 第 110 行 |
| [269](../src/client/RemoteSettings.tsx#L269) | RemoteDialog | input | {e => setNoCommit(e.target.checked)} | 有记录 · 第 110 行 |
| [273](../src/client/RemoteSettings.tsx#L273) | RemoteDialog | input | {e => setForce(e.target.checked)} | 有记录 · 第 126 行 |
| [277](../src/client/RemoteSettings.tsx#L277) | RemoteDialog | input | {e => setPrune(e.target.checked)} | 有记录 · 第 150 行 |
| [278](../src/client/RemoteSettings.tsx#L278) | RemoteDialog | input | {e => setTags(e.target.checked)} | 有记录 · 第 150 行 |
| [281](../src/client/RemoteSettings.tsx#L281) | RemoteDialog | button | 无法创建分支，名称包含无效字符。 | 有记录 · 第 61 行 |
| [283](../src/client/RemoteSettings.tsx#L283) | RemoteDialog | button | 取消 | 有记录 · 第 22 行 |
| [297](../src/client/RemoteSettings.tsx#L297) | RemoteSettings | button | {t(hidden.includes(remote.name) ? 'remote.show' : 'remote.hide')} | 有记录 · 第 56 行 |
| [302](../src/client/RemoteSettings.tsx#L302) | RemoteSettings | button | data-remote-action {action} | 有记录 · 第 20 行 |
| [309](../src/client/RemoteSettings.tsx#L309) | RemoteSettings | button | data-remote-add | 有记录 · 第 127 行 |

### RichMessage.tsx

| 行 | 所在组件或渲染函数 | 元素 | 标签或命令定位符 | 核对记录（本报告行号） |
|---|---|---|---|---|
| [54](../src/client/RichMessage.tsx#L54) | inlineMessage | a | a | 有记录 · 第 547 行 |


## 条件按钮与多远端部分失败

- 重用现有 Tag v1 后点击“换个名字”，确认框返回可编辑的名称输入，保留 v1；随后取消，没有提交覆盖。
- 勾选游离检出确认框的“总是接受”并检出 83acbdac。再次右键另一个提交，菜单显示“检出此提交”，点击后未再出现确认框，进入 d425d165；reflog 记录 main → 83acbdac → d425d165 → main。该偏好保留在 localhost 测试端口 3619 的浏览器存储中。
- 从工作区面板选择历史基准后，只阻断 compare。界面提示读取工作区比较失败；解除阻断再点重试只发送一次 compare，文件清单恢复。打开 ui-note.txt 的比较，实点并排 → 单列 → 并排。
- 同时向 origin 和 qa3-backup 推送测试标签 qa-partial-audit-tag。origin 原先无该标签，qa3-backup 已有同名不同对象。结果框保持打开，逐端显示 origin 成功、qa3-backup 因 already exists 被拒。git ls-remote 回读 origin 指向 f00479ec，qa3-backup 仍指向 7aed6a3f，本地为 f00479ec。保留测试引用供复核。
- 本轮完成后移除新建的三父测试 Stash；原 Stash f0a533d 保留。全量 26 个测试文件、223 项通过。

## 逐行对照补测

复制 83acbdac 的提交标题和完整 Hash，回读分别为 UI review and file limits 和 83acbdac98f05254e7871d850ba358d3d1024c02。创建和改名对话框都填入 qa-cancel-assert 再点击取消，Git 查询目标引用不存在，原分支保留。
在分支选择器勾选 qa3-parent-2-1，点击状态栏“显示全部分支”后计数消失；另从图中分支右键菜单执行聚焦并定位、再点击显示全部。筛选弹层的关闭按钮和设置弹层顶部的关闭按钮各自实点，两个弹层均消失。
在未提交变更面板打开 dirty.txt，布局切换并排→单列→并排。先关闭文件 Diff，再关闭工作区清单，工作区行回到折叠态。

逐条对照后的声明数为 232，均已关联到上述对应功能的实测记录。重复渲染的仓库、分支、提交和文件按控件功能计数。错误测试覆盖报告中列出的注入点。

## 最后九项浏览器补测

提交 dcd90522 的正文包含本机测试地址。展开时链接可见，折叠“提交说明”后链接不可见，再次展开并点击普通链接，新标签页地址为 http://127.0.0.1:3619/#qa-body-link。
仓库列表中从 ui-005112 按向下，modules/sample 获得焦点；在该行按向上，焦点回到 ui-005112。
工作区历史比较内打开 M ui-note.txt 后，第一次点关闭退出文件 Diff，原 M 行仍可见；第二次关闭比较清单，M 行数变为 0。
独立本地分支 qa-matrix-results 从 origin/qa3-source 拉取后点击拉取结果的关闭按钮，对应 status 数变为 0；再合并 qa-matrix-body，出现“合并完成。”，点击该结果的关闭按钮后 status 数同样变为 0。最后检出 main。
分别阻断标签元数据读取和系统应用打开调用。点击 Tag 后出现读取失败提示，点其关闭按钮后提示数为 0。点击“在系统应用打开”后显示 session/openWorkspacePath failed: Failed to fetch，点该错误内的关闭后提示数为 0。已解除网络阻断。
