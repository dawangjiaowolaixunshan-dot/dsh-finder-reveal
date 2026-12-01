# dsh-finder-reveal

> **DeepSeek Harness (DSH) 桌面端效率增强全家桶插件** — 不修改官方安装包，官方升级不丢失。  
> **All-in-one desktop enhancement plugin for DeepSeek Harness** — zero core patches, survives official upgrades.

## 核心功能 / Features

1. **右键文件快捷菜单（Codex 风格）**
   - 在对话中右键点击任意本地 `file://` 链接、图片/视频产物或路径文字，即可弹出贴合明暗主题的快捷菜单：
     - **直接预览网页 / 矢量图** 或 **直接内置播放**（针对可预览媒体）
     - **在 Finder 中显示**（调用 macOS 原生 `open -R` 高亮选中；原文件已移走时自动打开所在目录）
     - **用默认应用打开**
     - **打包为 ZIP（方便转发）**（调用原生 `ditto` 打包并在 Finder 中高亮显示）
     - **复制完整路径**
   - 右键普通聊天文字不拦截。

2. **左键一点即看 / 即播（全品类产物内置预览）**
   - 左键点击本地 `.html` / `.htm` / `.svg` / `.mp4` / `.mov` / `.webm` / `.mp3` / `.wav` / `.m4a` 链接，直接弹出内置预览/播放大窗；
   - 后端预览路由支持 **HTTP `Range`（206 Partial Content）流式拖动进度条**，音视频支持 `0.75x–2.0x` 倍速切换、浏览器/默认应用打开、`Esc` 一键关闭。

3. **输入框底栏零占位一键压缩 & 自动压缩**
   - 通过 DSH 原生插槽 `conversation.input.right` 嵌入输入框底栏（紧挨上下文百分比环左侧），零额外垂直占位、绝不遮挡内容；
   - **「⚡ 压缩」**：兼容 DSH 富文本（`contenteditable`）与普通输入框，一点自动发送 `/compact`；上下文 `75%–84%` 暖琥珀提醒，`≥ 85%` 珊瑚红提醒；
   - **「自动压缩:开/关」**：默认开启（状态本地记忆），上下文 `≥ 85%` 且对话空闲时自动触发 `/compact`（90 秒防重复保护）；
   - 并排提供 **`计划 (/plan)`、`目标 (/goal)`、`文档 (/md)`** 快捷按钮，条末支持 **`▾ / ▸` 一键折叠展开**。

4. **Markdown 表格零横滑 & 宽表卡片视图**
   - 所有聊天表格自动按容器宽度折行（含长词、路径与行内代码），彻底告别横向滚动条；
   - **4 列及以上宽表**默认自动转为清爽的纵向卡片视图，顶部右侧附带 **「切回横表」** 与 **「全屏宽看」** 两个小按钮。

5. **Codex / Claude Code 同款「中心思想自动起标题」（桌面端 + DSH Go 手机端双端同步）**
   - 首轮回复完成后，结合「用户需求 + 助手回复核心结论」自动提炼 6–16 字的线程中心思想作为会话标题（如首轮仅为寒暄，第 2 轮切入正题后自动精炼一次），不再把口语第一句话硬截断贴上去；
   - 优先走轻量 `session-title` 通道，异常时自动回退本地零额度核心词提炼，绝不阻塞主对话；
   - 支持双端通用斜杠指令 **`/title`**（留空即按当前对话重新提炼中心思想，`/title 自定义标题` 直接改名）。

## 安装方式 / Installation

### 通过 GitHub 直接安装（推荐）

```bash
dsh plugin add github:dawangjiaowolaixunshan-dot/dsh-finder-reveal
```

或手动克隆后链接到你的 DSH 配置目录并在 `cordis.yml` 中启用。安装完成后重启一次 DSH 桌面端即可生效。

## 本地测试 / Testing

```bash
npm test
```

## 安全说明 / Security

- 后端路由（`/plugins/finder-reveal/open`、`/view`、`/zip`）仅接受本机同源（`127.0.0.1` / `localhost`）请求；
- 预览路由仅开放白名单扩展名（网页、矢量图、音视频），不暴露任意文本/密钥文件读取。

## License

MIT
