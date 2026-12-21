import { json } from '@sveltejs/kit'
import { generateRegistrationOptions } from '@simplewebauthn/server'
import type { RequestHandler } from './$types'
import { isEmailAllowed, normalizeEmail } from '$lib/server/auth-helpers'
import {
  NO_STORE_HEADERS,
  getDb,
  getWebAuthnConfig,
  listPasskeysByEmail,
  parseTransports,
  setChallengeCookie,
  userIdFromEmail,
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

  const existing = await listPasskeysByEmail(db, email)
  const { rpID, rpName } = getWebAuthnConfig(event.url)
  const userID = await userIdFromEmail(email)

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID,
    userName: email,
    userDisplayName: session?.user?.name?.trim() || email,
    attestationType: 'none',
    excludeCredentials: existing.map((item) => ({
      id: item.id,
      transports: parseTransports(item.transports),
    })),
    authenticatorSelection: {
      residentKey: 'required',
      userVerification: 'preferred',
    },
  })

  await setChallengeCookie(event.cookies, 'reg', options.challenge, email)

  return json(options, { headers: NO_STORE_HEADERS })
}
