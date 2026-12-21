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

<div id="sodesu-wrapper" class="sodesu-host is-login-disabled" {...others}>
  {#if loadError}
    <p class="sodesu-error" role="alert">{loadError}</p>
  {:else}
    <div id={elementId}></div>
  {/if}
</div>

<style>
  .sodesu-error {
    margin: 0;
    color: var(--c-neon);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.9rem;
    opacity: 0.85;
  }

  /* Map sodesu-comment variables strictly to imyan.ren DESIGN.md tokens */
  .sodesu-host :global(.sds-root) {
    --sds-font-size: 0.95rem;
    --sds-white: var(--c-bg);
    --sds-light-grey: color-mix(in srgb, var(--c-text) 56%, transparent);
    --sds-dark-grey: var(--c-text);
    --sds-theme-color: var(--c-neon);
    --sds-active-color: var(--c-neon);
    --sds-color: var(--c-text);
    --sds-bgcolor: var(--c-bg);
    --sds-bgcolor-light: var(--c-bg-soft);
    --sds-bgcolor-hover: var(--c-card-bg-hover);
    --sds-border-color: var(--c-border);
    --sds-disable-bgcolor: var(--c-bg-soft);
    --sds-disable-color: color-mix(in srgb, var(--c-text) 42%, transparent);
    --sds-code-bgcolor: var(--c-bg-soft);
    --sds-bq-color: var(--c-bg-soft);
    --sds-avatar-size: 2.5rem;
    --sds-avatar-radius: 0px;
    --sds-m-avatar-size: 2rem;
    --sds-badge-color: var(--c-neon);
    --sds-badge-font-size: 10px;
    --sds-info-bgcolor: var(--c-bg-soft);
    --sds-info-color: color-mix(in srgb, var(--c-text) 55%, transparent);
    --sds-info-font-size: 10px;
    --sds-border: 1px solid var(--c-border);
    --sds-box-shadow: none;

    font-family: 'Rubik', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    color: var(--c-text);
    line-height: 1.55;
  }

  .sodesu-host :global(.sds-root *) {
    box-sizing: border-box;
  }

  /* Enforce 0px sharp corners and zero shadow across the widget */
  .sodesu-host :global(.sds-root .rounded),
  .sodesu-host :global(.sds-root .rounded-lg),
  .sodesu-host :global(.sds-root .rounded-xl),
  .sodesu-host :global(.sds-root .rounded-full),
  .sodesu-host :global(.sds-root .sds-avatar),
  .sodesu-host :global(.sds-root .sds-content pre),
  .sodesu-host :global(.sds-root .sds-content code),
  .sodesu-host :global(.sds-root .sds-content img) {
    border-radius: 0;
    box-shadow: none;
  }

  /* Composer outer frame */
  .sodesu-host :global(.sds-root .border-sBorder.rounded-xl) {
    background-color: var(--c-bg);
    border: 1px solid var(--c-border);
  }

  /* Meta row (nick / mail / link) */
  .sodesu-host :global(.sds-root .bb-2) {
    border-bottom: 1px solid var(--c-border);
    padding: 0;
    gap: 0;
  }

  .sodesu-host :global(.sds-root .bb-2 > div) {
    min-width: 0;
    flex: 1 1 160px;
    align-items: center;
    border-right: 1px solid var(--c-border);
  }

  .sodesu-host :global(.sds-root .bb-2 > div:last-child) {
    border-right: 0;
  }

  .sodesu-host :global(.sds-root .bb-2 label) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11.5px;
    opacity: 0.65;
    padding: 9px 6px 9px 12px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .sodesu-host :global(.sds-root .bb-2 input) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12.5px;
    color: var(--c-text);
    padding: 9px 10px 9px 4px;
    min-width: 0;
    width: 100%;
    transition: background-color 0.14s ease;
  }

  .sodesu-host :global(.sds-root .bb-2 input:focus) {
    background-color: var(--c-bg-soft);
  }

  @media (max-width: 600px) {
    .sodesu-host :global(.sds-root .bb-2 > div) {
      flex: 1 1 100%;
      border-right: 0;
      border-bottom: 1px solid var(--c-border);
    }

    .sodesu-host :global(.sds-root .bb-2 > div:last-child) {
      border-bottom: 0;
    }
  }

  /* Textarea */
  .sodesu-host :global(.sds-root textarea) {
    margin: 0;
    padding: 12px 14px;
    min-height: 7.5rem;
    font-family: 'Rubik', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: var(--c-text);
    transition: background-color 0.14s ease;
  }

  .sodesu-host :global(.sds-root textarea::placeholder) {
    color: color-mix(in srgb, var(--c-text) 42%, transparent);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12.5px;
  }

  .sodesu-host :global(.sds-root textarea:focus) {
    background-color: var(--c-bg-soft);
  }

  /* Editor preview section */
  .sodesu-host :global(.sds-root .py-2.pl-2) {
    padding: 10px 14px;
    border-top: 1px dashed var(--c-border);
  }

  .sodesu-host :global(.sds-root .py-2.pl-2 hr) {
    display: none;
  }

  .sodesu-host :global(.sds-root .py-2.pl-2 h4) {
    margin: 0 0 6px;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    opacity: 0.6;
  }

  /* Editor footer toolbar */
  .sodesu-host :global(.sds-root .mx-3.my-2.flex) {
    margin: 0;
    padding: 8px 12px;
    border-top: 1px solid var(--c-border);
    background-color: var(--c-bg-soft);
    align-items: center;
    gap: 8px;
  }

  .sodesu-host :global(.sds-root .mx-3.my-2.flex a),
  .sodesu-host :global(.sds-root .mx-3.my-2.flex .h-6.w-6) {
    color: color-mix(in srgb, var(--c-text) 62%, transparent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: color 0.14s ease;
  }

  .sodesu-host :global(.sds-root .mx-3.my-2.flex a:hover),
  .sodesu-host :global(.sds-root .mx-3.my-2.flex .h-6.w-6:hover),
  .sodesu-host :global(.sds-root .mx-3.my-2.flex .text-sActive) {
    color: var(--c-neon);
  }

  /* Hide sodesu-comment's stray logout fallback button when login is disabled */
  .sodesu-host.is-login-disabled
    :global(.sds-root .justify-end > button[type='button']) {
    display: none;
  }

  /* Solid inverted buttons per DESIGN.md */
  .sodesu-host :global(.sds-root button[type='submit']) {
    margin: 0;
    min-width: 72px;
    padding: 5px 14px;
    border: 1px solid var(--c-neon);
    background-color: transparent;
    color: var(--c-neon);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    transition:
      background-color 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }

  .sodesu-host :global(.sds-root button[type='submit']:not(:disabled):hover),
  .sodesu-host
    :global(.sds-root button[type='submit']:not(:disabled):focus-visible) {
    background-color: var(--c-neon);
    border-color: var(--c-neon);
    color: var(--c-bg);
  }

  .sodesu-host :global(.sds-root button[type='submit']:disabled) {
    opacity: 0.45;
    border-color: var(--c-border);
    color: var(--c-text);
    background-color: transparent;
  }

  /* Load more / Refresh buttons */
  .sodesu-host :global(.sds-root .text-center button) {
    margin: 14px 0 6px;
    padding: 5px 16px;
    border: 1px solid var(--c-border);
    background-color: transparent;
    color: var(--c-text);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12px;
    font-weight: 500;
    transition:
      background-color 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }

  .sodesu-host :global(.sds-root .text-center button:hover),
  .sodesu-host :global(.sds-root .text-center button:focus-visible) {
    background-color: var(--c-neon);
    border-color: var(--c-neon);
    color: var(--c-bg);
  }

  /* Comment count + sort header bar */
  .sodesu-host :global(.sds-root > .flex.items-center.p-2) {
    margin-top: 18px;
    padding: 8px 2px;
    border-bottom: 1px solid var(--c-border);
    gap: 10px;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  .sodesu-host :global(.sds-root > .flex.items-center.p-2 .text-xl) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--c-text);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-grow: 0;
  }

  .sodesu-host :global(.sds-root > .flex.items-center.p-2 ul) {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .sodesu-host :global(.sds-root > .flex.items-center.p-2 ul li) {
    margin: 0;
    display: inline-flex;
  }

  .sodesu-host :global(.sds-root > .flex.items-center.p-2 ul button) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11.5px;
    padding: 2px 3px;
    white-space: nowrap;
    transition: color 0.14s ease;
  }

  .sodesu-host :global(.sds-root > .flex.items-center.p-2 ul button.text-sTheme) {
    font-weight: 600;
    color: var(--c-neon);
  }

  /* Comment list rows */
  .sodesu-host :global(.sds-root .sds-comment) {
    padding: 14px 2px 0;
  }

  .sodesu-host :global(.sds-root .sds-comment .sds-comment) {
    padding: 12px 0 0;
  }

  .sodesu-host :global(.sds-root .sds-avatar) {
    width: var(--sds-avatar-real-size);
    height: var(--sds-avatar-real-size);
    object-fit: cover;
    border: 1px solid var(--c-border);
    background-color: var(--c-bg-soft);
  }

  .sodesu-host :global(.sds-root .sds-comment-card) {
    padding-bottom: 14px;
    border-bottom: 1px solid var(--c-grid);
  }

  .sodesu-host :global(.sds-root .sds-comment:last-child > .sds-comment-card) {
    border-bottom: 0;
  }

  /* Author name & timestamp */
  .sodesu-host :global(.sds-root .sds-comment-card > .overflow-hidden > a),
  .sodesu-host :global(.sds-root .sds-comment-card > .overflow-hidden > span.font-bold) {
    font-family: 'Rubik', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: var(--c-text);
  }

  .sodesu-host :global(.sds-root .sds-comment-card > .overflow-hidden > a:hover) {
    color: var(--c-neon);
    text-decoration: none;
  }

  .sodesu-host :global(.sds-root .sds-comment-card .text-xs.text-sInfo) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11px;
    opacity: 0.56;
  }

  /* Badges (admin / label / sticky / level) */
  .sodesu-host :global(.sds-root .text-badge) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 10px;
    padding: 1px 5px;
    border: 1px solid var(--c-neon);
    color: var(--c-neon);
    background: transparent;
    line-height: 1.3;
    vertical-align: middle;
  }

  /* Meta chips (addr / browser / os) */
  .sodesu-host :global(.sds-root .text-info.bg-sInfoBg) {
    display: inline-block;
    margin-top: 4px;
    padding: 1px 5px;
    border: 1px solid var(--c-grid);
    background-color: var(--c-bg-soft);
    color: color-mix(in srgb, var(--c-text) 56%, transparent);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 10px;
    line-height: 1.35;
  }

  /* Action buttons (like / reply / edit / delete) */
  .sodesu-host :global(.sds-root .sds-btn) {
    gap: 3px;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--c-text) 62%, transparent);
  }

  .sodesu-host :global(.sds-root .sds-btn:hover),
  .sodesu-host :global(.sds-root .sds-btn:focus-visible) {
    color: var(--c-neon);
  }

  /* Comment markdown body */
  .sodesu-host :global(.sds-root .sds-content) {
    margin: 10px 0 6px;
    font-size: 14px;
    line-height: 1.65;
    color: var(--c-text);
  }

  .sodesu-host :global(.sds-root .sds-content p) {
    margin: 0 0 0.5rem;
  }

  .sodesu-host :global(.sds-root .sds-content p:last-child) {
    margin-bottom: 0;
  }

  .sodesu-host :global(.sds-root .sds-content a) {
    color: var(--c-neon);
    text-decoration: none;
    border-bottom: 1px solid transparent;
  }

  .sodesu-host :global(.sds-root .sds-content a:hover) {
    border-bottom-color: var(--c-neon);
    text-decoration: none;
  }

  .sodesu-host :global(.sds-root .sds-content blockquote) {
    margin: 0.5rem 0;
    padding: 0.35rem 0.75rem;
    border-left: 2px solid var(--c-neon);
    background-color: var(--c-bg-soft);
    color: color-mix(in srgb, var(--c-text) 82%, transparent);
  }

  .sodesu-host :global(.sds-root .sds-content code) {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.88em;
    padding: 1px 4px;
    background-color: var(--c-bg-soft);
    border: 1px solid var(--c-grid);
  }

  .sodesu-host :global(.sds-root .sds-content pre) {
    margin: 0.65rem 0;
    padding: 0.75rem 0.9rem;
    background-color: var(--c-bg-soft);
    border: 1px solid var(--c-border);
    overflow-x: auto;
  }

  .sodesu-host :global(.sds-root .sds-content pre code) {
    padding: 0;
    border: 0;
    background: transparent;
  }

  /* Empty state & loading */
  .sodesu-host :global(.sds-root > .text-center) {
    padding: 12px 0 4px;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12.5px;
    color: color-mix(in srgb, var(--c-text) 62%, transparent);
  }

  /* Attribution footer */
  .sodesu-host :global(.sds-root .py-1.text-end) {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dashed var(--c-grid);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 10.5px;
    opacity: 0.55;
  }

  /* Consistent focus rings */
  .sodesu-host :global(.sds-root button:focus-visible),
  .sodesu-host :global(.sds-root a:focus-visible) {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .sodesu-host :global(.sds-root button),
    .sodesu-host :global(.sds-root input),
    .sodesu-host :global(.sds-root textarea) {
      transition: none;
    }
  }
</style>
