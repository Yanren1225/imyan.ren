<script lang="ts">
  import { onMount } from 'svelte'
  import { fade, fly } from 'svelte/transition'
  import KirbyIcon from './KirbyIcon.svelte'

  interface Props {
    siteName?: string
    enableConsole?: boolean
    enableKonami?: boolean
    enableTitleEgg?: boolean
    awayTitle?: string
  }

  let {
    siteName = 'imyan.ren',
    enableConsole = true,
    enableKonami = true,
    enableTitleEgg = true,
    awayTitle = 'zzZ · poyo?',
  }: Props = $props()

  const KONAMI = [
    'arrowup',
    'arrowup',
    'arrowdown',
    'arrowdown',
    'arrowleft',
    'arrowright',
    'arrowleft',
    'arrowright',
    'b',
    'a',
  ]

  let konamiVisible = $state(false)
  let konamiCount = $state(0)

  onMount(() => {
    // 1. Developer Console pixel Kirby greeting
    if (enableConsole) {
      const palette: Record<string, string> = {
        '.': 'transparent',
        g: '#58c942',
        r: '#e04435',
        y: '#f5cc42',
        H: '#d49a35',
        h: '#9e6a22',
        f: '#267854',
        B: '#ff85b8',
        e: '#ffffff',
        E: '#161b22',
        b: '#38a3c9',
        m: '#db4864',
      }
      const rows = [
        '...........yHy..',
        '..........yHHHy.',
        '.....rrrrrrHHHHy',
        '....r.gggghrHHHy',
        '...rggggggggrHy.',
        '..rggggggggggr..',
        '..rrggeggeggrr..',
        '..ryggEggEggyr..',
        '..rrggbggbggrr..',
        '..ggBggggggBgg..',
        '..gggggmmggggg..',
        '...gggggggggg...',
        '..hhgggggggg....',
        '.hh.fyf..fyf....',
      ]

      const formats: string[] = []
      const styles: string[] = []
      for (const row of rows) {
        let x = 0
        while (x < row.length) {
          const ch = row[x]
          let count = 1
          while (x + count < row.length && row[x + count] === ch) count++
          formats.push(`%c${'  '.repeat(count)}`)
          styles.push(
            `background:${palette[ch]};font-size:9px;line-height:9px;font-family:monospace;`,
          )
          x += count
        }
        formats.push('%c\n')
        styles.push('font-size:9px;line-height:9px;')
      }

      console.log(formats.join(''), ...styles)
      console.log(
        `%c ${siteName} %c poyo! nice -20 Game && nice 19 Code · hi@imyan.ren`,
        'background:#00ff41;color:#0a0a0a;font-weight:700;padding:2px 6px;',
        'color:#888;font-family:monospace;padding:2px 4px;',
      )
    }

    // 2. Konami Code listener
    let konamiIndex = 0
    let konamiTimer: ReturnType<typeof setTimeout> | undefined

    const handleKeydown = (e: KeyboardEvent) => {
      if (!enableKonami) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }

      const key = e.key.toLowerCase()
      if (key === KONAMI[konamiIndex]) {
        konamiIndex++
        if (konamiIndex === KONAMI.length) {
          konamiIndex = 0
          konamiCount++
          konamiVisible = true
          if (konamiTimer) clearTimeout(konamiTimer)
          konamiTimer = setTimeout(() => {
            konamiVisible = false
          }, 3200)
        }
      } else {
        konamiIndex = key === KONAMI[0] ? 1 : 0
      }
    }

    // 3. Background tab title egg (waits 3s so quick tab switches never flicker)
    let awayTimer: ReturnType<typeof setTimeout> | undefined
    let savedTitle = ''
    let titleActive = false

    const handleVisibility = () => {
      if (!enableTitleEgg) return
      if (document.hidden) {
        if (awayTimer) clearTimeout(awayTimer)
        awayTimer = setTimeout(() => {
          if (!document.hidden || titleActive) return
          savedTitle = document.title
          document.title = awayTitle
          titleActive = true
        }, 3000)
      } else {
        if (awayTimer) {
          clearTimeout(awayTimer)
          awayTimer = undefined
        }
        if (titleActive) {
          document.title = savedTitle
          titleActive = false
        }
      }
    }

    if (enableKonami) {
      window.addEventListener('keydown', handleKeydown)
    }
    if (enableTitleEgg) {
      document.addEventListener('visibilitychange', handleVisibility)
    }

    return () => {
      if (konamiTimer) clearTimeout(konamiTimer)
      if (awayTimer) clearTimeout(awayTimer)
      if (titleActive) {
        document.title = savedTitle
      }
      window.removeEventListener('keydown', handleKeydown)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  })
</script>

{#if konamiVisible}
  <div
    class="konami-banner"
    role="status"
    aria-live="polite"
    in:fly={{ y: 12, duration: 220 }}
    out:fade={{ duration: 180 }}
  >
    <div class="konami-kirby">
      <KirbyIcon size={28} />
    </div>
    <div class="konami-text">
      <span class="konami-title">poyo! +1UP</span>
      {#if konamiCount > 1}
        <span class="konami-count">×{konamiCount}</span>
      {/if}
    </div>
  </div>
{/if}

<style>
  .konami-banner {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 9999;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px;
    background: var(--c-bg);
    border: 1px solid var(--c-neon);
    border-radius: 0;
    color: var(--c-neon);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.85rem;
    font-weight: 600;
    pointer-events: none;
  }

  .konami-kirby {
    display: inline-flex;
    animation: konami-hop 0.45s cubic-bezier(0.25, 0.8, 0.35, 1) 2;
  }

  .konami-text {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
  }

  .konami-count {
    font-size: 0.75rem;
    opacity: 0.8;
  }

  @keyframes konami-hop {
    0%, 100% { transform: translateY(0); }
    45% { transform: translateY(-6px); }
  }

  @media (prefers-reduced-motion: reduce) {
    .konami-kirby {
      animation: none;
    }
  }
</style>
