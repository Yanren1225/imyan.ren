import adapter from '@sveltejs/adapter-cloudflare'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),

  kit: {
    adapter: adapter({
      // Routes to be deployed as Cloudflare Functions
      routes: {
        include: ['/*'],
        exclude: ['<all>'],
      },
    }),
  },
}

export default config
