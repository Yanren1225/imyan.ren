import { env } from '$env/dynamic/private'

export interface OAuthClientConfig {
  client_id: string
  client_secret?: string
  name?: string
  redirect_uris: string[]
}

export interface AuthCodePayload {
  client_id: string
  redirect_uri: string
  code_challenge?: string
  code_challenge_method?: string
  scope: string
  sub: string
  email?: string
  name?: string
  picture?: string
  iat: number
  exp: number
}

export interface AccessTokenPayload {
  aud: string
  scope: string
  sub: string
  email?: string
  name?: string
  picture?: string
  iat: number
  exp: number
}

const CODE_TTL_SEC = 30
const ACCESS_TOKEN_TTL_SEC = 3600

export const SUPPORTED_SCOPES = ['openid', 'profile', 'email'] as const
const SUPPORTED_SCOPE_SET = new Set<string>(SUPPORTED_SCOPES)

export function parseAndValidateScope(raw: string | null): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return 'openid profile email'

  const tokens = Array.from(new Set(trimmed.split(/\s+/).filter(Boolean)))
  if (tokens.length === 0) return null
  if (tokens.some((token) => !SUPPORTED_SCOPE_SET.has(token))) return null

  return tokens.join(' ')
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4)
  const binary = atob(padded)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const bufA = enc.encode(a)
  const bufB = enc.encode(b)
  if (bufA.length !== bufB.length) return false
  let diff = 0
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i]! ^ bufB[i]!
  }
  return diff === 0
}

export async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return base64UrlEncode(new Uint8Array(digest))
}

async function importHmacKey(purpose: string): Promise<CryptoKey> {
  const secret = env.AUTH_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured')
  }
  const keyMaterial = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${purpose}:${secret}`),
  )
  return crypto.subtle.importKey('raw', keyMaterial, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

async function signPayload(purpose: string, payload: object): Promise<string> {
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await importHmacKey(purpose)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded))
  return `${encoded}.${base64UrlEncode(new Uint8Array(sig))}`
}

async function verifyPayload<T extends { exp: number }>(
  purpose: string,
  token: string,
): Promise<T | null> {
  const dot = token.indexOf('.')
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null
  const encoded = token.slice(0, dot)
  const sigPart = token.slice(dot + 1)
  if (!encoded || !sigPart) return null

  try {
    const key = await importHmacKey(purpose)
    const expectedSig = new Uint8Array(
      await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded)),
    )
    const actualSig = base64UrlDecode(sigPart)
    if (expectedSig.length !== actualSig.length) return null
    let diff = 0
    for (let i = 0; i < expectedSig.length; i++) {
      diff |= expectedSig[i]! ^ actualSig[i]!
    }
    if (diff !== 0) return null

    const decoded = JSON.parse(new TextDecoder().decode(base64UrlDecode(encoded))) as T
    if (typeof decoded.exp !== 'number' || decoded.exp <= Math.floor(Date.now() / 1000)) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export function getOAuthClients(): OAuthClientConfig[] {
  const raw = env.OAUTH_CLIENTS?.trim()
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (c): c is OAuthClientConfig =>
        c &&
        typeof c === 'object' &&
        typeof c.client_id === 'string' &&
        c.client_id.trim().length > 0 &&
        Array.isArray(c.redirect_uris),
    )
  } catch {
    return []
  }
}

export function findOAuthClient(clientId: string): OAuthClientConfig | null {
  return getOAuthClients().find((c) => c.client_id === clientId) ?? null
}

export function isAllowedRedirectUri(client: OAuthClientConfig, redirectUri: string): boolean {
  return client.redirect_uris.includes(redirectUri)
}

export async function issueAuthorizationCode(
  input: Omit<AuthCodePayload, 'iat' | 'exp'>,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  return signPayload('auth.imyan.ren:oauth-code:v1', {
    ...input,
    iat: now,
    exp: now + CODE_TTL_SEC,
  })
}

export async function verifyAuthorizationCode(code: string): Promise<AuthCodePayload | null> {
  return verifyPayload<AuthCodePayload>('auth.imyan.ren:oauth-code:v1', code)
}

export async function issueAccessToken(
  input: Omit<AccessTokenPayload, 'iat' | 'exp'>,
): Promise<{ access_token: string; expires_in: number }> {
  const now = Math.floor(Date.now() / 1000)
  const access_token = await signPayload('auth.imyan.ren:oauth-access:v1', {
    ...input,
    iat: now,
    exp: now + ACCESS_TOKEN_TTL_SEC,
  })
  return { access_token, expires_in: ACCESS_TOKEN_TTL_SEC }
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  return verifyPayload<AccessTokenPayload>('auth.imyan.ren:oauth-access:v1', token)
}
