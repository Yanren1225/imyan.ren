import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { isEmailAllowed, normalizeEmail } from '$lib/server/auth-helpers'
import { listLoginLogs, type PublicLoginLog } from '$lib/server/login-logs'
import {
  getDb,
  getWebAuthnConfig,
  listPasskeysByEmail,
  toPublicPasskey,
  type PublicPasskey,
} from '$lib/server/passkey'

const QUICK_SITES = [
  { name: 'imyan.ren', url: 'https://imyan.ren', desc: 'Main Site' },
  { name: 'r2.imyan.ren', url: 'https://r2.imyan.ren', desc: 'Object Storage' },
  { name: 'note.imyan.ren', url: 'https://note.imyan.ren', desc: 'Notes' },
  { name: 'pay.imyan.ren', url: 'https://pay.imyan.ren', desc: 'Sponsor / Pay' },
] as const

export const load: PageServerLoad = async (event) => {
  const session = await event.locals.auth()
  const email = normalizeEmail(session?.user?.email)

  if (!email) {
    throw redirect(303, '/?callbackUrl=/account')
  }

  if (!isEmailAllowed(email)) {
    throw redirect(303, '/error')
  }

  const db = getDb(event.platform)
  const { rpID } = getWebAuthnConfig(event.url)

  let passkeys: PublicPasskey[] = []
  let loginLogs: PublicLoginLog[] = []
  if (db) {
    const rows = await listPasskeysByEmail(db, email)
    passkeys = rows.map(toPublicPasskey)
    try {
      loginLogs = await listLoginLogs(db, email, 20)
    } catch {
      loginLogs = []
    }
  }

  return {
    user: {
      name: session?.user?.name || email,
      email,
      image: session?.user?.image || null,
    },
    passkeys,
    loginLogs,
    dbConfigured: Boolean(db),
    rpID,
    sites: QUICK_SITES,
  }
}
