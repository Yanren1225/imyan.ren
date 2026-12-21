import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { sanitizeCallbackUrl } from '$lib/server/auth-helpers'
import { getDb } from '$lib/server/passkey'

export const load: PageServerLoad = async (event) => {
  const session = await event.locals.auth()
  const rawCallbackUrl = event.url.searchParams.get('callbackUrl')
  const safeCallbackUrl = rawCallbackUrl
    ? sanitizeCallbackUrl(rawCallbackUrl, event.url.origin)
    : null

  const hasExternalOrCustomTarget =
    safeCallbackUrl !== null &&
    safeCallbackUrl !== event.url.origin &&
    safeCallbackUrl !== `${event.url.origin}/`

  if (session?.user && !hasExternalOrCustomTarget) {
    throw redirect(303, '/account')
  }

  return {
    user: session?.user ?? null,
    callbackUrl: hasExternalOrCustomTarget ? safeCallbackUrl : '/account',
    passkeyAvailable: Boolean(getDb(event.platform)),
  }
}
