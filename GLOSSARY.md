# dsh-git-graph 术语表 · Glossary

[中文使用说明](README.zh.md) · [English guide](README.md)

| 名称 / Term | 中文说明 | English |
| --- | --- | --- |
| `@whiteplusms/dsh-git-graph` | 安装包名，也是 Host 导出名和浏览器模块注册 ID。 | npm package name, Host export name and browser module ID. |
| `dsh-git-graph` | 侧栏显示名。安装时请带上 `@whiteplusms/`。 | Sidebar label. Include the `@whiteplusms/` scope when installing. |
| `git_graph` | 供模型查询历史、引用和工作区状态的只读工具。 | Read-only model tool for history, refs and working-tree status. |
| DSH Host | 运行 Git 并访问仓库的主机。 | Machine running Git and accessing the repository. |
| 工作区 / Workspace | 当前 DSH 会话打开的目录，可以包含多个仓库。 | Directory opened by a DSH session. It can contain several repositories. |
| 工作树 / Worktree | 某个仓库检出到磁盘的文件及本地改动。 | Files checked out from a repository, including local edits. |
| 子模块 / Submodule | 父仓库记录了目标提交的独立仓库。 | Separate repository whose target commit is recorded by the parent. |
| 聚焦 / Focus | 只改变图中显示的历史。 | Changes which history the graph shows. |
| 检出 / Checkout | 切换分支或提交，可能更新磁盘上的文件。 | Switches branches or commits and may update files on disk. |
| 获取 / Fetch | 从远端更新引用，查看同事推送的新提交。 | Retrieves updates from a remote so new commits become visible. |
| 拉取 / Pull | 获取远端更新并整合到当前分支。 | Fetches and integrates changes into the current branch. |
| 推送 / Push | 把本地引用的更新发送至远端。 | Sends local ref updates to a remote. |
| 拣选 / Cherry-pick | 在当前检出位置应用选中提交的改动。 | Applies the selected commit’s changes at the current checkout. |
| 还原 / Revert | 创建抵消原改动的新提交。 | Creates a new commit that reverses an earlier change. |
| Stash | 保存未提交改动。应用会保留记录，弹出成功后移除记录。 | Saves local changes. Apply keeps the entry. Pop removes it on success. |
| 标签 / Tag | 给特定 Git 对象命名，常用于标记发布版本。 | Names a Git object, commonly a release commit. |

参见 [Git 操作及限制](README.zh.md#git-操作) · [Git operations and limits](README.md#git-operations)
