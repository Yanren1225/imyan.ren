import { json } from '@sveltejs/kit'
import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server'
import type { RequestHandler } from './$types'
import { isEmailAllowed } from '$lib/server/auth-helpers'
import { recordLoginEvent } from '$lib/server/login-logs'
import {
  NO_STORE_HEADERS,
  base64UrlDecode,
  consumeChallengeCookie,
  createLoginTicket,
  getDb,
  getPasskeyById,
  getWebAuthnConfig,
  parseTransports,
  updatePasskeyAfterLogin,
} from '$lib/server/passkey'

export const POST: RequestHandler = async (event) => {
  const db = getDb(event.platform)
  if (!db) {
    return json(
      { error: 'Passkey login is not configured yet (missing D1 binding DB).' },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const challengeData = await consumeChallengeCookie(event.cookies, 'auth')
  if (!challengeData) {
    return json(
      { error: 'Authentication challenge expired or invalid. Please try again.' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  let body: { response?: AuthenticationResponseJSON }
  try {
    body = await event.request.json()
  } catch {
    return json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const authResponse = body?.response
  if (!authResponse || typeof authResponse !== 'object' || typeof authResponse.id !== 'string') {
    return json({ error: 'Missing assertion response.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const passkey = await getPasskeyById(db, authResponse.id)
  if (!passkey) {
    return json(
      { error: 'Passkey not recognized. It may have been removed.' },
      { status: 401, headers: NO_STORE_HEADERS },
    )
  }

  if (!isEmailAllowed(passkey.email)) {
    return json(
      { error: 'Account is not on the authorized list.' },
      { status: 403, headers: NO_STORE_HEADERS },
    )
  }

  const { rpID, origin } = getWebAuthnConfig(event.url)

  let verification
  try {
    verification = await verifyAuthenticationResponse({
      response: authResponse,
      expectedChallenge: challengeData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
      credential: {
        id: passkey.id,
        publicKey: base64UrlDecode(passkey.public_key),
        counter: passkey.counter,
        transports: parseTransports(passkey.transports),
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Passkey verification failed.'
    return json({ error: message }, { status: 401, headers: NO_STORE_HEADERS })
  }

  if (!verification.verified) {
    return json({ error: 'Passkey verification failed.' }, { status: 401, headers: NO_STORE_HEADERS })
  }

  const { newCounter, credentialDeviceType, credentialBackedUp } = verification.authenticationInfo
  await updatePasskeyAfterLogin(db, passkey.id, newCounter, credentialDeviceType, credentialBackedUp)
  await recordLoginEvent(db, event.request, {
    email: passkey.email,
    method: 'passkey',
    passkeyLabel: passkey.label,
  })

  const ticket = await createLoginTicket(db, {
    email: passkey.email,
    user_name: passkey.user_name,
    user_picture: passkey.user_picture,
  })

  return json({ ticket }, { headers: NO_STORE_HEADERS })
}
