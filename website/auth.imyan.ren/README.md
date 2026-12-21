# auth.imyan.ren

统一认证站，负责 GitHub/Google 登录，并为同域下其他服务提供共享会话 Cookie。

## 技术栈

- SvelteKit 2 + Svelte 5
- Auth.js SvelteKit
- UnoCSS
- `@yanren/auth` 公共认证封装
- `@sveltejs/adapter-cloudflare`

## 本地开发

先准备环境变量：

```bash
cp .env.example .env
```

推荐从仓库根目录运行：

```bash
pnpm dev:auth.imyan.ren
```

也可以在当前目录运行：

```bash
pnpm dev
```

## 常用命令

```bash
pnpm dev
pnpm check
pnpm build
pnpm serve
```

从仓库根目录对应命令：

```bash
pnpm check:auth.imyan.ren
pnpm build:auth.imyan.ren
pnpm serve:auth.imyan.ren
```

## 环境变量

见 `.env.example`。

必需变量：

- `AUTH_SECRET`: Auth.js secret，生产环境必须固定且足够随机
- `GITHUB_ID`: GitHub OAuth Client ID
- `GITHUB_SECRET`: GitHub OAuth Client Secret
- `GOOGLE_ID`: Google OAuth Client ID
- `GOOGLE_SECRET`: Google OAuth Client Secret

可选变量：

- `ALLOWED_EMAILS`: 允许登录的邮箱列表，逗号分隔；为空则不限制邮箱
- `COOKIE_DOMAIN`: 共享 Cookie 域名，生产环境通常为 `.imyan.ren`

## 行为说明

- 登录页：`src/routes/+page.svelte`（支持 Passkey / GitHub / Google；已登录且无外部 `callbackUrl` 时自动跳转到 `/account`）
- 账户面板：`src/routes/account/+page.svelte`（账户信息、Passkey 添加 / 重命名 / 删除、退出登录与快捷站点入口）
- 认证配置：`src/auth.ts`
- Hook 入口：`src/hooks.server.ts`
- 只允许跳转到相对路径、同源 URL 或 `COOKIE_DOMAIN` 下的根域/子域
- 会话 Cookie 名由 `@yanren/auth` 统一设置为 `yanren.session-token`

## Passkey (WebAuthn) 与 Cloudflare D1

使用 `@simplewebauthn/server` + `@simplewebauthn/browser` + Cloudflare D1（免费额度足够个人/白名单站使用）。默认 `rpID` 在生产环境为 `auth.imyan.ren`，本地开发为当前 `hostname`（如 `localhost`）。

1. **创建 D1 数据库**（在 `website/auth.imyan.ren` 目录执行）：

```bash
npx wrangler d1 create auth-passkeys
```

2. **替换 `wrangler.toml` 中的 `database_id`** 为上一步返回的 UUID（若使用 Cloudflare Pages 控制台部署，也可以直接在 Pages → Settings → Functions → D1 database bindings 中将变量名设为 `DB`）。

3. **初始化表结构**：

```bash
# 本地开发
npx wrangler d1 execute auth-passkeys --local --file=./schema.sql

# 生产环境
npx wrangler d1 execute auth-passkeys --remote --file=./schema.sql
```

4. **可选环境变量**：
   - `WEBAUTHN_RP_ID`：默认生产 `auth.imyan.ren`，本地 dev 为当前访问域名
   - `WEBAUTHN_RP_NAME`：默认 `Yanren Auth`
   - `WEBAUTHN_ORIGIN`：默认当前请求 `origin`

5. **相关 API**：
   - `GET /api/passkey`：获取当前登录邮箱的 Passkey 列表
   - `POST /api/passkey/register/options` / `verify`：绑定新 Passkey（需已登录）
   - `POST /api/passkey/login/options` / `verify`：Passkey 无用户名登录，验签后生成一次性 D1 票据交给 Auth.js `passkey` Credentials provider 建立会话
   - `PATCH /api/passkey/[id]` / `DELETE /api/passkey/[id]`：重命名 / 删除自己的 Passkey

## 部署

使用 `@sveltejs/adapter-cloudflare` 部署到 Cloudflare Pages/Workers。

Cloudflare Pages 参考配置：

- Build command: `pnpm build:auth.imyan.ren`
- Root directory: 仓库根目录
- 环境变量：按 `.env.example` 配置

生产环境中，`AUTH_SECRET` 必须和依赖共享登录态的站点保持一致。

## OAuth 2.0 / OIDC Provider

可通过配置 `OAUTH_CLIENTS` 环境变量将 `auth.imyan.ren` 作为标准 OAuth 2.0 / OIDC Identity Provider 提供给外部应用（支持 PKCE `S256`，基于 `AUTH_SECRET` 无状态签名，无需额外数据库）：

- `GET /.well-known/openid-configuration`
- `GET /oauth/authorize`
- `POST /oauth/token`
- `GET /oauth/userinfo`
- `GET /oauth/logout` (`end_session_endpoint`)

`OAUTH_CLIENTS` 示例（JSON 数组）：

```json
[
  {
    "client_id": "host-repl",
    "client_secret": "replace-with-strong-secret",
    "redirect_uris": ["https://hub.example.com/auth/idp/callback"]
  }
]
```
