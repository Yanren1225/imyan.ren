<script lang="ts">
  import type { Theme, ThemeLabels } from './types'

  interface Props {
    labels?: Partial<ThemeLabels>
    class?: string
  }

  const THEMES: Theme[] = ['auto', 'light', 'dark']
  const defaultLabels: ThemeLabels = {
    auto: 'Auto',
    light: 'Light',
    dark: 'Dark',
    change: 'Change theme',
  }

  let { labels = {}, class: className = '' }: Props = $props()
  let theme = $state<Theme>('auto')
  let systemDark = $state(false)

  const isTheme = (value: unknown): value is Theme =>
    value === 'auto' || value === 'light' || value === 'dark'

  const readPersistedTheme = (): Theme => {
    if (typeof document !== 'undefined') {
      const cookieMatch = document.cookie.match(
        /(?:^|;\s*)yanren-theme=(auto|light|dark)(?:;|$)/,
      )?.[1]
      if (isTheme(cookieMatch)) return cookieMatch
    }

    try {
      const stored = localStorage.getItem('yanren-theme')
      if (isTheme(stored)) return stored
    } catch {}

    return 'auto'
  }

  const persistTheme = (nextTheme: Theme) => {
    try {
      localStorage.setItem('yanren-theme', nextTheme)
    } catch {}

    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const host = window.location.hostname
    const isProdDomain = host === 'imyan.ren' || host.endsWith('.imyan.ren')
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    const domain = isProdDomain ? '; Domain=.imyan.ren' : ''
    document.cookie = `yanren-theme=${nextTheme}; Path=/; Max-Age=31536000; SameSite=Lax${domain}${secure}`
  }

  const paint = (mode: Theme, dark: boolean) => {
    const root = document.documentElement
    root.dataset.themeMode = mode
    root.dataset.theme = mode === 'auto' ? (dark ? 'dark' : 'light') : mode
  }

  const applyTheme = (nextTheme: Theme) => {
    theme = nextTheme

    if (typeof document !== 'undefined') {
      paint(nextTheme, systemDark)
    }
    if (typeof window !== 'undefined') {
      persistTheme(nextTheme)
    }
  }

  const cycleTheme = () => {
    const currentIndex = THEMES.indexOf(theme)
    applyTheme(THEMES[(currentIndex + 1) % THEMES.length])
  }

  const getLabel = (key: keyof ThemeLabels) => labels[key] ?? defaultLabels[key]

  $effect(() => {
    if (typeof window === 'undefined') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark = media.matches
    const initialTheme = readPersistedTheme()
    theme = initialTheme
    paint(initialTheme, media.matches)

    const onSystemChange = () => {
      systemDark = media.matches
      if (theme === 'auto') paint('auto', media.matches)
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'yanren-theme') return
      const nextTheme = isTheme(e.newValue) ? e.newValue : readPersistedTheme()
      theme = nextTheme
      paint(nextTheme, media.matches)
    }

    media.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)

    return () => {
      media.removeEventListener('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  })
</script>

<button
  type="button"
  class="theme-switcher {className}"
  onclick={cycleTheme}
  aria-label={`${getLabel('change')}: ${getLabel(theme)}`}
  title={`${getLabel('change')}: ${getLabel(theme)}`}
>
  <span class="command" aria-hidden="true">theme</span>
  <span class="mode">[ {getLabel(theme).toUpperCase()} ]</span>
</button>

<style>
  .theme-switcher {
    padding: 0;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    border: 0;
    background: transparent;
    color: inherit;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.75rem;
    line-height: 1.25rem;
    min-height: 2.75rem;
    opacity: 0.75;
    cursor: pointer;
    transition: color 0.2s, opacity 0.2s, text-shadow 0.2s;
  }

  .theme-switcher:hover,
  .theme-switcher:focus-visible {
    color: var(--c-text-hover);
    opacity: 1;
    text-shadow: 0 0 5px var(--c-text-hover);
  }

  .theme-switcher:focus-visible {
    outline: 1px dashed var(--c-text-hover);
    outline-offset: 3px;
  }

  .theme-switcher:active {
    transform: none;
  }

  .command {
    opacity: 0.85;
  }

  .mode {
    color: var(--c-text-hover);
    font-weight: 600;
  }
</style>
