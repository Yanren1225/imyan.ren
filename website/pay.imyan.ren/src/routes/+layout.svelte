<script lang="ts">
  import '../app.css'
  import 'virtual:uno.css'
  import { Footer, GeekCursor, SiteEasterEggs, SiteHead } from '@yanren/common'
  import { i18n } from '$lib/i18n'
  import favicon from '$lib/assets/favicon.svg'

  let { children } = $props()

  $effect(() => {
    document.documentElement.lang = i18n.locale
  })
</script>

<SiteHead
  title={i18n.t.payTitle}
  description="支持炎忍：支付宝、微信或 QQ 钱包。"
  {favicon}
  appleTouchIcon="/apple-touch-icon.png"
  canonical="https://pay.imyan.ren/"
  ogImage="https://pay.imyan.ren/og-image.png"
  ogSiteName="pay.imyan.ren"
  ogLocale={i18n.locale === 'zh-cn' ? 'zh_CN' : 'en_US'}
  themeColor="#f2f2f2"
  themeColorDark="#0a0a0a"
/>

<GeekCursor />
<SiteEasterEggs siteName="pay.imyan.ren" />

<div class="app-layout">
  <main>
    {@render children()}
  </main>

  <Footer
    author={i18n.t.yanren}
    hasTravelling={false}
    showThemeSwitcher
    themeLabels={{
      auto: i18n.t.themeAuto,
      light: i18n.t.themeLight,
      dark: i18n.t.themeDark,
      change: i18n.t.changeTheme,
    }}
  />
</div>
