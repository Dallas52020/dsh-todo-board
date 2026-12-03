# dsh-todo-board

DeepSeek Harness（DSH）Web GUI 的会话任务清单插件。挂在对话界面右上角的「任务清单」按钮上，把这轮会话里正在做的事摊开成一页清单，可以勾选、自己加任务、拖动排序。

> Session task board for the DSH Web GUI: planned todos of the current session on one panel — check them off, add your own, drag to reorder.

## 它能做什么

- **自动汇总任务**：读取当前会话里 agent 用 `todo_write` 写下的计划，回退时也从对话里的 Markdown 勾选清单提取。
- **分类与优先级**：按关键词把任务归到调研 / 设计 / 技术 / 写作 / 核对几类，并标出高、低优先，列表可按分类、状态、优先级切换排序。
- **勾选**：点一行就把状态写回，做完了打勾，可以随时撤回。
- **自己加任务**：点右下角的圆形加号，输入行会从按钮向上弹出；回车连续添加，Esc 或点别处收起。自己加的任务存在浏览器本地，按会话区分。
- **删除自己加的任务**：鼠标移到行上，右侧出现 ×，点掉即可。
- **拖动排序**：按住任意一行拖动，其余行平滑让位；松手生效，顺序按会话记住，排序方式自动切到「自定义」。
- **悬浮面板**：清单是浮在页面上的独立窗口，按住标题栏可拖到任意位置，页面不会变暗，也不挡住后面的对话。
- **跟随主题**：磨砂玻璃底面、文字与边线都取自宿主主题变量，深浅色模式自动跟随。

## 安装

这是 DSH 的本地插件，不发布到 npm，需要在 DSH profile 里以本地目录挂载：

1. 把仓库放到任意目录，例如 `~/.dsh/sources/dsh-todo-board`。
2. 在 profile 的 `package.json` 里加一条依赖：

   ```json
   "@local/dsh-todo-board": "link:C:/Users/<you>/.dsh/sources/dsh-todo-board"
   ```

3. 在 profile 目录执行 `pnpm install`，确认 `node_modules/@local/dsh-todo-board` 指向该目录。
4. 重启 DSH。会话界面右上角会出现「任务清单」按钮。

插件通过自身 `package.json` 的 `dsh.client` 字段挂到 `conversation.session.header.utilities` 槽位，宿主侧路由前缀为 `/todo-board/api`，提供 `GET /todo-board/api/state?sessionId=` 与 `POST /todo-board/api/toggle`。

## 本地开发

- 客户端界面全在 `client.js`，宿主接口在 `index.js`。
- 改完客户端代码需要把 `package.json` 版本号加一，并重新挂载（移除后重新安装 bundle），只刷新页面不会生效——浏览器与宿主会缓存旧模块。
- 勾选状态中，agent 任务的部分存在宿主进程内存里，重启即清空；自己加的任务存在浏览器 `localStorage`。

## 已知边界

- 只读 agent 的计划，不替你修改 agent 的任务规划。
- 分类与优先级靠关键词判断，不是语义理解，偶尔会归错。
- 与 DSH 左侧的全局任务看板（跨会话长线任务）是两套东西，互不同步。

## 变更记录

- **0.6.1**：改为苹果风界面——磨砂玻璃面板、圆角、圆形勾选圈、药丸按钮；加号弹出的输入行改成带一点回弹的弹性动效，系统开启「减少动态效果」时自动关掉动画。
- **0.5.7**：正圆加号、向上弹出的输入行、自己加/删任务、拖动排序、分类筛选。
- **0.1.0**：首版，会话任务清单与勾选回写。

## 许可

MIT，见 [LICENSE](LICENSE)。
