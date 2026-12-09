<script lang="ts">
  import { untrack } from 'svelte'
  import { i18n } from '$lib/i18n'

  interface Props {
    path?: string
    serverURL: string
    dark?: string | boolean
    [key: string]: any
  }

  let {
    path,
    serverURL,
    dark = "html[data-theme='dark']",
    ...others
  }: Props = $props()

  const uid = $props.id()
  const elementId = `sodesu-${uid}`

  type SodesuInstance = {
    update?: (opt: { lang?: string }) => void
    destroy: () => void
  }

  let instance = $state<SodesuInstance | null>(null)
  let loadError = $state<string | null>(null)

  $effect(() => {
    if (typeof window === 'undefined') return

    const currentPath = path || window.location.pathname
    const currentServerURL = serverURL
    const currentDark = dark
    let localInstance: SodesuInstance | null = null
    let active = true

    loadError = null

    const init = async () => {
      try {
        const Sodesu = await import('sodesu-comment')
        if (!active) return

        localInstance = Sodesu.init({
          el: `#${elementId}`,
          path: currentPath,
          serverURL: currentServerURL,
          login: 'disable',
          lang: untrack(() => i18n.locale),
          dark: currentDark,
        })
        instance = localInstance
      } catch (error) {
        if (!active) return
        console.error('Failed to initialize sodesu-comment:', error)
        loadError = untrack(() => i18n.t.error_loading)
      }
    }

    init()

    return () => {
      active = false
      localInstance?.destroy()
      instance = null
    }
  })

  $effect(() => {
    const currentLang = i18n.locale
    instance?.update?.({ lang: currentLang })
  })
</script>

<div id="sodesu-wrapper" {...others}>
  {#if loadError}
    <p class="sodesu-error" role="alert">{loadError}</p>
  {:else}
    <div id={elementId}></div>
  {/if}
</div>

<style>
  .sodesu-error {
    color: var(--c-neon);
    font-family: 'Fira Code', monospace;
    font-size: 0.9rem;
    opacity: 0.85;
  }
</style>
