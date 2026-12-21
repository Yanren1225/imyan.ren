import { json } from '@sveltejs/kit'
import {
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server'
import type { RequestHandler } from './$types'
import { isEmailAllowed, normalizeEmail } from '$lib/server/auth-helpers'
import {
  NO_STORE_HEADERS,
  consumeChallengeCookie,
  getDb,
  getPasskeyById,
  getWebAuthnConfig,
  insertPasskey,
  sanitizePasskeyLabel,
  toPublicPasskey,
} from '$lib/server/passkey'

export const POST: RequestHandler = async (event) => {
  const session = await event.locals.auth()
  const email = normalizeEmail(session?.user?.email)
  if (!email) {
    return json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS })
  }
  if (!isEmailAllowed(email)) {
    return json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS })
  }

  const db = getDb(event.platform)
  if (!db) {
    return json(
      { error: 'Passkey database (D1 binding DB) is not configured.' },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const challengeData = await consumeChallengeCookie(event.cookies, 'reg')
  if (!challengeData || challengeData.email !== email) {
    return json(
      { error: 'Registration challenge expired or invalid. Please try again.' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  let body: { response?: RegistrationResponseJSON; label?: unknown }
  try {
    body = await event.request.json()
  } catch {
    return json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  if (!body?.response || typeof body.response !== 'object') {
    return json({ error: 'Missing attestation response.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const { rpID, origin } = getWebAuthnConfig(event.url)

  let verification
  try {
    verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: challengeData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Passkey verification failed.'
    return json({ error: message }, { status: 400, headers: NO_STORE_HEADERS })
  }

  if (!verification.verified || !verification.registrationInfo) {
    return json({ error: 'Passkey verification failed.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo

  const duplicate = await getPasskeyById(db, credential.id)
  if (duplicate) {
    return json(
      { error: 'This passkey is already registered.' },
      { status: 409, headers: NO_STORE_HEADERS },
    )
  }

  const created = await insertPasskey(db, {
    id: credential.id,
    email,
    userName: session?.user?.name ?? null,
    userPicture: session?.user?.image ?? null,
    label: sanitizePasskeyLabel(body.label),
    publicKey: credential.publicKey,
    counter: credential.counter,
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    transports: body.response.response?.transports ?? credential.transports,
  })

  return json(
    { passkey: toPublicPasskey(created) },
    { status: 201, headers: NO_STORE_HEADERS },
  )
}
