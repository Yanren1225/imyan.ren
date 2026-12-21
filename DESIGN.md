# imyan.ren 设计规范（DESIGN.md）

本文档定义了 `imyan.ren` Monorepo 全站（`imyan.ren`、`note.imyan.ren`、`pay.imyan.ren`、`r2.imyan.ren`、`auth.imyan.ren` 及 `@yanren/common`）的统一视觉与交互规范。

---

## 1. 保留基石

- **字体体系**（定义于 `shared/config/unocss.ts`）
  - 展示 / 品牌：`Outfit`
  - 正文：`Rubik`, `PingFang SC`, `Microsoft YaHei`, `sans-serif`
  - 等宽 / 路径 / 元信息：`Fira Code`, `Consolas`, `monospace`
- **图标体系**：UnoCSS `presetIcons`（`simple-icons`、`material-symbols` 等）。
- **自定义鼠标**：保留 `GeekCursor` 现有圆点 + 弹性外圈及对比度描边环。
- **背景与基础网格**：
  - 浅色主题：`--c-bg: #f2f2f2`、`--c-text: #333333`、`--c-neon: #007a20`
  - 深色主题：`--c-bg: #0a0a0a`、`--c-text: #e0e0e0`、`--c-neon: #00ff41`
  - 30px × 30px 极淡绿色网格线（`--c-grid`）覆盖背景。
- **主站顶部导航（Unix 路径 + 响应式副标）**：
  - 保留 `~`、`/etc/hosts`、`/etc/profile`、`/var/log`、`/dev/random ↗` 主路径标签。
  - 桌面端（`hover: hover` 且 `> 600px`）：默认仅显示路径，当前页与 hover / focus-visible 项显现下方功能副标（如 `首页` / `友链`）。
  - 移动端 / 触屏：副标常驻显示在路径下方，确保无悬停设备同样清晰可读。
- **已移除装饰**：不再使用全屏四角 HUD 浮层（`GeekDecorations`）。

---

## 2. 核心设计规则

### 2.1 零阴影（No Shadows）
- 全站 UI 组件（卡片、按钮、弹窗 `Modal`、通知 `Toast`、社交链接、支付项、光标竖条）**禁止使用 `box-shadow`**。
- 层次仅靠 **背景色差（`--c-bg` / `--c-card-bg` / `--c-bg-soft`）** 与 **`1px` 细边框（`--c-border` / `--c-neon`）** 区分。
- 仅 `GeekCursor` 保留保证深浅背景可读性的 1px 对比环。

### 2.2 全站纯直角（`border-radius: 0`）
- 容器、卡片、按钮、输入框、代码块、图片占位、上传区域、弹窗与通知统一使用 **`0px` 直角**。
- `MarkdownBody` 内 `blockquote`、`code`、`pre`、`img` 以及 `r2.imyan.ren` 的文件卡片、按钮、空状态/错误状态、`auth.imyan.ren` 错误页均须遵循直角规范。

### 2.3 超薄标签条容器（`Terminal`）
- **去掉**：`[-]` `[□]` `[×]` 假窗口按钮、`yanren@term:~` 占位标题、虚线分割线、过大的 `30px` 内边距。
- **采用**：
  - 外框：`1px solid var(--c-border)`，背景 `var(--c-card-bg)`，`border-radius: 0`。
  - 顶栏（`title` / `meta`）：超薄单行路径条（高度紧凑，底边 `1px solid var(--c-border)`，背景 `var(--c-bg-soft)`），左侧放简洁路径语义（如 `note / recent`、`pay / methods`、`r2 / bucket`、`auth / session`、`error / 404`），右侧放状态点（默认 `●`）或轻量元信息。
  - 内容区：紧凑内边距（桌面 `16px 20px`，移动端 `14px 16px`），默认直接展示内容。

### 2.4 交互反馈：卡片准星 + 按钮反色
- **卡片（`HoverCard`）— 四角准星**
  - 默认态：`border: 1px solid var(--c-border)`（弱化时可用 `--c-grid`）。
  - Hover / Focus-visible：边框切换为 `var(--c-neon)`，四角显现 `7px` L 型准星（`2px solid var(--c-neon)`），零阴影；保留克制的 `focus-visible` 轮廓。
  - 禁用态（`denied`）：维持红色斜纹与禁用光标，不显示准星。
- **按钮（含主要/次要操作按钮、社交链接等）— 实底反色**
  - 默认态：透明或微底色 + `1px solid var(--c-border)`。
  - Hover / Focus-visible：背景直接填满 `var(--c-neon)`，边框为 `var(--c-neon)`，文字反色为 `var(--c-bg)`，零阴影。
  - 危险/删除按钮：Hover / Focus-visible 时填充 `#ef4444`（浅色可读对比）并反色为白色。

### 2.5 信息前缀语气（路径式 + 轻量分组）
- 不再在正文内重复 `root@sub.imyan.ren:~$` 长提示符。
- 区块语义统一放到超薄顶栏（格式：`<site> / <section>`，如 `note / recent`、`note / categories`、`auth / passkeys`、`r2 / assets.imyan.ren`）。
- 长页面或多区块容器内部需要二次分组时，使用轻量等宽前缀：`// 分组标题`（`//` 着色为 `var(--c-neon)`）。

### 2.6 文字发光与动效（仅首页留效）
- 全站所有 UI 组件（`ThemeSwitcher`、`LanguageSwitcher`、项目卡片标题、友链标题等）**禁止使用 `text-shadow`**，Hover / Active 只靠颜色与字重变化。
- 仅 `imyan.ren` 首页 Hero 的 `Yanren` 保留收敛版特色动效：
  - 深色模式：柔和双层霓虹光晕 + 低对比度轻微呼吸闪烁。
  - 浅色模式：轻微红蓝错位故障抖动（低频率、短时长）。
  - 打字光标（`.caret-bar`）使用纯色竖条，不加发光阴影。
- 所有动画均须尊重 `prefers-reduced-motion: reduce`。

---

## 3. 组件与站点对照

| 站点 / 包 | 路径顶栏 / 改造要点 |
| :--- | :--- |
| `@yanren/common` | `Terminal`（新增 `title` / `meta` props，移除假按钮）、`HoverCard`（四角准星 + 去阴影）、`Modal` / `Toast`（零阴影 + 反色按钮）、`ThemeSwitcher` / `LanguageSwitcher`（去 `text-shadow`）、`ErrorPage`（路径顶栏 `error / <status>` + 反色返回按钮）、`MarkdownBody`（`0px` 直角）、移除 `GeekDecorations` |
| `imyan.ren` | 移除 `<GeekDecorations />`；Hero 收敛发光/抖动并去掉光标阴影；`project` / `friend-item` 去掉 `text-shadow`；`socials` 去掉 `box-shadow` 并改为干净边框/反色反馈 |
| `note.imyan.ren` | 顶栏使用 `note / recent`、`note / categories`、`note / post` 等；移除 `root@note.imyan.ren:~$` 长提示符 |
| `pay.imyan.ren` | 居中左右收款台（`pay / support` 超薄顶栏）：左栏标题简介 + 竖排方式清单（选中行实底反色），右栏单一白底二维码取景框与平台色角标（移动端上下堆叠并显示保存提示/打开 App 按钮）；移除卡片 `box-shadow` 与虚线分隔，统一 `0px` 直角 |
| `r2.imyan.ren` | 顶栏使用 `r2 / <bucket>`；上传区、空/错误态、`FileCard` 预览与操作按钮统一 `0px` 直角，操作按钮改为反色反馈 |
| `auth.imyan.ren` | 顶栏使用 `auth / session`、`auth / login`、`auth / account`、`auth / passkeys`、`auth / logs`；`/error` 改为 `0px` 直角；登录与账户按钮改为反色反馈 |
