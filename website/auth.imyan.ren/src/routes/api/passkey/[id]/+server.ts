import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { isEmailAllowed, normalizeEmail } from '$lib/server/auth-helpers'
import {
  NO_STORE_HEADERS,
  deletePasskey,
  getDb,
  renamePasskey,
  sanitizePasskeyLabel,
} from '$lib/server/passkey'

export const PATCH: RequestHandler = async (event) => {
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

  let body: { label?: unknown }
  try {
    body = await event.request.json()
  } catch {
    return json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const label = sanitizePasskeyLabel(body?.label)
  const updated = await renamePasskey(db, event.params.id, email, label)
  if (!updated) {
    return json({ error: 'Passkey not found.' }, { status: 404, headers: NO_STORE_HEADERS })
  }

  return json({ id: event.params.id, label }, { headers: NO_STORE_HEADERS })
}

export const DELETE: RequestHandler = async (event) => {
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

  const deleted = await deletePasskey(db, event.params.id, email)
  if (!deleted) {
    return json({ error: 'Passkey not found.' }, { status: 404, headers: NO_STORE_HEADERS })
  }

  return json({ deleted: true, id: event.params.id }, { headers: NO_STORE_HEADERS })
}
