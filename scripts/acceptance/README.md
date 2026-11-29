# Git Graph 阶段 1 验收

这套验收用于阶段 1 的只读分支菜单。将委派任务的 `suite` 指向可信检出中的 `scripts/acceptance/stage-1`，作者使用另一个隔离检出。脚本会在独立的 DSH profile 安装候选包，使用无头 Google Chrome 完成鼠标和键盘操作。

## 环境与入口

候选检出安装项目依赖。验收器使用自己的 Playwright Core 锁文件，从可信检出的项目根运行 `npm ci --prefix scripts/acceptance/stage-1 --ignore-scripts` 即可安装驱动。使用 npm 全局安装的 DSH 和本机 Chrome，也可分别用 `DSH_CLI_JS` 指定 DSH 的 `lib/bin.js`，用 `CHROME_PATH` 指定 Chrome 可执行文件。

正式验收由委派脚本调用。单独使用项目入口时，给它候选检出和一个尚未创建的证据目录。

```text
node scripts/acceptance/stage-1/verify.mjs CANDIDATE NEW_EVIDENCE_DIRECTORY - full
```

[验收清单](stage-1/profile.json)定义完整的 22 项结果及可定向运行的场景。六组浏览器交互覆盖原有手势、键盘与复制、定位与详情、缩窄与关闭、非分支和子模块、慢复制与移动的分支。Git 竞态使用真实临时仓库，界面竞态使用可控制回包顺序的组件夹具。两组探针覆盖引用前移与回移、Git 通配符和严格输出契约、大量引用与关联工作树、旧请求覆盖新菜单、普通刷新归属、搜索防抖和读取函数更换。

`summary.json` 记录实际提交、源状态、打包和安装指纹、宿主和 Chrome 版本、逐项结果及清理状态。浏览器失败附操作错误及可取得的截图。移动引用、创建提交及切换分支等写操作在一次性夹具中执行，正式验收还对照夹具主仓库和子模块的前后指纹。
