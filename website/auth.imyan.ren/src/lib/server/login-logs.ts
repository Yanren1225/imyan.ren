import { normalizeEmail } from './auth-helpers'

export interface LoginLogRow {
  id: number
  email: string
  method: string
  passkey_label: string | null
  target: string | null
  ip: string | null
  country: string | null
  user_agent: string | null
  created_at: number
}

export interface PublicLoginLog {
  id: number
  method: string
  passkeyLabel: string | null
  target: string | null
  ip: string | null
  country: string | null
  device: string
  createdAt: number
}

const MAX_LOGS_PER_USER = 100
const MAX_UA_LEN = 256
const MAX_IP_LEN = 64

function extractClientIp(request: Request): string | null {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp.slice(0, MAX_IP_LEN)

  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded.slice(0, MAX_IP_LEN)

  return null
}

function extractCountry(request: Request): string | null {
  const raw = request.headers.get('cf-ipcountry')?.trim().toUpperCase()
  if (!raw || raw === 'XX' || raw === 'T1') return null
  return raw.slice(0, 8)
}

export function summarizeUserAgent(ua: string | null): string {
  if (!ua) return 'unknown'

  let browser = 'Browser'
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera'
  else if (/Chrome\/|CriOS\//i.test(ua)) browser = 'Chrome'
  else if (/Firefox\/|FxiOS\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua)) browser = 'Safari'

  let os = ''
  if (/iPhone/i.test(ua)) os = 'iPhone'
  else if (/iPad/i.test(ua)) os = 'iPad'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Linux/i.test(ua)) os = 'Linux'

  return os ? `${browser} / ${os}` : browser
}

export async function recordLoginEvent(
  db: D1Database | null,
  request: Request,
  input: {
    email: string
    method: string
    passkeyLabel?: string | null
    target?: string | null
  },
): Promise<void> {
  if (!db) return
  const email = normalizeEmail(input.email)
  if (!email) return

  const now = Math.floor(Date.now() / 1000)
  const ip = extractClientIp(request)
  const country = extractCountry(request)
  const rawUa = request.headers.get('user-agent')?.trim()
  const userAgent = rawUa ? rawUa.slice(0, MAX_UA_LEN) : null
  const method = input.method.trim().toLowerCase() || 'unknown'
  const passkeyLabel = input.passkeyLabel?.trim() || null
  const target = input.target?.trim() || null

  try {
    await db
      .prepare(
        `INSERT INTO login_logs (email, method, passkey_label, target, ip, country, user_agent, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(email, method, passkeyLabel, target, ip, country, userAgent, now)
      .run()

    // Keep only the latest entries per user so D1 usage stays minimal.
    await db
      .prepare(
        `DELETE FROM login_logs
         WHERE email = ? AND id NOT IN (
           SELECT id FROM login_logs WHERE email = ? ORDER BY created_at DESC, id DESC LIMIT ?
         )`,
      )
      .bind(email, email, MAX_LOGS_PER_USER)
      .run()
  } catch (err) {
    console.error('Failed to record login event:', err)
  }
}

export async function listLoginLogs(
  db: D1Database,
  email: string,
  limit = 20,
): Promise<PublicLoginLog[]> {
  const safeLimit = Math.max(1, Math.min(limit, MAX_LOGS_PER_USER))
  const res = await db
    .prepare(
      `SELECT id, email, method, passkey_label, target, ip, country, user_agent, created_at
       FROM login_logs
       WHERE email = ?
       ORDER BY created_at DESC, id DESC
       LIMIT ?`,
    )
    .bind(normalizeEmail(email), safeLimit)
    .all<LoginLogRow>()

  return (res.results ?? []).map((row) => ({
    id: row.id,
    method: row.method,
    passkeyLabel: row.passkey_label,
    target: row.target,
    ip: row.ip,
    country: row.country,
    device: summarizeUserAgent(row.user_agent),
    createdAt: row.created_at,
  }))
}
