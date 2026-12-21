import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { isEmailAllowed, normalizeEmail } from '$lib/server/auth-helpers'
import {
  NO_STORE_HEADERS,
  getDb,
  listPasskeysByEmail,
  toPublicPasskey,
} from '$lib/server/passkey'

export const GET: RequestHandler = async (event) => {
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

  const rows = await listPasskeysByEmail(db, email)
  return json({ passkeys: rows.map(toPublicPasskey) }, { headers: NO_STORE_HEADERS })
}
