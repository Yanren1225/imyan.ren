import type { Handle } from '@sveltejs/kit'
import { sequence } from '@sveltejs/kit/hooks'
import { handle as authHandle } from './auth'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const csrfGuard: Handle = async ({ event, resolve }) => {
  if (
    MUTATING_METHODS.has(event.request.method.toUpperCase()) &&
    event.url.pathname !== '/oauth/token'
  ) {
    const origin = event.request.headers.get('origin')
    if (!origin || origin !== event.url.origin) {
      return new Response(`Cross-site ${event.request.method} form submissions are forbidden`, {
        status: 403,
      })
    }
  }

  return resolve(event)
}

export const handle = sequence(csrfGuard, authHandle)
