import { createAuth } from '@yanren/auth'
import GitHub from '@auth/sveltekit/providers/github'
import Google from '@auth/sveltekit/providers/google'
import { env } from '$env/dynamic/private'
import { dev } from '$app/environment'

const requiredEnv = [
  'AUTH_SECRET',
  'GITHUB_ID',
  'GITHUB_SECRET',
  'GOOGLE_ID',
  'GOOGLE_SECRET',
] as const

export const { handle, signIn, signOut } = createAuth(() => {
  const missingEnv = requiredEnv.filter((key) => !env[key])

  if (missingEnv.length > 0) {
    throw new Error(`Auth environment variables are not configured. Missing: ${missingEnv.join(', ')}`)
  }

  const requireEnv = (key: (typeof requiredEnv)[number]) => env[key] as string

  const allowedEmails = new Set(
    (env.ALLOWED_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )

  const isAllowedRedirectHost = (hostname: string) => {
    const cookieDomain = env.COOKIE_DOMAIN?.replace(/^\./, '')

    if (!cookieDomain) return false

    return hostname === cookieDomain || hostname.endsWith(`.${cookieDomain}`)
  }

  return {
    secret: requireEnv('AUTH_SECRET'),
    cookieDomain: env.COOKIE_DOMAIN,
    dev,
    providers: [
      GitHub({ clientId: requireEnv('GITHUB_ID'), clientSecret: requireEnv('GITHUB_SECRET') }),
      Google({ clientId: requireEnv('GOOGLE_ID'), clientSecret: requireEnv('GOOGLE_SECRET') }),
    ],
    callbacks: {
      async signIn({ user }: { user: { email?: string | null } }) {
        if (allowedEmails.size > 0) {
          const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : ''
          if (!email || !allowedEmails.has(email)) {
            return false
          }
        }
        return true
      },
      async redirect({ url, baseUrl }: { url: string; baseUrl: string }) {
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
      },
    },
    pages: {
      signIn: '/',
      error: '/error',
    },
  }
})
