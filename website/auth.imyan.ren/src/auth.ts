import { createAuth } from '@yanren/auth'
import Credentials from '@auth/sveltekit/providers/credentials'
import GitHub from '@auth/sveltekit/providers/github'
import Google from '@auth/sveltekit/providers/google'
import { env } from '$env/dynamic/private'
import { dev } from '$app/environment'
import { getAllowedEmails, isEmailAllowed, normalizeEmail, sanitizeCallbackUrl } from '$lib/server/auth-helpers'
import { recordLoginEvent } from '$lib/server/login-logs'
import { consumeLoginTicket, getDb } from '$lib/server/passkey'

const requiredEnv = [
  'AUTH_SECRET',
  'GITHUB_ID',
  'GITHUB_SECRET',
  'GOOGLE_ID',
  'GOOGLE_SECRET',
] as const

export const { handle, signIn, signOut } = createAuth((event) => {
  const missingEnv = requiredEnv.filter((key) => !env[key])

  if (missingEnv.length > 0) {
    throw new Error(`Auth environment variables are not configured. Missing: ${missingEnv.join(', ')}`)
  }

  const requireEnv = (key: (typeof requiredEnv)[number]) => env[key] as string
  const allowedEmails = getAllowedEmails()

  return {
    secret: requireEnv('AUTH_SECRET'),
    cookieDomain: env.COOKIE_DOMAIN,
    dev,
    providers: [
      GitHub({ clientId: requireEnv('GITHUB_ID'), clientSecret: requireEnv('GITHUB_SECRET') }),
      Google({ clientId: requireEnv('GOOGLE_ID'), clientSecret: requireEnv('GOOGLE_SECRET') }),
      Credentials({
        id: 'credentials',
        name: 'Passkey',
        credentials: {
          ticket: { type: 'text' },
        },
        async authorize(credentials) {
          const ticket = typeof credentials?.ticket === 'string' ? credentials.ticket.trim() : ''
          if (!ticket) return null

          const db = getDb(event.platform)
          if (!db) return null

          const user = await consumeLoginTicket(db, ticket)
          if (!user || !isEmailAllowed(user.email, allowedEmails)) {
            return null
          }

          return {
            id: user.email,
            email: user.email,
            name: user.user_name || user.email,
            image: user.user_picture || undefined,
          }
        },
      }),
    ],
    callbacks: {
      async signIn({
        user,
        account,
      }: {
        user: { email?: string | null }
        account?: { provider?: string } | null
      }) {
        if (allowedEmails.size > 0 && !isEmailAllowed(user?.email, allowedEmails)) {
          return false
        }

        const provider = account?.provider
        const email = normalizeEmail(user?.email)
        if (email && (provider === 'github' || provider === 'google')) {
          await recordLoginEvent(getDb(event.platform), event.request, {
            email,
            method: provider,
          })
        }

        return true
      },
      async redirect({ url, baseUrl }: { url: string; baseUrl: string }) {
        return sanitizeCallbackUrl(url, baseUrl)
      },
    },
    pages: {
      signIn: '/',
      error: '/error',
    },
  }
})
