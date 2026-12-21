import { json, redirect } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import {
  findOAuthClient,
  isAllowedRedirectUri,
  issueAuthorizationCode,
  parseAndValidateScope,
} from '$lib/server/oauth'
import { recordLoginEvent } from '$lib/server/login-logs'
import { getDb } from '$lib/server/passkey'

export const GET: RequestHandler = async (event) => {
  const { url } = event
  const clientId = url.searchParams.get('client_id')?.trim() || ''
  const redirectUri = url.searchParams.get('redirect_uri')?.trim() || ''
  const responseType = url.searchParams.get('response_type')?.trim() || ''
  const state = url.searchParams.get('state') || ''
  const rawScope = url.searchParams.get('scope')
  const codeChallenge = url.searchParams.get('code_challenge')?.trim() || undefined
  const codeChallengeMethod = url.searchParams.get('code_challenge_method')?.trim() || undefined

  const client = findOAuthClient(clientId)
  if (!client) {
    return json({ error: 'invalid_client', error_description: 'Unknown client_id' }, { status: 400 })
  }
  if (!redirectUri || !isAllowedRedirectUri(client, redirectUri)) {
    return json(
      { error: 'invalid_request', error_description: 'Invalid or unregistered redirect_uri' },
      { status: 400 },
    )
  }

  const redirectError = (error: string, description: string): never => {
    const target = new URL(redirectUri)
    target.searchParams.set('error', error)
    target.searchParams.set('error_description', description)
    if (state) target.searchParams.set('state', state)
    throw redirect(302, target.toString())
  }

  if (responseType !== 'code') {
    return redirectError('unsupported_response_type', 'Only response_type=code is supported')
  }

  const scope = parseAndValidateScope(rawScope)
  if (scope === null) {
    return redirectError('invalid_scope', 'Requested scope is not supported')
  }

  if (codeChallenge && codeChallengeMethod !== 'S256') {
    return redirectError('invalid_request', 'Only code_challenge_method=S256 is supported')
  }

  if (!client.client_secret && !codeChallenge) {
    return redirectError('invalid_request', 'PKCE code_challenge (S256) is required for public clients')
  }

  const session = await event.locals.auth()
  if (!session?.user) {
    throw redirect(303, `/?callbackUrl=${encodeURIComponent(url.href)}`)
  }

  const sub = session.user.email || session.user.id
  if (!sub) {
    return redirectError('access_denied', 'Missing stable user identifier')
  }
  const code = await issueAuthorizationCode({
    client_id: client.client_id,
    redirect_uri: redirectUri,
    code_challenge: codeChallenge,
    code_challenge_method: codeChallengeMethod,
    scope,
    sub,
    email: session.user.email ?? undefined,
    name: session.user.name ?? undefined,
    picture: session.user.image ?? undefined,
  })

  await recordLoginEvent(getDb(event.platform), event.request, {
    email: session.user.email || sub,
    method: 'oauth',
    target: client.name?.trim() || client.client_id,
  })

  const target = new URL(redirectUri)
  target.searchParams.set('code', code)
  if (state) target.searchParams.set('state', state)
  throw redirect(302, target.toString())
}
