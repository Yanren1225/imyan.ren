<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    children?: Snippet
    intensity?: number
  }

  let { children, intensity = 3 }: Props = $props()

  let wrapperRef: HTMLDivElement | undefined = $state()
  let rafId = 0
  let latestX = 0
  let latestY = 0
  let skipMotion = false

  $effect(() => {
    if (typeof window === 'undefined') return

    const media = window.matchMedia(
      '(hover: none), (prefers-reduced-motion: reduce)',
    )
    const update = () => {
      skipMotion = media.matches
      if (skipMotion && wrapperRef) {
        wrapperRef.style.transform = ''
      }
    }

    update()
    media.addEventListener('change', update)

    return () => {
      media.removeEventListener('change', update)
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }
  })

  const handleMouseMove = (e: MouseEvent) => {
    if (!wrapperRef || skipMotion) return

    latestX = e.clientX
    latestY = e.clientY

    if (rafId) return

    rafId = requestAnimationFrame(() => {
      rafId = 0
      if (!wrapperRef || skipMotion) return

      const rect = wrapperRef.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const x = latestX - rect.left
      const y = latestY - rect.top

      const centerX = rect.width / 2
      const centerY = rect.height / 2

      const moveX = ((x - centerX) / centerX) * intensity
      const moveY = ((y - centerY) / centerY) * intensity

      wrapperRef.style.transform = `translate(${moveX}px, ${moveY}px)`
    })
  }

  const handleMouseLeave = () => {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    if (!wrapperRef) return
    wrapperRef.style.transform = ''
  }
</script>

<div
  bind:this={wrapperRef}
  class="mouse-follow-wrapper"
  role="group"
  onmousemove={handleMouseMove}
  onmouseleave={handleMouseLeave}
>
  {@render children?.()}
</div>

<style>
  .mouse-follow-wrapper {
    width: 100%;
    transition: transform 0.1s ease-out;
  }
</style>
