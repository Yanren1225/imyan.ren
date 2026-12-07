import { redirect } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import type { RequestHandler } from './$types'
import { findOAuthClient } from '$lib/server/oauth'

export const GET: RequestHandler = ({ cookies, url }) => {
  const cookieNames = ['yanren.session-token', '__Secure-authjs.session-token', 'authjs.session-token']
  for (const name of cookieNames) {
    cookies.delete(name, { path: '/' })
    if (env.COOKIE_DOMAIN) {
      cookies.delete(name, { path: '/', domain: env.COOKIE_DOMAIN })
    }
  }

  const clientId = url.searchParams.get('client_id')?.trim() || ''
  const postLogout = url.searchParams.get('post_logout_redirect_uri')?.trim() || ''
  if (clientId && postLogout) {
    const client = findOAuthClient(clientId)
    if (client) {
      try {
        const target = new URL(postLogout)
        const allowedOrigins = new Set(
          client.redirect_uris.map((u) => {
            try {
              return new URL(u).origin
            } catch {
              return ''
            }
          }),
        )
        if (allowedOrigins.has(target.origin)) {
          throw redirect(302, target.toString())
        }
      } catch (err) {
        if (err && typeof err === 'object' && 'status' in err) throw err
      }
    }
  }

  throw redirect(302, '/')
}
