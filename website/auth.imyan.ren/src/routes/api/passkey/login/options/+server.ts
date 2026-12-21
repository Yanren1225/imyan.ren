import { json } from '@sveltejs/kit'
import { generateAuthenticationOptions } from '@simplewebauthn/server'
import type { RequestHandler } from './$types'
import {
  NO_STORE_HEADERS,
  getDb,
  getWebAuthnConfig,
  setChallengeCookie,
} from '$lib/server/passkey'

export const POST: RequestHandler = async (event) => {
  const db = getDb(event.platform)
  if (!db) {
    return json(
      { error: 'Passkey login is not configured yet (missing D1 binding DB).' },
      { status: 503, headers: NO_STORE_HEADERS },
    )
  }

  const { rpID } = getWebAuthnConfig(event.url)

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'preferred',
  })

  await setChallengeCookie(event.cookies, 'auth', options.challenge)

  return json(options, { headers: NO_STORE_HEADERS })
}
