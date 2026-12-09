# 项目代码审查报告（imyan.ren Monorepo）

- **审查日期**：2026-12-09
- **审查范围**：`shared/*`（4 个共享包）+ `website/*`（5 个站点）+ 根目录配置与脚本
- **静态检查**：`pnpm check` 9/9 工作区全部通过（0 errors / 0 warnings）

---

## 一、P0 — 高危安全问题

- [x] **1. `auth.imyan.ren`：`ALLOWED_EMAILS` 白名单可被空邮箱绕过**
  - **位置**：`website/auth.imyan.ren/src/auth.ts:23-25, 44-53`
  - **问题**：
    - `if (allowedEmails.length > 0 && user.email && !allowedEmails.includes(user.email))` 在 OAuth 返回 `user.email` 为空/`null` 时（如 GitHub 未公开邮箱）条件为假，直接返回 `true` 放行。
    - 邮箱比对区分大小写（与 `shared/auth/src/oauth-client.ts:241-246` 的 `.toLowerCase()` 不一致）。
  - **建议修复**：初始化 `allowedEmails` 时统一 `.trim().toLowerCase()`；回调中当 `allowedEmails.length > 0` 时，若 `!user.email` 或不在白名单内一律返回 `false`。

- [x] **2. `r2.imyan.ren`：删除接口存在路径穿越 & 上传 MIME/扩展名校验可绕过**
  - **位置**：`website/r2.imyan.ren/src/routes/+page.server.ts:53-54, 105-192`
  - **问题**：
    - **删除路径穿越**：`encodeKey` 按 `/` 分段编码，但 `encodeURIComponent('..') === '..'`；传入 `../other-bucket/xxx` 经 URL 规范化后可跨 Bucket 删除对象（若 R2 Token 为账号级权限）。
    - **MIME 绕过（Stored XSS）**：`BLOCKED_MIME_TYPES.has(file.type)` 区分大小写且未剥离参数，`text/html; charset=utf-8` / `TEXT/HTML` 可绕过检查并原样写入 R2 的 `Content-Type`。
    - **扩展名边界漏洞**：`getExtension('a.html.')` 返回 `''`（未被拦截）；`getExtension('README')` 返回 `'readme'` 导致拼出 `2026/12/<hash>.readme`。
    - **缺少类型检查**：未判断 `file instanceof File`，提交普通字符串会抛出 500。
  - **建议修复**：
    - 删除前严格校验 `key`（拒绝 `..`、`.`、开头 `/`、空段、控制字符）。
    - 上传时校验 `file instanceof File`，归一化 MIME（`file.type.split(';')[0].trim().toLowerCase()`）并改为扩展名 + MIME 白名单；规范提取最后一个 `.` 之后的扩展名。

- [x] **3. `auth.imyan.ren`：全局关闭 SvelteKit CSRF Origin 校验**
  - **位置**：`website/auth.imyan.ren/svelte.config.js:6-9`
  - **问题**：为放行服务端向 `/oauth/token` 的表单 POST，配置了 `csrf: { trustedOrigins: ['*'] }`，导致全站所有路由和未来的 form action 失去 SvelteKit Origin 校验。
  - **建议修复**：仅对 `/oauth/token` 豁免，并在 `website/auth.imyan.ren/src/hooks.server.ts` 中对其他非幂等请求强制 Origin 校验。

- [x] **4. `auth.imyan.ren`：OAuth 2.0 / OIDC 协议与安全缺口**
  - **位置**：
    - `website/auth.imyan.ren/src/lib/server/oauth.ts:155-168`
    - `website/auth.imyan.ren/src/routes/oauth/authorize/+server.ts:15, 55-66`
    - `website/auth.imyan.ren/src/routes/oauth/token/+server.ts:47-68`
    - `website/auth.imyan.ren/src/routes/oauth/userinfo/+server.ts:17-25`
    - `website/auth.imyan.ren/src/routes/oauth/logout/+server.ts:6-41`
    - `website/auth.imyan.ren/src/auth.ts:54-67`
  - **问题**：
    - 授权码为无状态 HMAC 签名，60 秒内可重复兑换（违反 RFC 6749 §4.1.2 单次使用要求）。
    - `sub` 兜底为 `session.user.email || session.user.id || session.user.name || 'user'`，缺失 email/id 时不同用户可能碰撞到同一 `sub`。
    - `/oauth/authorize` 未校验 `scope`；`/oauth/userinfo` 无视 `scope` 始终返回 `email`/`name`/`picture`。
    - `auth.ts` 的 `redirect` 回调仅检查 `isAllowedRedirectHost(targetUrl.hostname)`，未限制 `targetUrl.protocol`（应限制为 `https:`，本地 dev 允许 `http:`）。
    - `GET /oauth/logout` 易受登出 CSRF 影响；同一 Cookie 名连续两次 `cookies.delete`（无 domain 与带 domain）后者会覆盖前者，可能导致 host-only Cookie 无法同时清除。
  - **建议修复**：为授权码引入防重放机制（如 Cloudflare KV/DO 记录 `jti`）或缩短有效期；拒绝无稳定 `sub` 的会话；按 `scope` 过滤 `userinfo` 字段；校验重定向 URL 协议；正确清理不同 scope 的会话 Cookie。

- [x] **5. `note.imyan.ren`：Markdown 未净化 `{@html}`、路径穿越与 `secret.md` 暴露**
  - **位置**：
    - `website/note.imyan.ren/src/lib/server/posts.ts:6, 47, 81-90`
    - `website/note.imyan.ren/src/routes/post/[slug]/+page.svelte:9-11, 35, 44-46`
    - `website/note.imyan.ren/posts/secret.md:1-12`
  - **问题**：
    - `marked()` 默认不净化原生 HTML 与 `javascript:` 链接，直接 `{@html}` 渲染存在 XSS 风险。
    - `getPost(slug)` 未校验 `slug`，`vite dev` 或未来 SSR 模式下存在目录穿越读取其他 `.md` 文件风险。
    - `secret.md` 被静态预渲染到公开产物中且无 `noindex`，文章页还链接到空分类 `/category/Private`。
  - **建议修复**：使用 `sanitize-html` 或 `isomorphic-dompurify` 净化 HTML；用 `/^[a-zA-Z0-9_-]+$/` + `path.resolve` 校验 `slug`；对 `hidden: true` 文章输出 `<meta name="robots" content="noindex, nofollow" />` 并隐藏私有分类链接。

---

## 二、P1 — 核心功能 Bug 与运行时缺陷

- [x] **6. Cloudflare Pages/Workers 下模块顶层读取 `$env/dynamic/private`**
  - **位置**：
    - `website/auth.imyan.ren/src/auth.ts:15-25`
    - `website/r2.imyan.ren/src/hooks.server.ts:6-25`
    - `website/r2.imyan.ren/src/lib/server/r2.ts:4-22`
  - **问题**：Cloudflare 运行时绑定在请求进入时注入 `$env/dynamic/private`，模块顶层求值并实例化客户端存在冷启动/构建阶段报错风险；`r2.ts` 也漏检了 `R2_BUCKET_NAME`。
  - **建议修复**：改为惰性/按请求读取环境变量（`SvelteKitAuth(async (event) => ...)`、`getR2Config()`），并补全 `R2_BUCKET_NAME` 校验。

- [x] **7. `shared/config/unocss.ts`：`presetIcons` 锁死 `24px` + `presetMini` 缺工具类**
  - **位置**：`shared/config/unocss.ts:12-27`
  - **问题**：
    - `presetIcons.extraProperties` 写死 `width: "24px"; height: "24px"`，导致全站图标上的 `text-lg`/`text-xl`/`text-2xl`/`text-3xl` 全部失效。
    - `presetMini` 不支持 `backdrop-blur` 等工具类，`website/auth.imyan.ren/src/routes/+page.svelte:18` 的毛玻璃类未生成任何 CSS。
  - **建议修复**：将 `presetMini` 替换为 `presetWind3`，移除 `width`/`height` 硬编码（使用 `1.2em` 默认缩放）。

- [x] **8. `ThemeSwitcher` 不持久化且挂载时强行重置为 `auto`**
  - **位置**：`shared/common/src/lib/theme-switcher/ThemeSwitcher.svelte:42-58`、各站点 `website/*/src/app.html:5-13`
  - **问题**：`$effect` 固定执行 `theme = 'auto'; paint('auto', media.matches)`，未读写 `localStorage`，刷新或重新挂载即丢失用户选择。
  - **建议修复**：使用 `localStorage` 持久化主题模式（加 `try/catch`），并在各站点 `app.html` 首屏脚本与 `ThemeSwitcher` 初始化时同步读取。

- [x] **9. `base.css` 全局 `* { list-style: none }` 清除所有 Markdown 列表符号**
  - **位置**：
    - `shared/common/src/styles/base.css:19-23, 48-56`
    - `shared/common/src/lib/markdown-body/MarkdownBody.svelte:101-114`
    - `website/note.imyan.ren/src/routes/post/[slug]/+page.svelte:44, 180-183`
  - **问题**：
    - `base.css` 的 `* { list-style: none }` 导致 `MarkdownBody` 中所有 `ul`/`ol` 列表没有圆点和数字。
    - `note.imyan.ren` 文章页未复用 `MarkdownBody`，且 `.prose :global(li) { list-style-type: disc }` 把 `<ol>` 编号覆盖成了圆点。
    - `.app-layout` 中列未使用 `minmax(0, ...)`，宽代码块/表格可能撑破网格产生横向滚动；各站点 `app.css` 与 `virtual:uno.css` 导入顺序不统一。
  - **建议修复**：在 `MarkdownBody` 显式恢复 `ul { list-style-type: disc }` / `ol { list-style-type: decimal }`，`note.imyan.ren` 统一复用 `MarkdownBody`；`.app-layout` 中列改为 `minmax(0, min(...))` 并补上 `box-sizing: border-box`；统一先引 `app.css` 再引 `virtual:uno.css`。

- [x] **10. `r2.imyan.ren` 列表分页、上传与删除多处 Bug**
  - **位置**：
    - `website/r2.imyan.ren/src/routes/+page.server.ts:63-100`
    - `website/r2.imyan.ren/src/routes/+page.svelte:57-140, 218, 233-254`
    - `website/r2.imyan.ren/src/lib/components/FileCard.svelte:30-35`
    - `website/r2.imyan.ren/src/lib/utils.ts:1-11`
  - **问题**：
    - `ListObjectsV2` 未处理 `IsTruncated`/`NextContinuationToken`，超过 1000 个对象会被静默截断；前端未渲染 `data.error`，拉取失败时误显 `"No files in bucket"`。
    - `uploadingFiles` 以 `file.name` 作 key，同名文件并发或重试触发 Svelte `each_key_duplicate` 崩溃。
    - 上传中的图片提前渲染 `<img src="https://assets.imyan.ren/${file.name}">`，必然触发 404；预览与复制链接未对 `key` 做路径编码。
    - 删除表单 `use:enhance` 无论服务端成功还是 `fail(500)` 都弹出 `toast.success`，且闭包读取可变 `fileToDelete`，连续删除多个文件会串位。
    - 未登录时 `POST ?/upload` 被 `hooks.server.ts` 302 跳转至 `auth.imyan.ren`，导致 XHR 会话过期报跨域错误；`formatBytes` 对负数或 `NaN` 未做保护。
  - **建议修复**：支持分页加载或循环拉取并展示 `data.error`；为上传项生成唯一 `id`；上传中禁用远端图片预览（或用 `URL.createObjectURL` 并在结束时 revoke）；对 `key` 做分段 `encodeURIComponent`；捕获当前删除 key 并依据 `result.type === 'success'` 决定 toast；在 `oauth-client.ts` 中对非导航请求返回 `401` 而非 `302`。

- [x] **11. `imyan.ren`：`ImageWithPlaceholder` 缓存图片永久遮挡 & `waline.svelte` 缺陷**
  - **位置**：
    - `website/imyan.ren/src/lib/components/image-with-placeholder/image-with-placeholder.svelte:24-51`
    - `website/imyan.ren/src/routes/friend/components/friend-item.svelte:10-34`
    - `website/imyan.ren/src/lib/components/waline/waline.svelte:10-46`
    - `website/imyan.ren/src/routes/comment/+page.svelte:5-10`
  - **问题**：
    - `ImageWithPlaceholder` 未检查 `imgEl.complete`，命中缓存或水合前已加载的图片不会再触发 `onload`，导致骨架屏永久盖住图片；`friend-item.svelte` 在 `avatar: null` 时传入 `src=""` 会请求 `/friend` 页面本身。
    - `waline.svelte` 未解构 `dark` prop（`comment/+page.svelte` 传入的 `dark={true}` 泄露到 DOM 属性，内部仍写死 `dark: 'auto'` 无法跟随 `ThemeSwitcher`）；用 `Math.random()` 生成 `elementId` 导致 SSR 水合不一致；切换语言时销毁重建实例而非 `instance.update({ lang })`，丢失草稿且泄漏 SolidJS root。
  - **建议修复**：在 `$effect` 中检查 `imgEl?.complete`；`friend-item.svelte` 无头像时直接生成 DiceBear URI；`waline.svelte` 使用 `$props.id()`、配置 `dark: "html[data-theme='dark']"`、通过单独 `$effect` 调用 `instance.update({ lang })` 并加 `try/catch`。

- [x] **12. `pay.imyan.ren`：移动端微信 `wxp://` 唤起失效**
  - **位置**：`website/pay.imyan.ren/src/lib/components/Payments.svelte:19-22, 40-63, 92-96`
  - **问题**：`wxp://` 不是移动端浏览器可拉起微信的 URL Scheme，点击会失败；`alipays://` 用 `window.open` 易留空白标签页或被拦截；`qrcode` action 缺少清理逻辑与失败兜底。
  - **建议修复**：微信在移动端直接展示可保存二维码并提示微信扫一扫；`alipays://` 改用 `window.location.href`；建议构建时预生成静态 QR SVG/DataURL，彻底移除客户端 `qrcode` 依赖并支持无 JS 降级。

- [x] **13. `@yanren/common` 组件生命周期与内存泄漏**
  - **位置**：
    - `shared/common/src/lib/modal/store.ts:6, 20-68` & `ModalContainer.svelte:6-17` & `Modal.svelte:29-57`
    - `shared/common/src/lib/geek-decorations/GeekDecorations.svelte:4, 17-25, 65-95`
    - `shared/common/src/lib/geek-cursor/GeekCursor.svelte:262-298, 364-399`
    - `shared/common/src/lib/toast/Toast.svelte:13-37`
    - `shared/common/src/lib/mouse/mouse-follow/mouse-follow.svelte:11-25`
  - **问题**：
    - `ModalContainer` 传入 `onCancel` 时未调用 `modal.close(id)`；`confirm()` 中 `onConfirm` 抛错或外部 `close()` 导致 Promise 永久挂起；立即移除实例导致关闭过渡不播放；仍使用废弃的 `<slot>`。
    - `GeekDecorations`：`new Date().toLocaleTimeString()` 导致水合不一致；`getBattery()` 监听未移除且无 `.catch()`；`data.city.toUpperCase()` 无空值判断；`fetch` 无 `AbortController`；未节流 `mousemove`。
    - `GeekCursor`：触摸事件会污染状态；`<svelte:head>` 隐藏原生光标的条件缺少 `&& !usingNative`，可能导致双光标同时消失。
    - `Toast`：每 10ms 更新 `$state` 并改 `width` 触发高频回流，`duration <= 0` 处理异常。
    - `mouse-follow`：元素宽高为 0 时产生 `NaN` transform，且未做 rAF 节流。

---

## 三、P2 — SEO、可访问性（a11y）与性能问题

- [x] **14. 各站点 `canonical`、OG/Twitter 与 `theme-color` 元数据问题**
  - **位置**：
    - `website/imyan.ren/src/routes/+layout.svelte:16-26`
    - `website/note.imyan.ren/src/routes/+layout.svelte:20-23`
    - `website/pay.imyan.ren/src/routes/+layout.svelte:11-15`
    - `shared/common/src/lib/site-head/SiteHead.svelte:49-57, 93`
  - **问题**：
    - `imyan.ren` 在根布局写死 `canonical="https://imyan.ren/"`，导致 `/about`、`/friend`、`/comment` 全指向首页；`ogLocale` 写死 `zh_CN`；`themeColor` 仍是旧粉色 `#ff6b81`。
    - `note.imyan.ren` 根布局未传 `title` 给 `SiteHead`，而 `SiteHead` 将所有 OG/Twitter 标签包在 `{#if title}` 中，导致全站缺失社交卡片元标签。
    - `SiteHead.svelte` 第一条 `<meta name="theme-color">` 缺少 `media="(prefers-color-scheme: light)"`，导致 `themeColorDark` 被浏览器忽略；`<link rel="preconnect" href="https://fonts.bunny.net">` 缺少 `crossorigin`。
  - **建议修复**：基于 `page.url.pathname` 动态生成 `canonical`；为各页面（尤其是文章页）补充独立 `title`/`description`/`ogType`；修复 `SiteHead` 的 `media` 和 `crossorigin` 属性。

- [x] **15. `note.imyan.ren` 数据载荷膨胀、孤立页面与语义问题**
  - **位置**：
    - `website/note.imyan.ren/src/lib/server/posts.ts:24-75`
    - `website/note.imyan.ren/src/routes/category/+page.svelte:1-40`
    - `website/note.imyan.ren/src/routes/category/[category]/+page.svelte:32-49, 91-95`
    - `website/note.imyan.ren/src/routes/+page.svelte:16, 30, 34`
  - **问题**：
    - `getPosts()` 对所有文章渲染完整 HTML 并下发到首页/分类页 `__data.json`，应拆出仅含 frontmatter 的 `getPostMetas()`。
    - `/category` 页面无任何入口链接，且使用了未安装的 DaisyUI 类名（`card`、`bg-base-100`、`badge`）及未国际化的英文文案。
    - `/category/[category]` 的 `.post-link` 缺 `width: 100%; flex: 1`，卡片右侧无法点击；链接未做 `encodeURIComponent`。
    - 首页存在嵌套 `<main>`；`toLocaleDateString()` 未指定 locale/timezone 存在水合不一致风险。

- [x] **16. 可访问性（a11y）与视觉细节**
  - **位置**：`Modal.svelte`、`Toaster.svelte`、`Toast.svelte`、`GeekDecorations.svelte`、`Terminal.svelte`、`LanguageSwitcher.svelte`、`Footer.svelte`、`ErrorPage.svelte`、`hero.svelte`、`variables.css`
  - **问题**：
    - `Modal.svelte` 缺少焦点管理/焦点陷阱、`aria-labelledby`、按钮 `type="button"`，未点击弹窗内部前按 `Escape` 无效（建议迁移原生 `<dialog>`）。
    - `Toast.svelte` 全部使用 `role="alert"`（普通消息应为 `role="status"` + `aria-live="polite"`），且仅在 hover 暂停、未在 focus 时暂停。
    - `GeekDecorations` 与 `Terminal` 标题栏缺少 `aria-hidden="true"`；`Terminal` 的 `[-][□][×]` 无功能却带 `.clickable` 和手型光标。
    - `LanguageSwitcher` 缺少 `aria-pressed`、`lang` 属性，且切换语言未更新 `<html lang>`。
    - `Footer.svelte:33` 外链缺少 `rel="noopener noreferrer"`；`imyan.ren` 首页与友链页缺少 `<h1>`，`header.svelte` 缺少 `<nav>` 和 `aria-current="page"`。
    - 亮色主题下 `--c-neon`（`#00aa2c` on `#f2f2f2`，对比度 2.76:1）、`pay.imyan.ren` 微信/QQ 主题色及 `Footer`/`ThemeSwitcher` 低透明度文字未达 WCAG AA；多处动画未响应 `prefers-reduced-motion: reduce`。
    - `imyan.ren/hero.svelte` 首屏初始文本为空且无占位高度，易引起 CLS 和首屏抓取空白。

---

## 四、P3 — 工程化、脚本与依赖治理

- [x] **17. 冗余/过期文件与脚本 Bug**
  - **位置**：
    - `static/link.json`（过期重复文件，未引用）vs `website/imyan.ren/static/link.json`
    - `website/imyan.ren/src/routes/friend/+page.server.ts:8`
    - `website/imyan.ren/sort-link-json.cjs:13-16, 54` & `website/imyan.ren/package.json:8-11`
    - `website/imyan.ren/check-links.js:10-76`
    - `website/imyan.ren/static/link.json:44, 182, 228, 263, 274`
  - **问题**：
    - 删除根目录过期 `static/link.json`，并将 `friend/+page.server.ts` 改为基于 `import.meta.url` 读取（不依赖 `process.cwd()`）。
    - `sort-link-json.cjs` 中 `pinyin.STYLE_NORMAL` 在 `pinyin@4` 为 `undefined`（应改为 `'normal'`），且不应在 `build`/`serve` 时无条件改写源文件。
    - `check-links.js` 异常时泄漏 `setTimeout`、未取消响应体、未检查头像 URL、失败时退出码仍为 `0`。
    - `link.json` 含 `http://` 混合内容头像、损坏 URL（第 274 行）、重复描述（第 44 行），且失效友链仍渲染为可点击 `<a>`（过期域名有被抢注风险，建议改为 `as="div"`）。
    - `website/imyan.ren/src/routes/(home)/components/socials.svelte:41, 74`：`mailto:` 链接带 `target="_blank"`，且 `outfit` 类名拼写错误（应为 `font-outfit`）。

- [x] **18. 依赖、包配置与文档漂移**
  - **位置**：`pnpm-workspace.yaml`、`package.json`、`shared/*/package.json`、`website/*/package.json`、`website/{auth,r2}.imyan.ren/svelte.config.js`、`.vscode/*`
  - **问题**：
    - `shared/common/package.json`：`check` 缺少 `svelte-kit sync &&`（`pnpm clean:build` 后执行 `pnpm check` 会失败）；隐式依赖 `@iconify-json/material-symbols`（建议改为内联 SVG 解耦或声明 peerDependency）；残留未用的 `@sveltejs/adapter-auto`；无效导出 `"./*.svelte"`。
    - `website/r2.imyan.ren/package.json`：迁移后仍残留 `@auth/core`、`@auth/sveltekit`（且 README 仍写着 Auth.js）；`auth`/`r2` 缺少 `vitePreprocess()` 与 `+error.svelte`。
    - `website/pay.imyan.ren/package.json`：运行时依赖 `qrcode` 误放 `devDependencies`（且 README 仍写着 `Less` 和 `ua-parser-js`）。
    - `pnpm-workspace.yaml` 及 `pay`/`note` 声明了未使用的 `@unocss/vite`；`shared/auth` 声明了未使用的 `svelte-check`；`@yanren/config` 在不同站点分放 `dependencies`/`devDependencies` 不一致；`imyan.ren` 缺少 `"private": true`。
    - `shared/i18n` 采用模块级 `$state` 单例，若未来接入 SSR 站点会有跨请求串状态风险，建议补充 Svelte context helper 并在 `setLocale` 中校验合法 locale。
    - `.vscode/i18n-ally-custom-framework.yml` 为残留的 React `i18next` 模板且 `monopoly: true`，会导致 `.svelte` 文件 i18n-ally 失效；`.prettierrc.toml` 已配置但未安装 Prettier 与校验脚本。
    - `shared/common` 中 `Footer.svelte` 的 `hasTravelling` 有默认值但类型标为必填；`Modal.svelte` 缺少 `.type-error` 样式；`TerminalHighlight` 未被任何地方使用。

---

## 推荐修复批次

1. **第一批（安全底线）**：修复 P0 的 1–5 项。
2. **第二批（核心 Bug 与体验）**：修复 P1 的 6–13 项。
3. **第三批（SEO / 无障碍 / 工程清理）**：按需清理 P2 与 P3 的 14–18 项，并补充基础测试与格式化检查。
