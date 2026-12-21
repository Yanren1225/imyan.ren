<script lang="ts">
  import { i18n } from '$lib/i18n'
  import { page } from '$app/state'
  import LanguageSwitcher from '../language-switcher/language-switcher.svelte'

  let y = $state(0)
  let menuOpen = $state(false)
  let headerEl = $state<HTMLElement | null>(null)
  let isScrolled = $derived(y > 20)

  const navItems = $derived([
    {
      href: '/',
      path: i18n.t.nav.home,
      label: i18n.t.nav_label.home,
      active: page.url.pathname === '/',
      external: false,
    },
    {
      href: '/friend',
      path: i18n.t.nav.friend,
      label: i18n.t.nav_label.friend,
      active: page.url.pathname.startsWith('/friend'),
      external: false,
    },
    {
      href: '/about',
      path: i18n.t.nav.about,
      label: i18n.t.nav_label.about,
      active: page.url.pathname.startsWith('/about'),
      external: false,
    },
    {
      href: '/comment',
      path: i18n.t.nav.comment,
      label: i18n.t.nav_label.comment,
      active: page.url.pathname.startsWith('/comment'),
      external: false,
    },
    {
      href: 'https://www.travellings.cn/go.html',
      path: i18n.t.nav.travelling,
      label: i18n.t.nav_label.travelling,
      active: false,
      external: true,
    },
  ])

  const activeItem = $derived(navItems.find((item) => item.active) ?? navItems[0])

  $effect(() => {
    void page.url.pathname
    menuOpen = false
  })

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && menuOpen) {
      menuOpen = false
    }
  }

  function handleWindowClick(e: MouseEvent) {
    if (!menuOpen || !headerEl) return
    if (e.target instanceof Node && !headerEl.contains(e.target)) {
      menuOpen = false
    }
  }
</script>

<svelte:window
  bind:scrollY={y}
  onkeydown={handleWindowKeydown}
  onclick={handleWindowClick}
/>

<header bind:this={headerEl} class:scrolled={isScrolled} class:menu-open={menuOpen}>
  <div class="inner">
    <div class="mobile-bar">
      <button
        type="button"
        class="mobile-toggle font-mono"
        aria-expanded={menuOpen}
        aria-controls="primary-nav"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onclick={() => (menuOpen = !menuOpen)}
      >
        <span class="toggle-glyph" aria-hidden="true">+</span>
        <span class="toggle-path">{activeItem.path}</span>
        <span class="toggle-sub">{activeItem.label}</span>
      </button>
    </div>

    <nav id="primary-nav" class="nav-wrap" class:is-open={menuOpen} aria-label="Primary navigation">
      <div class="nav-clip">
        <ul class="nav font-mono">
          {#each navItems as item (item.href)}
            <li>
              {#if item.external}
                <a
                  target="_blank"
                  href={item.href}
                  rel="noopener noreferrer"
                  onclick={() => (menuOpen = false)}
                >
                  <span class="nav-path">
                    {item.path}
                    <span class="ext-arrow" aria-hidden="true">↗</span>
                  </span>
                  <span class="nav-sub">{item.label}</span>
                </a>
              {:else}
                <a
                  class:active={item.active}
                  aria-current={item.active ? 'page' : undefined}
                  href={item.href}
                  onclick={() => (menuOpen = false)}
                >
                  <span class="nav-path">{item.path}</span>
                  <span class="nav-sub">{item.label}</span>
                </a>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    </nav>

    <LanguageSwitcher />
  </div>
</header>

<style>
  header {
    grid-column: 1 / -1 !important;
    width: 100%;
    position: sticky;
    top: 0;
    z-index: 100;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;
    border-bottom: 1px solid transparent;

    &.scrolled {
      background-color: color-mix(in srgb, var(--c-bg), transparent 6%);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-bottom-color: color-mix(in srgb, var(--c-text), transparent 82%);
    }

    .inner {
      width: min(65rem, calc(100% - 48px));
      margin: 0 auto;
      padding: 18px 0 12px;
      display: flex;
      align-items: flex-start;
      transition: padding 0.2s ease;
    }

    &.scrolled .inner {
      padding: 10px 0 8px;
    }

    .mobile-bar {
      display: none;
    }

    .nav-clip {
      min-height: 0;
    }

    .nav {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
      align-items: flex-start;
    }

    :global(.imyan-lang-switcher) {
      margin-left: auto;
    }

    .nav a {
      color: var(--c-text);
      text-decoration: none;
      display: inline-flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      line-height: 1.2;
      transition: color 0.18s ease;

      .nav-path {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }

      .ext-arrow {
        font-size: 0.78em;
        opacity: 0.55;
      }

      .nav-sub {
        font-size: 11px;
        font-weight: 400;
        color: var(--c-text);
        opacity: 0.58;
        transition:
          opacity 0.18s ease,
          color 0.18s ease;
      }

      &.active {
        color: var(--c-text-hover);
        font-weight: bold;

        .nav-sub {
          color: var(--c-text-hover);
          opacity: 0.9;
        }
      }

      &:hover,
      &:focus-visible {
        color: var(--c-text-hover);

        .nav-sub {
          color: var(--c-text-hover);
          opacity: 0.95;
        }
      }

      &:focus-visible {
        outline: 1px dashed var(--c-text-hover);
        outline-offset: 4px;
      }
    }

    /* 桌面支持悬停时默认隐藏副标，仅当前页与悬停/聚焦项显示（方案 B） */
    @media (hover: hover) and (min-width: 601px) {
      .nav a:not(.active):not(:hover):not(:focus-visible) .nav-sub {
        opacity: 0;
      }
    }

    /* 移动端：单行折叠栏，点击后竖向展开 */
    @media (max-width: 600px) {
      &.scrolled,
      &.menu-open {
        background-color: var(--c-bg);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        border-bottom-color: var(--c-border);
      }

      .inner {
        width: calc(100% - 32px);
        flex-wrap: wrap;
        align-items: center;
        gap: 0 12px;
        padding: 10px 0;
      }

      &.scrolled .inner {
        padding: 8px 0;
      }

      .mobile-bar {
        display: flex;
        align-items: center;
        min-width: 0;
        flex: 1;
        order: 1;
      }

      .mobile-toggle {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        max-width: 100%;
        padding: 5px 10px;
        border: 1px solid var(--c-border);
        border-radius: 0;
        background: transparent;
        color: var(--c-text);
        font-size: 13px;
        line-height: 1.2;
        cursor: pointer;
        transition:
          border-color 0.16s ease,
          background-color 0.16s ease,
          color 0.16s ease;
      }

      .mobile-toggle[aria-expanded='true'] {
        border-color: var(--c-neon);
        background: var(--c-neon);
        color: var(--c-bg);
      }

      .mobile-toggle:focus-visible {
        outline: 2px solid var(--c-neon);
        outline-offset: 2px;
      }

      .toggle-glyph {
        display: inline-block;
        font-weight: 700;
        flex-shrink: 0;
        color: var(--c-neon);
        transform: rotate(0deg);
        transition:
          transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
          color 160ms ease;
      }

      .mobile-toggle[aria-expanded='true'] .toggle-glyph {
        color: var(--c-bg);
        transform: rotate(45deg);
      }

      .toggle-path {
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .toggle-sub {
        font-size: 11px;
        opacity: 0.62;
        white-space: nowrap;
        flex-shrink: 0;
      }

      @media (max-width: 480px) {
        .toggle-sub {
          display: none;
        }
      }

      .mobile-toggle[aria-expanded='true'] .toggle-sub {
        opacity: 0.85;
      }

      :global(.imyan-lang-switcher) {
        order: 2;
        margin-left: 0;
        flex-shrink: 0;
      }

      .nav-wrap {
        order: 3;
        width: 100%;
        display: grid;
        grid-template-rows: 0fr;
        visibility: hidden;
        transition:
          grid-template-rows 220ms cubic-bezier(0.23, 1, 0.32, 1),
          visibility 0ms linear 220ms;
      }

      .nav-wrap.is-open {
        grid-template-rows: 1fr;
        visibility: visible;
        transition:
          grid-template-rows 220ms cubic-bezier(0.23, 1, 0.32, 1),
          visibility 0ms linear 0ms;
      }

      .nav-clip {
        overflow: hidden;
        min-height: 0;
      }

      .nav {
        flex-direction: column;
        gap: 0;
        width: 100%;
        margin-top: 10px;
        padding-top: 6px;
        border-top: 1px solid var(--c-border);
        opacity: 0;
        transform: translateY(-6px);
        transition:
          opacity 180ms cubic-bezier(0.23, 1, 0.32, 1),
          transform 220ms cubic-bezier(0.23, 1, 0.32, 1);
      }

      .nav-wrap.is-open .nav {
        opacity: 1;
        transform: translateY(0);
      }

      .nav li {
        width: 100%;
        border-bottom: 1px dashed var(--c-grid);
      }

      .nav li:last-child {
        border-bottom: 0;
      }

      .nav a {
        width: 100%;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        padding: 10px 6px;
        gap: 12px;
        box-sizing: border-box;
      }

      .nav a.active {
        border-left: 2px solid var(--c-neon);
        padding-left: 10px;
      }

      .nav a .nav-sub {
        opacity: 0.68;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    header,
    header .inner,
    header .nav a,
    header .nav a .nav-sub,
    header .mobile-toggle,
    header .toggle-glyph,
    header .nav-wrap,
    header .nav-wrap.is-open {
      transition: none;
    }

    header .nav {
      transform: none;
      transition: opacity 150ms ease;
    }

    header .toggle-glyph {
      transform: none;
    }
  }
</style>
