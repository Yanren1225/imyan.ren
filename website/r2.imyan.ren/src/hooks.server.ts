import { createOAuthClientHandle } from '@yanren/auth/oauth-client'
import { env } from '$env/dynamic/private'
import { dev } from '$app/environment'
import type { Handle } from '@sveltejs/kit'

export const handle: Handle = createOAuthClientHandle(() => {
  const sessionSecret = env.SESSION_SECRET || env.AUTH_SECRET

  if (!sessionSecret || !env.OAUTH_CLIENT_ID) {
    throw new Error(
      'OAuth environment variables are not configured. Required: OAUTH_CLIENT_ID and SESSION_SECRET',
    )
  }

  const allowedEmails = env.ALLOWED_EMAILS
    ? env.ALLOWED_EMAILS.split(',').map((email) => email.trim()).filter(Boolean)
    : []

  return {
    issuer: env.OAUTH_ISSUER || 'https://auth.imyan.ren',
    clientId: env.OAUTH_CLIENT_ID,
    clientSecret: env.OAUTH_CLIENT_SECRET || undefined,
    sessionSecret,
    allowedEmails,
    dev,
  }
})
