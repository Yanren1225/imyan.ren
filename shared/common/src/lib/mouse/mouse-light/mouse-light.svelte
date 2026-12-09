<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    as?: string
    class?: string
    children?: Snippet
    [key: string]: any
  }

  let {
    as: tag = 'div',
    class: className,
    children,
    ...others
  }: Props = $props()

  let rafId = 0
  let latestTarget: HTMLElement | null = null
  let latestX = 0
  let latestY = 0

  $effect(() => {
    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      latestTarget = null
    }
  })

  const onMouseMove = (e: MouseEvent) => {
    latestTarget = e.currentTarget as HTMLElement
    latestX = e.clientX
    latestY = e.clientY

    if (rafId) return

    rafId = requestAnimationFrame(() => {
      rafId = 0
      if (!latestTarget) return

      const rect = latestTarget.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const x = latestX - rect.left
      const y = latestY - rect.top
      latestTarget.style.setProperty('--mouse-x', `${x}px`)
      latestTarget.style.setProperty('--mouse-y', `${y}px`)
    })
  }

  const onMouseLeave = () => {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    latestTarget = null
  }
</script>

<svelte:element
  this={tag}
  class="mouse-light {className || ''}"
  onmousemove={onMouseMove}
  onmouseleave={onMouseLeave}
  {...others}
>
  <div class="light-effect"></div>
  {@render children?.()}
</svelte:element>

<style>
  .mouse-light {
    position: relative;
    overflow: hidden;
  }

  .mouse-light .light-effect {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    background: radial-gradient(
      300px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
      rgb(from var(--c-text) r g b / 0.03),
      transparent 40%
    );
    transition: opacity 0.3s;
    pointer-events: none;
    z-index: 1;
  }

  .mouse-light:hover .light-effect {
    opacity: 1;
  }

  .mouse-light > *:not(.light-effect) {
    position: relative;
    z-index: 2;
  }
</style>
