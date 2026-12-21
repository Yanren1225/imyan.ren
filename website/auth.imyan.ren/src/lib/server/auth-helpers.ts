import { dev } from '$app/environment'
import { env } from '$env/dynamic/private'

export function getAllowedEmails(): Set<string> {
  return new Set(
    (env.ALLOWED_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

export function isEmailAllowed(email: unknown, allowedEmails = getAllowedEmails()): boolean {
  const normalized = normalizeEmail(email)
  if (!normalized) return false
  if (allowedEmails.size === 0) return true
  return allowedEmails.has(normalized)
}

function isAllowedRedirectHost(hostname: string): boolean {
  const cookieDomain = env.COOKIE_DOMAIN?.replace(/^\./, '')
  if (!cookieDomain) return false
  return hostname === cookieDomain || hostname.endsWith(`.${cookieDomain}`)
}

export function sanitizeCallbackUrl(url: string, baseUrl: string): string {
  if (url.startsWith('/') && !url.startsWith('//')) return `${baseUrl}${url}`

  try {
    const targetUrl = new URL(url)
    const isAllowedProtocol =
      targetUrl.protocol === 'https:' || (dev && targetUrl.protocol === 'http:')
    if (!isAllowedProtocol) return baseUrl
    if (targetUrl.origin === baseUrl || isAllowedRedirectHost(targetUrl.hostname)) {
      return url
    }
  } catch {
    return baseUrl
  }

  return baseUrl
}
