import adapter from '@sveltejs/adapter-cloudflare'

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    // Allow server-to-server OAuth 2.0 form POSTs to /oauth/token; route-scoped Origin checking is enforced in src/hooks.server.ts.
    csrf: {
      trustedOrigins: ['*'],
    },
    adapter: adapter({
      routes: {
        include: ['/*'],
        exclude: ['<all>'],
      },
    }),
  },
}

export default config
