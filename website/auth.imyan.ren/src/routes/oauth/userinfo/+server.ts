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

  return json(
    {
      sub: payload.sub,
      email: payload.email,
      email_verified: Boolean(payload.email),
      name: payload.name,
      picture: payload.picture,
    },
    { status: 200, headers: noStore },
  )
}
