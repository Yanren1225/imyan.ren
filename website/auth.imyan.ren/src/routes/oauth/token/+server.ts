import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import {
  findOAuthClient,
  issueAccessToken,
  sha256Base64Url,
  timingSafeEqualStr,
  verifyAuthorizationCode,
} from '$lib/server/oauth'

function parseBasicAuth(header: string | null): { clientId: string; clientSecret: string } | null {
  if (!header?.startsWith('Basic ')) return null
  try {
    const decoded = atob(header.slice(6).trim())
    const idx = decoded.indexOf(':')
    if (idx === -1) return null
    return {
      clientId: decodeURIComponent(decoded.slice(0, idx)),
      clientSecret: decodeURIComponent(decoded.slice(idx + 1)),
    }
  } catch {
    return null
  }
}

export const POST: RequestHandler = async ({ request }) => {
  const noStore = { 'Cache-Control': 'no-store', Pragma: 'no-cache' }
  const ct = (request.headers.get('content-type') || '').toLowerCase()
  let params: Record<string, string> = {}

  if (ct.includes('application/json')) {
    try {
      const body = (await request.json()) as Record<string, unknown>
      for (const [k, v] of Object.entries(body || {})) {
        if (typeof v === 'string') params[k] = v
      }
    } catch {
      return json({ error: 'invalid_request' }, { status: 400, headers: noStore })
    }
  } else {
    const form = new URLSearchParams(await request.text())
    for (const [k, v] of form.entries()) {
      params[k] = v
    }
  }

  const basic = parseBasicAuth(request.headers.get('authorization'))
  if (basic && params.client_secret) {
    return json(
      {
        error: 'invalid_request',
        error_description: 'Multiple client authentication methods are not allowed',
      },
      { status: 400, headers: noStore },
    )
  }
  if (basic && params.client_id && basic.clientId !== params.client_id) {
    return json(
      { error: 'invalid_request', error_description: 'Conflicting client_id' },
      { status: 400, headers: noStore },
    )
  }

  const clientId = basic?.clientId || params.client_id || ''
  const clientSecret = basic?.clientSecret || params.client_secret || ''
  const grantType = params.grant_type || ''
  const code = params.code || ''
  const redirectUri = params.redirect_uri || ''
  const codeVerifier = params.code_verifier || ''

  if (grantType !== 'authorization_code') {
    return json({ error: 'unsupported_grant_type' }, { status: 400, headers: noStore })
  }

  const client = findOAuthClient(clientId)
  if (!client) {
    return json({ error: 'invalid_client' }, { status: 401, headers: noStore })
  }

  if (client.client_secret) {
    if (!clientSecret || !timingSafeEqualStr(clientSecret, client.client_secret)) {
      return json({ error: 'invalid_client' }, { status: 401, headers: noStore })
    }
  }

  const payload = await verifyAuthorizationCode(code)
  if (
    !payload ||
    payload.client_id !== client.client_id ||
    payload.redirect_uri !== redirectUri
  ) {
    return json({ error: 'invalid_grant' }, { status: 400, headers: noStore })
  }

  if (payload.code_challenge) {
    if (!codeVerifier) {
      return json(
        { error: 'invalid_grant', error_description: 'Missing code_verifier' },
        { status: 400, headers: noStore },
      )
    }
    const computed = await sha256Base64Url(codeVerifier)
    if (!timingSafeEqualStr(computed, payload.code_challenge)) {
      return json(
        { error: 'invalid_grant', error_description: 'PKCE verification failed' },
        { status: 400, headers: noStore },
      )
    }
  }

  const issued = await issueAccessToken({
    aud: client.client_id,
    scope: payload.scope,
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
    picture: payload.picture,
  })

  return json(
    {
      access_token: issued.access_token,
      token_type: 'Bearer',
      expires_in: issued.expires_in,
      scope: payload.scope,
    },
    { status: 200, headers: noStore },
  )
}
