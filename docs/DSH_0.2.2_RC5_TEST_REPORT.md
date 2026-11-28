# DSH 0.2.2-rc.5 兼容性验收

日期：2026-11-28。目标为 `dsh-git-graph` 0.7.1 与 DSH 0.2.2-rc.5；本版本要求 Node.js 24.9 或更高版本。

本次只改动版本声明，未改源码与 `lib/` 产物：

```json
"engines": {
  "dsh": ">=0.2.2-rc.1 <0.3.0",
  "node": ">=24.9.0"
}
```

`peerDependencies` 未改动。按 DSH 的判定规则，插件自身写了 `engines.dsh` 时它单独决定兼容性，peer 范围不参与运行时校验。

## 环境与结果

| 检查 | 结果和范围 |
| --- | --- |
| TypeScript | Node.js 24.22.1、pnpm 11.22.0 下 Host、Client、测试三组检查通过（`tsc` ×3，退出码 0） |
| 自动测试 | 8 个测试文件、85 项通过、3 项 todo（vitest，18.25 秒） |
| 隔离安装与配置 | 复制真实 `web` profile 到独立 `DSH_HOME`，装入仓库 0.7.1 构建产物；`dsh --profile web --dump-config` 含 `dsh-git-graph`，未出现 `incompatible` 或跳过提示 |
| 真实 Host（隔离） | DSH 0.2.2-rc.5 启动，日志输出 `[git-graph] Read-only Host service and tool registered`，全程无报错 |
| 客户端 bundle | `/plugins/` 下取到 `dsh-git-graph/client.js`，HTTP 200、253 KB，含侧栏注册与 React 组件代码；页面载荷的模块清单含该入口 |
| 本机真实 Host | 用户本机重启后运行 DSH 0.2.2-rc.5（`E:\Tools\npm-global`），`dsh-git-graph` 与 `dsh-redis` 均完成注册，无插件被跳过 |
| 清理 | 隔离测试目录已删除，测试端口 3099 已关闭 |

## 与 rc.1 的差异

在 DSH 0.2.2-rc.5 下，若插件仍声明 `"dsh": "0.2.2-rc.1"`，宿主会跳过整个 bundle 并提示 `Plugin dsh-git-graph@0.7.0 is incompatible with dsh 0.2.2-rc.5`。改为范围声明后该跳过消失，插件的 Host 半侧与客户端 bundle 均正常加载，未观察到 DSH 宿主 API 的破坏性变化。

## 验证边界

- **未做浏览器交互验收**：本次覆盖启动、Host 注册、客户端 bundle 下发与配置组合，未在 rc.5 上实际操作侧栏展开、子模块切换、提交 Diff 渲染、完整原文查看与快捷键。
- **未调用模型工具**：未在 rc.5 上通过真实 Agent 调用 `git_graph` 工具。
- **两个版本混用**：隔离验收使用的是仓库 0.7.1 构建产物；用户本机实际运行的是已安装的 0.7.0 副本（仅放宽了 `engines.dsh`）。两者代码不完全相同，结论不能逐项等同。
- **声明范围大于验证范围**：`>=0.2.2-rc.1 <0.3.0` 同样接受 DSH 0.2.3-alpha.1 与 0.2.3-alpha.2，这两个版本未验证。
- 仅覆盖 Windows 与 Node.js 24.22.1；未覆盖其他操作系统、Node 小版本、主题与窄侧栏组合，也未做 DSH 版本兼容性矩阵。
- 测试数据中心化说明：隔离环境使用复制的 profile 与独立 `DSH_HOME`，未使用用户的工作区会话；本机重启属于用户实际操作，仅核对启动日志与注册结果。
