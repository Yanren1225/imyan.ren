<script lang="ts">
  import '../app.css'
  import 'virtual:uno.css'
  import { page } from '$app/state'
  import { GeekCursor, Footer, LanguageSwitcher, SiteEasterEggs, SiteHead } from '@yanren/common'
  import { i18n, type Locale } from '$lib/i18n'
  import favicon from '$lib/assets/favicon.svg'

  let { children } = $props()

  const currentPost = $derived(
    page.data?.post as { title?: string; excerpt?: string } | undefined,
  )
  const pageTitle = $derived(
    currentPost?.title ? `${currentPost.title} - ${i18n.t.title}` : i18n.t.title,
  )
  const pageDescription = $derived(
    currentPost?.excerpt || 'Yanren 的个人笔记：技术、折腾与生活记录。',
  )
  const pageOgType = $derived(currentPost ? 'article' : 'website')

  $effect(() => {
    document.documentElement.lang = i18n.locale
  })

  const languages: { text: string; locale: Locale }[] = [
    { text: 'en_US', locale: 'en' },
    { text: 'zh_CN', locale: 'zh-cn' },
  ]

  const formatText = (text: string, isActive: boolean) => {
    return isActive ? `[ ${text} ]` : text
  }
</script>

<SiteHead
  title={pageTitle}
  description={pageDescription}
  {favicon}
  appleTouchIcon="/apple-touch-icon.png"
  canonical={`https://note.imyan.ren${page.url.pathname}`}
  ogImage="https://note.imyan.ren/og-image.png"
  ogType={pageOgType}
  ogSiteName="note.imyan.ren"
  ogLocale={i18n.locale === 'zh-cn' ? 'zh_CN' : 'en_US'}
  themeColor="#f2f2f2"
  themeColorDark="#0a0a0a"
/>

<GeekCursor />
<SiteEasterEggs siteName="note.imyan.ren" />

<div class="app-layout">
  <div class="lang-switch-wrapper mb-4 flex justify-end">
    <LanguageSwitcher {i18n} {languages} {formatText} />
  </div>

  <main>
    {@render children()}
  </main>

  <Footer
    author="Yanren"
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
