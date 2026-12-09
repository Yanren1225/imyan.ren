import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { verifyAccessToken } from '$lib/server/oauth'

export const GET: RequestHandler = async ({ request }) => {
  const noStore = { 'Cache-Control': 'no-store' }
  const auth = request.headers.get('authorization') || ''
  if (!auth.startsWith('Bearer ')) {
    return json({ error: 'invalid_token' }, { status: 401, headers: noStore })
  }

  const payload = await verifyAccessToken(auth.slice(7).trim())
  if (!payload) {
    return json({ error: 'invalid_token' }, { status: 401, headers: noStore })
  }

  const scopes = new Set(payload.scope.split(/\s+/).filter(Boolean))
  const userInfo: Record<string, unknown> = {
    sub: payload.sub,
  }

  if (scopes.has('email')) {
    userInfo.email = payload.email
    userInfo.email_verified = Boolean(payload.email)
  }

  if (scopes.has('profile')) {
    userInfo.name = payload.name
    userInfo.picture = payload.picture
  }

  return json(userInfo, { status: 200, headers: noStore })
}
