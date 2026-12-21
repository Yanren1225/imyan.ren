<script lang="ts">
  import '../index.css'
  import 'virtual:uno.css'

  import { page } from '$app/state'
  import { i18n } from '$lib/i18n'
  import favicon from '$assets/favicon.svg'

  import Header from '$lib/components/header/header.svelte'
  import PageTransition from '$lib/components/page-transition/page-transition.svelte'
  import { Footer, GeekCursor, SiteEasterEggs, SiteHead } from '@yanren/common'

  let { children } = $props()

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = i18n.locale
    }
  })
</script>

<SiteHead
  title={i18n.locale === 'zh-cn' ? '我是炎忍' : "I'm Yanren"}
  description="nice -20 Game && nice 19 Code"
  {favicon}
  appleTouchIcon="/apple-touch-icon.png"
  canonical={`https://imyan.ren${page.url.pathname}`}
  ogImage="https://imyan.ren/og-image.png"
  ogSiteName="imyan.ren"
  ogLocale={i18n.locale === 'zh-cn' ? 'zh_CN' : 'en_US'}
  themeColor="#f2f2f2"
  themeColorDark="#0a0a0a"
/>

<GeekCursor />
<SiteEasterEggs siteName="imyan.ren" />

<div class="app-layout">
  <Header />

  <main>
    {#key page.url.pathname}
      <PageTransition>
        {@render children()}
      </PageTransition>
    {/key}
  </main>

  <Footer
    author={i18n.t.yanren}
    hasTravelling
    showThemeSwitcher
    themeLabels={{
      auto: i18n.t.themeAuto,
      light: i18n.t.themeLight,
      dark: i18n.t.themeDark,
      change: i18n.t.changeTheme,
    }}
  />
</div>
