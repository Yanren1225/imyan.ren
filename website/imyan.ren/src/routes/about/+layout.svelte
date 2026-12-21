<script lang="ts">
  import { KirbyIcon, MarkdownBody } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  let { children } = $props()

  const quipsZh = ['poyo!', '别戳了', '在 vibe code', '来一锤子？', '写 BUG 中...', 'Nintendo!']
  const quipsEn = ['poyo!', 'hey!', 'vibe coding', 'hammer time?', 'shipping bugs', 'Nintendo!']

  let activeQuip = $state('')
  let lastIndex = -1
  let hopping = $state(false)
  let resetTimer: ReturnType<typeof setTimeout> | undefined
  let hopTimer: ReturnType<typeof setTimeout> | undefined

  function pokeKirby() {
    const pool = i18n.locale === 'zh-cn' ? quipsZh : quipsEn
    let next = Math.floor(Math.random() * pool.length)
    if (next === lastIndex && pool.length > 1) {
      next = (next + 1) % pool.length
    }
    lastIndex = next
    activeQuip = pool[next]

    hopping = false
    if (hopTimer) clearTimeout(hopTimer)
    requestAnimationFrame(() => {
      hopping = true
      hopTimer = setTimeout(() => {
        hopping = false
      }, 360)
    })

    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      activeQuip = ''
    }, 2200)
  }

  const labelText = $derived(
    activeQuip || (i18n.locale === 'zh-cn' ? '这是我' : 'this is me'),
  )
</script>

<MarkdownBody>
  <div class="about-mascot">
    <button
      type="button"
      class="mascot-btn"
      class:is-hopping={hopping}
      onclick={pokeKirby}
      aria-label={i18n.locale === 'zh-cn' ? '炎忍的像素绿卡比形象，点一下试试' : "Yanren's pixel green Kirby mascot, click me"}
    >
      <KirbyIcon size={84} />
    </button>
    <div class="mascot-callout" aria-live="polite">
      <svg
        class="mascot-arrow"
        width="28"
        height="22"
        viewBox="0 0 28 22"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M27 5 H15 V15 H5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="square"
          stroke-linejoin="miter"
        />
        <path
          d="M9 11 L4 15 L9 19"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="square"
          stroke-linejoin="miter"
        />
      </svg>
      <span class="mascot-label font-mono" class:is-quip={Boolean(activeQuip)}>
        {labelText}
      </span>
    </div>
  </div>

  {@render children()}
</MarkdownBody>

<style>
  .about-mascot {
    display: flex;
    align-items: flex-start;
    margin-bottom: 0.75rem;
  }

  .mascot-btn {
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
    border-radius: 0;
    display: inline-flex;
  }

  .mascot-btn:focus-visible {
    outline: 1px dashed var(--c-neon);
    outline-offset: 4px;
  }

  .mascot-btn:active {
    transform: none;
  }

  .mascot-btn.is-hopping {
    animation: kirby-hop 0.34s cubic-bezier(0.25, 0.8, 0.35, 1);
  }

  @keyframes kirby-hop {
    0%, 100% { transform: translateY(0); }
    40% { transform: translateY(-10px); }
    70% { transform: translateY(0); }
    85% { transform: translateY(-3px); }
  }

  .mascot-callout {
    display: flex;
    align-items: flex-start;
    margin-top: 6px;
    margin-left: -4px;
    color: var(--c-neon);
  }

  .mascot-arrow {
    margin-top: 8px;
    flex-shrink: 0;
  }

  .mascot-label {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border: 1px solid var(--c-neon);
    border-radius: 0;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.25;
    white-space: nowrap;
    transition:
      background-color 0.16s ease,
      color 0.16s ease;
  }

  .mascot-label.is-quip {
    background: var(--c-neon);
    color: var(--c-bg);
  }

  :global(.markdown-body .about-mascot + h1) {
    margin-top: 0.5rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .mascot-btn.is-hopping {
      animation: none;
    }
  }
</style>
