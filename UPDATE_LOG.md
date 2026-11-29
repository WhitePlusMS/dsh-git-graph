# UPDATE LOG

## 2026-11-29 · 阶段 1 分支右键只读操作

基线：`85b4bd4`（阶段 0 文档与验收基线）。本次只改当前隔离工作区，没有推送、没有读取其他实验目录或实现。

### 变更

| 文件 | 原因与改动 | 影响 |
| --- | --- | --- |
| `src/client/GitGraphView.tsx` | 新增全图共用的分支操作菜单；图内本地/远端标签、合并标签的远端小标、详情引用和顶栏分支行都通过非符号分支清单解析 full ref。菜单支持方向键、Home/End、Menu/Shift+F10、Esc、Tab、外部点击、窄栏定位和触发项消失。复制先关闭菜单并同步归还焦点，再等待剪贴板。精确定位改为一次 Host 读取应用搜索、glob、引用类型筛选和选中 tip，并加入定位代际、查询取消、查找选中保护和旧回包防护。 | 分支操作只读；Tag 和真正的符号别名保留浏览器右键；普通标签单击复制、左键分支选择和普通查询/刷新/翻页保持既有行为。 |
| `src/git.ts` | 分支清单与 `git log` 使用清单中解析出的固定提交 Hash；真实分支标签按同一清单的 tip 固定，Tag 和符号别名保留原装饰。仅在精确分支读取时返回 `focus`，由 Git/固定 tip 判断有效搜索和 glob。 | 消除 ref 在清单与 log 之间移动时的错误 tip/重复标签；全量读取继续使用 Git 原生 `--all`，不展开大量 ref 参数。 |
| `src/domain.ts` | 增加可选 `GitGraphBranchFocus` 与快照 `focus` 字段。 | 普通、全量、glob-only 和模型输出形状不变；精确读取可原子应用有效筛选。 |
| `src/typert.host.ts` | Host zod 结果码增加可选、严格的 `focus` 描述。 | 必要字段通过 Host 解码校验。 |
| `src/typert.shared.ts` | Client/共享严格解码器接受并校验可选 `focus`。 | Host 与前端契约一致；glob-only 的 branches 行没有新增字段。 |
| `src/client/locales.ts` | 增加中英文菜单标题、两个动作和分支消失提示。 | 菜单文本可翻译。 |
| `src/client/styles.ts` | 增加原生 top-layer popover 菜单及菜单项样式。 | 窄侧栏和不同引用布局下不会被容器裁切。 |
| `tests/branch-actions.test.ts` | 新增必要缺口测试：精确读取的有效搜索/glob、glob-only 返回形状、清单后移动 ref 的固定 tip/标签、符号别名与直接远端 HEAD。 | 覆盖 Host 侧本轮关键回归。 |
| `lib/*` | 由最终源码重新构建生成。 | 交付物与源码严格对应。 |
| `README.md`、`README.zh.md`、`CHANGELOG.md` | 记录分支右键菜单、快捷键、只读范围与验证结果。 | 用户文档与行为一致。 |

### 实测

- `typecheck`：通过（Host、Client、Tests 三套 TypeScript 检查）。
- `full`：`typecheck`、`unit-tests`、`git-tip-race` 通过；首轮 `stale-menu-race` 暴露“显式恢复筛选窗口内旧普通查询仍覆盖图”的缺口，修复后定向复跑通过。
- `build` / `package-entries`：通过；最终浏览器用例使用重新安装的真实包。
- 真实 DSH Web + 无头 Chrome 定向验收：`baseline-gestures`、`keyboard-copy-and-focus`、`precise-focus-and-details`、`narrow-resize-and-dismiss`、`non-branches-and-submodule`、`slow-copy-and-live-tip`、`stale-menu-race` 均通过。
- 验收前后 Git fixture 的 HEAD、当前分支、索引与工作区状态一致（由验收脚本的 `git-before` / `git-after` / `git-unchanged` 检查）；本轮没有执行 Git 写操作。

## 2026-11-30 · 阶段 1 独立审查回改

候选：`1de5656`。以下四项由真实 Git / React 交互夹具复现，均按最小改动修复；原冻结验收行为继续保留。

| 文件 | 复现问题与修复 | 影响 |
| --- | --- | --- |
| `src/domain.ts`、`src/typert.host.ts`、`src/typert.shared.ts`、`src/client/GitGraphView.tsx` | 普通 exact 查询被误当成右键定位，Host 清空搜索并返回 `focus`。新增严格的 `locate: true` 请求意图，只有真实「聚焦并定位」携带；两端严格协议只接受字面量 `true`。普通 exact 继续保留搜索、无 `focus`，并维持 exact 优先。 | 顶栏左键分支、搜索、刷新和翻页恢复普通 exact 语义；右键定位仍按固定 tip 校验并清除阻挡条件。 |
| `src/git.ts` | glob-only 的成员关系清单可能返回移动后的 tip，历史却使用第二次 Hash。第二次 `for-each-ref` 现在只确定 full-ref 成员关系，历史参数和分支标签继续使用首次清单的 tip。 | ref 前移或回拨时，本次历史和标签保持同一快照；下一次读取才采用新 tip，Git wildmatch 与全量入口不变。 |
| `src/client/GitGraphView.tsx`、`tests/branch-menu-regressions.test.tsx` | 定位保护被第一次越界查找渲染消耗，随后 `findIndex` 复位自动选中唯一匹配。保护在匹配暂不可取时继续保留，等索引稳定后只消费一次；显式下一项仍清除保护并选回匹配。 | 定位 tip 在查找结果缩减时保持选中和焦点，查找文本、高亮与显式下一项保持有效。 |
| `src/client/GitGraphView.tsx`、`tests/branch-menu-regressions.test.tsx` | 仅打开菜单调用了全量取消，误中断独立普通刷新。菜单打开现在只作废旧定位；显式搜索/筛选恢复仍立即取消冲突的普通读和定位读。 | 普通刷新回包可继续更新图；触发项消失时菜单关闭、焦点回到图，重复/旧定位不覆盖新菜单。 |
| `tests/branch-actions.test.ts`、`tests/host-typert-contract.test.ts`、`tests/wire-contracts.test.ts` | 增加普通 exact 搜索、严格 `locate` 协议、glob 回拨快照与双端解码断言。 | 新复现输入纳入项目单元测试；glob-only 字段形状和模型输出契约不变。 |
| `lib/*` | 由回改后的最终源码重新构建。 | 交付产物与源码一致。 |

定向回归：`git-tip-race`、`stale-menu-race`、`precise-focus-and-details` 与新增 Host/React 回归断言通过；最终完整正式验收在本次提交上执行。
