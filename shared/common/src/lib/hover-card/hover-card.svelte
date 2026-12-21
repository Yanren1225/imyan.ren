<script lang="ts">
  import MouseFollow from '../mouse/mouse-follow/mouse-follow.svelte'
  import MouseLight from '../mouse/mouse-light/mouse-light.svelte'

  interface Props {
    as?: string
    enableTopBar?: boolean
    enableCorners?: boolean
    enableLift?: boolean
    enableLight?: boolean
    intensity?: number
    denied?: boolean
    class?: string
    children?: import('svelte').Snippet
    [key: string]: any
  }

  let {
    as: tag = 'div',
    enableTopBar = false,
    enableCorners = true,
    enableLift = false,
    enableLight = true,
    intensity = 1,
    denied = false,
    class: className,
    children,
    ...others
  }: Props = $props()
</script>

{#snippet inner()}
  {#if enableCorners && !denied}
    <span class="hc-corner hc-tl" aria-hidden="true"></span>
    <span class="hc-corner hc-tr" aria-hidden="true"></span>
    <span class="hc-corner hc-bl" aria-hidden="true"></span>
    <span class="hc-corner hc-br" aria-hidden="true"></span>
  {/if}
  {@render children?.()}
{/snippet}

{#snippet content()}
  {@const finalClass = `hover-card-container ${className || ''} ${enableTopBar ? 'has-top-bar' : ''} ${enableCorners && !denied ? 'has-corners' : ''} ${enableLift ? 'has-lift' : ''} ${denied ? 'is-denied' : ''}`}
  {#if enableLight}
    <MouseLight
      as={tag}
      class={finalClass}
      aria-disabled={denied || undefined}
      {...others}
    >
      {@render inner()}
    </MouseLight>
  {:else}
    <svelte:element
      this={tag}
      class={finalClass}
      aria-disabled={denied || undefined}
      {...others}
    >
      {@render inner()}
    </svelte:element>
  {/if}
{/snippet}

{#if intensity > 0 && !denied}
  <MouseFollow {intensity}>
    {@render content()}
  </MouseFollow>
{:else}
  {@render content()}
{/if}

<style>
  :global(.hover-card-container) {
    display: flex;
    background-color: var(--c-card-bg);
    border-radius: 0;
    box-shadow: none;
    transition:
      border-color 0.18s ease-out,
      background-color 0.18s ease-out,
      color 0.18s ease-out,
      transform 0.18s ease-out;
    border: 1px solid var(--c-border);
    position: relative;
    overflow: hidden;
    text-decoration: none;
    color: var(--c-text);

    @media (hover: hover) {
      &:hover {
        color: var(--c-text);
      }
    }
  }

  /* --- Corner Brackets (B) --- */
  :global(.hover-card-container .hc-corner) {
    position: absolute;
    width: 8px;
    height: 8px;
    pointer-events: none;
    opacity: 0;
    z-index: 2;
    transition: opacity 0.18s ease-out;
  }

  :global(.hover-card-container .hc-tl) {
    top: 0;
    left: 0;
    border-top: 2px solid var(--c-neon);
    border-left: 2px solid var(--c-neon);
  }

  :global(.hover-card-container .hc-tr) {
    top: 0;
    right: 0;
    border-top: 2px solid var(--c-neon);
    border-right: 2px solid var(--c-neon);
  }

  :global(.hover-card-container .hc-bl) {
    bottom: 0;
    left: 0;
    border-bottom: 2px solid var(--c-neon);
    border-left: 2px solid var(--c-neon);
  }

  :global(.hover-card-container .hc-br) {
    bottom: 0;
    right: 0;
    border-bottom: 2px solid var(--c-neon);
    border-right: 2px solid var(--c-neon);
  }

  /* --- Optional Top Bar (legacy opt-in) --- */
  :global(.hover-card-container.has-top-bar)::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 2px;
    background-color: var(--c-neon);
    transition: width 0.25s ease;
  }

  @media (hover: hover) {
    :global(.hover-card-container.has-top-bar):hover::before {
      width: 100%;
    }
  }

  /* --- Hover & Focus States (Zero Shadow) --- */
  @media (hover: hover) {
    :global(.hover-card-container):hover {
      background-color: var(--c-card-bg-hover);
      border-color: var(--c-neon);
    }

    :global(.hover-card-container.has-corners):hover .hc-corner {
      opacity: 1;
    }

    :global(.hover-card-container.has-lift):hover {
      transform: translateY(-2px);
    }
  }

  :global(.hover-card-container.has-corners):focus-visible .hc-corner {
    opacity: 1;
  }

  /* --- Access Denied State --- */
  :global(.hover-card-container.is-denied) {
    opacity: 0.7;
    border-color: #ff3c3c !important;
    background: repeating-linear-gradient(
      45deg,
      rgb(255 60 60 / 0.05),
      rgb(255 60 60 / 0.05) 10px,
      rgb(0 0 0 / 0.05) 10px,
      rgb(0 0 0 / 0.05) 20px
    );
    cursor: not-allowed;

    @media (hover: hover) {
      &:hover {
        transform: none !important;
        box-shadow: none !important;
        background-color: transparent !important;
        border-color: #ff3c3c !important;
      }
    }

    :global(img) {
      filter: grayscale(100%) contrast(1.2) !important;
      border-color: #ff3c3c !important;
    }
  }

  :global(.hover-card-container):focus-visible {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  :global(.hover-card-container.is-denied):focus-visible {
    outline-color: #ff3c3c;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.hover-card-container),
    :global(.hover-card-container .hc-corner),
    :global(.hover-card-container.has-top-bar)::before {
      transition: none;
    }

    :global(.hover-card-container.has-lift):hover {
      transform: none;
    }
  }
</style>
