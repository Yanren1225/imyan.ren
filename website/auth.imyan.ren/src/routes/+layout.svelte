<script lang="ts">
  import '../app.css'
  import 'virtual:uno.css'
  import { page } from '$app/state'
  import { Footer, GeekCursor, SiteHead } from '@yanren/common'
  import favicon from '$lib/assets/favicon.svg'

  let { children } = $props()

  let title = $derived(
    page.url.pathname === '/error'
      ? 'Access Denied - Yanren'
      : page.url.pathname.startsWith('/account')
        ? 'Account - Yanren'
        : 'System Access - Yanren',
  )
</script>

<SiteHead
  {title}
  description="Yanren 统一认证入口。"
  {favicon}
  appleTouchIcon="/apple-touch-icon.png"
/>

<GeekCursor />

<div class="app-layout">
  <main>
    {@render children()}
  </main>

  <Footer author="Yanren" hasTravelling={false} showThemeSwitcher />
</div>
