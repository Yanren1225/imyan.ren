<script lang="ts">
  import { fade } from 'svelte/transition'

  interface Props {
    src: string
    alt: string
    size?: number
    class?: string
    imgClass?: string
    loading?: 'lazy' | 'eager'
    onerror?: (e: Event) => void
  }

  let {
    src,
    alt,
    size = 60,
    class: className,
    imgClass,
    loading = 'lazy',
    onerror,
  }: Props = $props()

  let isLoading = $state(true)
  let imgEl = $state<HTMLImageElement | null>(null)
  let lastErroredSrc: string | null = null

  $effect(() => {
    const currentSrc = src
    const el = imgEl
    isLoading = true

    if (el?.complete) {
      if (el.naturalWidth > 0) {
        isLoading = false
      } else {
        isLoading = false
        if (lastErroredSrc !== currentSrc) {
          lastErroredSrc = currentSrc
          onerror?.(new Event('error'))
        }
      }
    }
  })
</script>

<div
  class="img-placeholder-container {className || ''}"
  style:--size={size + 'px'}
>
  {#if isLoading}
    <div class="img-placeholder-shim" out:fade={{ duration: 180 }}></div>
  {/if}

  <img
    bind:this={imgEl}
    class="img-with-placeholder {imgClass || ''}"
    {src}
    {alt}
    {loading}
    decoding="async"
    onload={() => {
      if (lastErroredSrc === src) lastErroredSrc = null
      isLoading = false
    }}
    onerror={(e) => {
      isLoading = false
      if (lastErroredSrc !== src) {
        lastErroredSrc = src
        onerror?.(e)
      }
    }}
  />
</div>

<style>
  .img-placeholder-container {
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
    display: block;
    background-color: var(--c-bg-soft);
    font-size: 0;
    width: var(--size);
    height: var(--size);
    border: 1px solid var(--c-grid);
    transition: border-color 0.16s ease;
  }

  .img-with-placeholder {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 0;
  }

  .img-placeholder-shim {
    position: absolute;
    inset: 0;
    background-color: var(--c-bg-soft);
    background-image: linear-gradient(
      110deg,
      transparent 25%,
      color-mix(in srgb, var(--c-text) 7%, transparent) 50%,
      transparent 75%
    );
    background-size: 220% 100%;
    animation: img-shimmer 1.4s ease-in-out infinite;
    z-index: 1;
    pointer-events: none;
  }

  @keyframes img-shimmer {
    from {
      background-position: 120% 0;
    }

    to {
      background-position: -120% 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .img-placeholder-container {
      transition: none;
    }

    .img-placeholder-shim {
      animation: none;
      background-image: none;
    }
  }

  /* JS 禁用时隐藏加载占位框 */
  @media (scripting: none) {
    .img-placeholder-shim {
      display: none;
    }
  }
</style>
