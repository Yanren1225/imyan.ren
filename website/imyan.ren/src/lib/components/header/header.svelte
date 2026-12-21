<script lang="ts">
  import { i18n } from '$lib/i18n'
  import { page } from '$app/state'
  import LanguageSwitcher from '../language-switcher/language-switcher.svelte'
  let y = $state(0)
  let isScrolled = $derived(y > 20)
</script>

<svelte:window bind:scrollY={y} />

<header class:scrolled={isScrolled}>
  <div class="inner">
    <nav aria-label="Primary navigation">
      <ul class="nav font-mono">
        <li>
          <a
            class:active={page.url.pathname === '/'}
            aria-current={page.url.pathname === '/' ? 'page' : undefined}
            href="/"
          >
            <span class="nav-path">{i18n.t.nav.home}</span>
            <span class="nav-sub">{i18n.t.nav_label.home}</span>
          </a>
        </li>
        <li>
          <a
            class:active={page.url.pathname.startsWith('/friend')}
            aria-current={page.url.pathname.startsWith('/friend')
              ? 'page'
              : undefined}
            href="/friend"
          >
            <span class="nav-path">{i18n.t.nav.friend}</span>
            <span class="nav-sub">{i18n.t.nav_label.friend}</span>
          </a>
        </li>
        <li>
          <a
            class:active={page.url.pathname.startsWith('/about')}
            aria-current={page.url.pathname.startsWith('/about')
              ? 'page'
              : undefined}
            href="/about"
          >
            <span class="nav-path">{i18n.t.nav.about}</span>
            <span class="nav-sub">{i18n.t.nav_label.about}</span>
          </a>
        </li>
        <li>
          <a
            class:active={page.url.pathname.startsWith('/comment')}
            aria-current={page.url.pathname.startsWith('/comment')
              ? 'page'
              : undefined}
            href="/comment"
          >
            <span class="nav-path">{i18n.t.nav.comment}</span>
            <span class="nav-sub">{i18n.t.nav_label.comment}</span>
          </a>
        </li>
        <li>
          <a
            target="_blank"
            href="https://www.travellings.cn/go.html"
            rel="noopener noreferrer"
          >
            <span class="nav-path">
              {i18n.t.nav.travelling}
              <span class="ext-arrow" aria-hidden="true">↗</span>
            </span>
            <span class="nav-sub">{i18n.t.nav_label.travelling}</span>
          </a>
        </li>
      </ul>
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
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    border-bottom: 1px solid transparent;

    &.scrolled {
      background-color: color-mix(in srgb, var(--c-bg), transparent 20%);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-bottom-color: color-mix(in srgb, var(--c-text), transparent 80%);
    }

    .inner {
      width: min(65rem, calc(100% - 48px));
      margin: 0 auto;
      padding: 18px 0 12px;
      display: flex;
      align-items: flex-start;
      transition: padding 0.3s;
    }

    &.scrolled .inner {
      padding: 10px 0 8px;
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

    /* 触屏/小屏常驻副标（方案 A），避免无 hover 导致迷路 */
    @media (max-width: 600px) {
      .inner {
        flex-direction: column-reverse;
        gap: 10px;
        padding: 12px 0;
      }

      .nav {
        gap: 14px 18px;
      }

      :global(.imyan-lang-switcher) {
        margin-left: auto;
      }
    }
  }
</style>
