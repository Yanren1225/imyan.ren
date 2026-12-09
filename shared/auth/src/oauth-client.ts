import { redirect, type Cookies, type Handle, type RequestEvent } from '@sveltejs/kit'

export interface OAuthSessionUser {
  sub: string
  email?: string
  name?: string
  picture?: string
}

export interface OAuthClientOptions {
  issuer?: string
  clientId: string
  clientSecret?: string
  sessionSecret: string
  callbackPath?: string
  cookieName?: string
  scopes?: string
  sessionTtlSec?: number
  allowedEmails?: string[]
  dev?: boolean
  protectRoutes?: boolean
}

interface SignedPayload {
  exp: number
}

interface TxPayload extends SignedPayload {
  state: string
  codeVerifier: string
  returnTo: string
}

interface SessionPayload extends SignedPayload {
  user: OAuthSessionUser
}

const DEFAULT_COOKIE_NAME = 'yanren.oauth-session'
const TX_COOKIE_NAME = 'yanren.oauth-tx'
const TX_TTL_SEC = 600
const DEFAULT_SESSION_TTL_SEC = 7 * 24 * 3600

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

function randomUrlSafe(bytes = 32): string {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return base64UrlEncode(buf)
}

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return base64UrlEncode(new Uint8Array(digest))
}

async function importHmacKey(secret: string, purpose: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${purpose}:${secret}`),
  )
  return crypto.subtle.importKey('raw', keyMaterial, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

async function signToken<T extends SignedPayload>(secret: string, purpose: string, payload: T): Promise<string> {
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await importHmacKey(secret, purpose)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded))
  return `${encoded}.${base64UrlEncode(new Uint8Array(sig))}`
}

async function verifyToken<T extends SignedPayload>(
  secret: string,
  purpose: string,
  token: string | undefined,
): Promise<T | null> {
  if (!token) return null
  const dot = token.indexOf('.')
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null
  const encoded = token.slice(0, dot)
  const sigPart = token.slice(dot + 1)
  try {
    const key = await importHmacKey(secret, purpose)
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

function sanitizeReturnTo(raw: string): string {
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\r') || raw.includes('\n')) {
    return '/'
  }
  return raw
}

export function clearOAuthSession(cookies: Cookies, cookieName = DEFAULT_COOKIE_NAME): void {
  cookies.delete(cookieName, { path: '/' })
}

export function createOAuthClientHandle(
  optionsOrFactory:
    | OAuthClientOptions
    | ((event: RequestEvent) => OAuthClientOptions | Promise<OAuthClientOptions>),
): Handle {
  return async ({ event, resolve }) => {
    const options =
      typeof optionsOrFactory === 'function' ? await optionsOrFactory(event) : optionsOrFactory
    const issuer = (options.issuer || 'https://auth.imyan.ren').replace(/\/+$/, '')
    const callbackPath = options.callbackPath || '/auth/callback'
    const cookieName = options.cookieName || DEFAULT_COOKIE_NAME
    const scopes = options.scopes || 'openid profile email'
    const sessionTtlSec = options.sessionTtlSec ?? DEFAULT_SESSION_TTL_SEC
    const dev = options.dev ?? false
    const protectRoutes = options.protectRoutes ?? true
    const allowedEmails = new Set(
      (options.allowedEmails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean),
    )

    const startLogin = async (): Promise<never> => {
      const state = randomUrlSafe(24)
      const codeVerifier = randomUrlSafe(32)
      const codeChallenge = await sha256Base64Url(codeVerifier)
      const returnTo = sanitizeReturnTo(`${event.url.pathname}${event.url.search}`)
      const now = Math.floor(Date.now() / 1000)

      const txCookie = await signToken(options.sessionSecret, 'oauth-client:tx:v1', {
        state,
        codeVerifier,
        returnTo,
        exp: now + TX_TTL_SEC,
      })
      event.cookies.set(TX_COOKIE_NAME, txCookie, {
        httpOnly: true,
        sameSite: 'lax',
        secure: !dev,
        path: callbackPath,
        maxAge: TX_TTL_SEC,
      })

      const redirectUri = `${event.url.origin}${callbackPath}`
      const authUrl = new URL(`${issuer}/oauth/authorize`)
      authUrl.searchParams.set('response_type', 'code')
      authUrl.searchParams.set('client_id', options.clientId)
      authUrl.searchParams.set('redirect_uri', redirectUri)
      authUrl.searchParams.set('scope', scopes)
      authUrl.searchParams.set('state', state)
      authUrl.searchParams.set('code_challenge', codeChallenge)
      authUrl.searchParams.set('code_challenge_method', 'S256')

      throw redirect(302, authUrl.toString())
    }

    if (event.url.pathname === callbackPath && event.request.method === 'GET') {
      const error = event.url.searchParams.get('error')
      if (error) {
        const desc = event.url.searchParams.get('error_description') || error
        return new Response(`Authentication failed: ${desc}`, { status: 403 })
      }

      const code = event.url.searchParams.get('code')?.trim()
      const state = event.url.searchParams.get('state')?.trim()
      const tx = await verifyToken<TxPayload>(
        options.sessionSecret,
        'oauth-client:tx:v1',
        event.cookies.get(TX_COOKIE_NAME),
      )
      event.cookies.delete(TX_COOKIE_NAME, { path: callbackPath })

      if (!code || !state || !tx || tx.state !== state) {
        return new Response('Invalid or expired authentication state.', { status: 400 })
      }

      const redirectUri = `${event.url.origin}${callbackPath}`
      const form = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: options.clientId,
        code_verifier: tx.codeVerifier,
      })
      if (options.clientSecret) {
        form.set('client_secret', options.clientSecret)
      }

      const tokenRes = await fetch(`${issuer}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: form.toString(),
      })
      if (!tokenRes.ok) {
        return new Response(`Token exchange failed (${tokenRes.status}).`, { status: 502 })
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string }
      if (!tokenJson.access_token) {
        return new Response('Missing access_token from identity provider.', { status: 502 })
      }

      const userRes = await fetch(`${issuer}/oauth/userinfo`, {
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          Accept: 'application/json',
        },
      })
      if (!userRes.ok) {
        return new Response(`UserInfo request failed (${userRes.status}).`, { status: 502 })
      }
      const profile = (await userRes.json()) as OAuthSessionUser
      if (!profile.sub) {
        return new Response('Invalid userinfo payload.', { status: 502 })
      }
      if (
        allowedEmails.size > 0 &&
        (!profile.email || !allowedEmails.has(profile.email.toLowerCase()))
      ) {
        return new Response('Account is not authorized.', { status: 403 })
      }

      const now = Math.floor(Date.now() / 1000)
      const sessionCookie = await signToken(options.sessionSecret, 'oauth-client:session:v1', {
        user: {
          sub: profile.sub,
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
        },
        exp: now + sessionTtlSec,
      })

      event.cookies.set(cookieName, sessionCookie, {
        httpOnly: true,
        sameSite: 'lax',
        secure: !dev,
        path: '/',
        maxAge: sessionTtlSec,
      })

      throw redirect(302, sanitizeReturnTo(tx.returnTo))
    }

    if (protectRoutes && event.route.id !== null) {
      const session = await verifyToken<SessionPayload>(
        options.sessionSecret,
        'oauth-client:session:v1',
        event.cookies.get(cookieName),
      )
      if (!session?.user) {
        const accept = event.request.headers.get('accept') || ''
        const isNavigation =
          event.request.method === 'GET' &&
          (accept.includes('text/html') || accept === '*/*' || accept === '')
        if (!isNavigation) {
          return new Response(JSON.stringify({ error: 'unauthorized' }), {
            status: 401,
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          })
        }
        return startLogin()
      }
    }

    return resolve(event)
  }
}
