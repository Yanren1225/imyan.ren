import { dev } from '$app/environment'
import { env } from '$env/dynamic/private'
import type { RequestHandler } from './$types'
import { findOAuthClient } from '$lib/server/oauth'

export const GET: RequestHandler = ({ url }) => {
  let redirectTarget = '/'
  const clientId = url.searchParams.get('client_id')?.trim() || ''
  const postLogout = url.searchParams.get('post_logout_redirect_uri')?.trim() || ''
  if (clientId && postLogout) {
    const client = findOAuthClient(clientId)
    if (client) {
      try {
        const target = new URL(postLogout)
        const isAllowedProtocol =
          target.protocol === 'https:' ||
          (target.protocol === 'http:' &&
            (target.hostname === 'localhost' || target.hostname === '127.0.0.1'))
        const allowedOrigins = new Set(
          client.redirect_uris.map((u) => {
            try {
              return new URL(u).origin
            } catch {
              return ''
            }
          }),
        )
        if (isAllowedProtocol && allowedOrigins.has(target.origin)) {
          redirectTarget = target.toString()
        }
      } catch {
        // Ignore invalid post_logout_redirect_uri and fall back to '/'
      }
    }
  }

  const headers = new Headers({
    Location: redirectTarget,
    'Cache-Control': 'no-store',
  })

  const cookieNames = ['yanren.session-token', '__Secure-authjs.session-token', 'authjs.session-token']
  const cookieDomain = env.COOKIE_DOMAIN?.trim()
  for (const name of cookieNames) {
    const secureAttr = !dev || name.startsWith('__Secure-') ? '; Secure' : ''
    const baseAttrs = `Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; HttpOnly; SameSite=Lax${secureAttr}`

    headers.append('Set-Cookie', `${name}=; ${baseAttrs}`)
    if (cookieDomain) {
      headers.append('Set-Cookie', `${name}=; ${baseAttrs}; Domain=${cookieDomain}`)
    }
  }

  return new Response(null, { status: 302, headers })
}
