import { SvelteKitAuth, type SvelteKitAuthConfig } from '@auth/sveltekit'
import { redirect, type RequestEvent } from '@sveltejs/kit'

export interface AuthOptions {
  secret: string
  cookieDomain?: string
  dev?: boolean
  providers?: SvelteKitAuthConfig['providers']
  callbacks?: SvelteKitAuthConfig['callbacks']
  pages?: SvelteKitAuthConfig['pages']
}

export function createAuth(
  options: AuthOptions | ((event: RequestEvent) => AuthOptions | Promise<AuthOptions>),
) {
  return SvelteKitAuth(async (event) => {
    const {
      secret,
      cookieDomain,
      dev = false,
      providers = [],
      callbacks = {},
      pages = {},
    } = typeof options === 'function' ? await options(event) : options

    return {
      providers,
      secret,
      trustHost: true,
      pages,
      callbacks,
      cookies: {
        sessionToken: {
          name: `yanren.session-token`,
          options: {
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            secure: !dev,
            domain: !dev && cookieDomain ? cookieDomain : undefined,
          },
        },
      },
    }
  })
}

export async function requireAuth(event: RequestEvent) {
  const session = await event.locals.auth()
  if (!session?.user) {
    throw redirect(303, `https://auth.imyan.ren/?callbackUrl=${encodeURIComponent(event.url.href)}`)
  }
  return { session }
}

export {
  clearOAuthSession,
  createOAuthClientHandle,
  type OAuthClientOptions,
  type OAuthSessionUser,
} from './oauth-client'
