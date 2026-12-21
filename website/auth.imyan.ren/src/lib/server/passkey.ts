import { dev } from '$app/environment'
import { env } from '$env/dynamic/private'
import type { Cookies } from '@sveltejs/kit'
import type { CredentialDeviceType } from '@simplewebauthn/server'
import { normalizeEmail } from './auth-helpers'

export interface PasskeyRow {
  id: string
  email: string
  user_name: string | null
  user_picture: string | null
  label: string
  public_key: string
  counter: number
  device_type: CredentialDeviceType
  backed_up: number
  transports: string | null
  created_at: number
  last_used_at: number | null
}

export interface PublicPasskey {
  id: string
  label: string
  deviceType: CredentialDeviceType
  backedUp: boolean
  transports: string[]
  createdAt: number
  lastUsedAt: number | null
}

export interface LoginTicketUser {
  email: string
  user_name: string | null
  user_picture: string | null
}

interface ChallengePayload {
  challenge: string
  purpose: 'reg' | 'auth'
  email?: string
  exp: number
}

const TX_COOKIE_NAME = 'yanren.passkey-tx'
const TX_COOKIE_PATH = '/api/passkey'
const TX_TTL_SEC = 300
const TICKET_TTL_SEC = 30
const MAX_LABEL_LEN = 64

export const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const

export function getDb(platform: App.Platform | undefined): D1Database | null {
  return platform?.env?.DB ?? null
}

export function getWebAuthnConfig(url: URL): {
  rpID: string
  rpName: string
  origin: string
} {
  const rpID = env.WEBAUTHN_RP_ID?.trim() || (dev ? url.hostname : 'auth.imyan.ren')
  const rpName = env.WEBAUTHN_RP_NAME?.trim() || 'Yanren Auth'
  const origin = env.WEBAUTHN_ORIGIN?.trim() || url.origin
  return { rpID, rpName, origin }
}

export function sanitizePasskeyLabel(raw: unknown): string {
  if (typeof raw !== 'string') return 'Passkey'
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL_LEN)
  return cleaned || 'Passkey'
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function base64UrlDecode(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4)
  const binary = atob(padded)
  const buffer = new ArrayBuffer(binary.length)
  const out = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function randomUrlSafe(byteLength = 32): string {
  const buf = new Uint8Array(byteLength)
  crypto.getRandomValues(buf)
  return base64UrlEncode(buf)
}

async function sha256Bytes(input: string): Promise<Uint8Array<ArrayBuffer>> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return new Uint8Array(digest)
}

async function sha256Base64Url(input: string): Promise<string> {
  return base64UrlEncode(await sha256Bytes(input))
}

export async function userIdFromEmail(email: string): Promise<Uint8Array<ArrayBuffer>> {
  return sha256Bytes(`auth.imyan.ren:webauthn-user:${normalizeEmail(email)}`)
}

async function importHmacKey(purpose: string): Promise<CryptoKey> {
  const secret = env.AUTH_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured')
  }
  const keyMaterial = await sha256Bytes(`${purpose}:${secret}`)
  return crypto.subtle.importKey('raw', keyMaterial, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

async function signChallengePayload(payload: ChallengePayload): Promise<string> {
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await importHmacKey(`auth.imyan.ren:passkey-${payload.purpose}:v1`)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded))
  return `${encoded}.${base64UrlEncode(new Uint8Array(sig))}`
}

async function verifyChallengeToken(
  purpose: 'reg' | 'auth',
  token: string | undefined,
): Promise<ChallengePayload | null> {
  if (!token) return null
  const dot = token.indexOf('.')
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null
  const encoded = token.slice(0, dot)
  const sigPart = token.slice(dot + 1)
  if (!encoded || !sigPart) return null

  try {
    const key = await importHmacKey(`auth.imyan.ren:passkey-${purpose}:v1`)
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

    const decoded = JSON.parse(new TextDecoder().decode(base64UrlDecode(encoded))) as ChallengePayload
    if (decoded.purpose !== purpose) return null
    if (typeof decoded.challenge !== 'string' || !decoded.challenge) return null
    if (typeof decoded.exp !== 'number' || decoded.exp <= Math.floor(Date.now() / 1000)) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export async function setChallengeCookie(
  cookies: Cookies,
  purpose: 'reg' | 'auth',
  challenge: string,
  email?: string,
): Promise<void> {
  const token = await signChallengePayload({
    challenge,
    purpose,
    email: email ? normalizeEmail(email) : undefined,
    exp: Math.floor(Date.now() / 1000) + TX_TTL_SEC,
  })
  cookies.set(TX_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: !dev,
    path: TX_COOKIE_PATH,
    maxAge: TX_TTL_SEC,
  })
}

export async function consumeChallengeCookie(
  cookies: Cookies,
  purpose: 'reg' | 'auth',
): Promise<ChallengePayload | null> {
  const token = cookies.get(TX_COOKIE_NAME)
  cookies.delete(TX_COOKIE_NAME, { path: TX_COOKIE_PATH })
  return verifyChallengeToken(purpose, token)
}

export function parseTransports(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
  } catch {
    return []
  }
}

export function toPublicPasskey(row: PasskeyRow): PublicPasskey {
  return {
    id: row.id,
    label: row.label,
    deviceType: row.device_type,
    backedUp: Boolean(row.backed_up),
    transports: parseTransports(row.transports),
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  }
}

export async function listPasskeysByEmail(db: D1Database, email: string): Promise<PasskeyRow[]> {
  const result = await db
    .prepare(
      `SELECT id, email, user_name, user_picture, label, public_key, counter,
              device_type, backed_up, transports, created_at, last_used_at
       FROM passkeys
       WHERE email = ?
       ORDER BY created_at DESC`,
    )
    .bind(normalizeEmail(email))
    .all<PasskeyRow>()
  return result.results ?? []
}

export async function getPasskeyById(db: D1Database, id: string): Promise<PasskeyRow | null> {
  return db
    .prepare(
      `SELECT id, email, user_name, user_picture, label, public_key, counter,
              device_type, backed_up, transports, created_at, last_used_at
       FROM passkeys
       WHERE id = ?`,
    )
    .bind(id)
    .first<PasskeyRow>()
}

export async function insertPasskey(
  db: D1Database,
  input: {
    id: string
    email: string
    userName?: string | null
    userPicture?: string | null
    label: string
    publicKey: Uint8Array
    counter: number
    deviceType: CredentialDeviceType
    backedUp: boolean
    transports?: string[]
  },
): Promise<PasskeyRow> {
  const now = Math.floor(Date.now() / 1000)
  const email = normalizeEmail(input.email)
  const transportsJson =
    input.transports && input.transports.length > 0 ? JSON.stringify(input.transports) : null
  const publicKeyB64 = base64UrlEncode(input.publicKey)

  await db
    .prepare(
      `INSERT INTO passkeys (
         id, email, user_name, user_picture, label, public_key, counter,
         device_type, backed_up, transports, created_at, last_used_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .bind(
      input.id,
      email,
      input.userName ?? null,
      input.userPicture ?? null,
      input.label,
      publicKeyB64,
      input.counter,
      input.deviceType,
      input.backedUp ? 1 : 0,
      transportsJson,
      now,
    )
    .run()

  return {
    id: input.id,
    email,
    user_name: input.userName ?? null,
    user_picture: input.userPicture ?? null,
    label: input.label,
    public_key: publicKeyB64,
    counter: input.counter,
    device_type: input.deviceType,
    backed_up: input.backedUp ? 1 : 0,
    transports: transportsJson,
    created_at: now,
    last_used_at: null,
  }
}

export async function updatePasskeyAfterLogin(
  db: D1Database,
  id: string,
  newCounter: number,
  deviceType: CredentialDeviceType,
  backedUp: boolean,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000)
  await db
    .prepare(
      `UPDATE passkeys
       SET counter = ?, device_type = ?, backed_up = ?, last_used_at = ?
       WHERE id = ?`,
    )
    .bind(newCounter, deviceType, backedUp ? 1 : 0, now, id)
    .run()
}

export async function renamePasskey(
  db: D1Database,
  id: string,
  email: string,
  label: string,
): Promise<boolean> {
  const res = await db
    .prepare(`UPDATE passkeys SET label = ? WHERE id = ? AND email = ?`)
    .bind(label, id, normalizeEmail(email))
    .run()
  return (res.meta?.changes ?? 0) > 0
}

export async function deletePasskey(db: D1Database, id: string, email: string): Promise<boolean> {
  const res = await db
    .prepare(`DELETE FROM passkeys WHERE id = ? AND email = ?`)
    .bind(id, normalizeEmail(email))
    .run()
  return (res.meta?.changes ?? 0) > 0
}

export async function createLoginTicket(
  db: D1Database,
  user: LoginTicketUser,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const ticket = randomUrlSafe(32)
  const tokenHash = await sha256Base64Url(ticket)

  // Opportunistically purge expired tickets.
  await db.prepare(`DELETE FROM passkey_login_tickets WHERE expires_at <= ?`).bind(now).run()

  await db
    .prepare(
      `INSERT INTO passkey_login_tickets (token_hash, email, user_name, user_picture, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(
      tokenHash,
      normalizeEmail(user.email),
      user.user_name ?? null,
      user.user_picture ?? null,
      now + TICKET_TTL_SEC,
    )
    .run()

  return ticket
}

export async function consumeLoginTicket(
  db: D1Database,
  ticket: string,
): Promise<LoginTicketUser | null> {
  if (!ticket || ticket.length > 256) return null
  const now = Math.floor(Date.now() / 1000)
  const tokenHash = await sha256Base64Url(ticket)

  return db
    .prepare(
      `DELETE FROM passkey_login_tickets
       WHERE token_hash = ? AND expires_at > ?
       RETURNING email, user_name, user_picture`,
    )
    .bind(tokenHash, now)
    .first<LoginTicketUser>()
}
