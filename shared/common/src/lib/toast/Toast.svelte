<script lang="ts">
  import { fly, fade } from 'svelte/transition'
  import { toast } from './store.svelte'
  import type { Toast } from './store.svelte'

  interface Props {
    item: Toast
  }

  let { item }: Props = $props()

  let hovered = $state(false)
  let focused = $state(false)
  const isPaused = $derived(hovered || focused)

  let remaining = 0
  let startedAt = 0
  let lastItemId = ''
  let lastDuration = Number.NaN

  $effect(() => {
    const id = item.id
    const duration = item.duration
    const paused = isPaused

    if (id !== lastItemId || duration !== lastDuration) {
      lastItemId = id
      lastDuration = duration
      remaining = duration
    }

    if (duration <= 0 || paused) {
      return
    }

    if (remaining <= 0) {
      toast.remove(id)
      return
    }

    startedAt = Date.now()
    const timer = setTimeout(() => {
      remaining = 0
      startedAt = 0
      toast.remove(id)
    }, remaining)

    return () => {
      clearTimeout(timer)
      if (startedAt > 0) {
        remaining = Math.max(0, remaining - (Date.now() - startedAt))
        startedAt = 0
      }
    }
  })

  function handleMouseEnter() {
    hovered = true
  }

  function handleMouseLeave() {
    hovered = false
  }

  function handleFocusIn() {
    focused = true
  }

  function handleFocusOut(e: FocusEvent) {
    const currentTarget = e.currentTarget as HTMLElement
    if (!currentTarget.contains(e.relatedTarget as Node | null)) {
      focused = false
    }
  }

  function close() {
    toast.remove(item.id)
  }

  const isUrgent = $derived(item.type === 'error' || item.type === 'warning')
</script>

<div
  class="toast toast-{item.type}"
  in:fly={{ x: 20, duration: 300 }}
  out:fade={{ duration: 200 }}
  onmouseenter={handleMouseEnter}
  onmouseleave={handleMouseLeave}
  onfocusin={handleFocusIn}
  onfocusout={handleFocusOut}
  role={isUrgent ? 'alert' : 'status'}
  aria-live={isUrgent ? 'assertive' : 'polite'}
>
  <div class="toast-content">
    <div class="icon">
      {#if item.type === 'success'}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      {:else if item.type === 'warning'}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      {:else if item.type === 'error'}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </svg>
      {:else}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      {/if}
    </div>
    <div class="message">{item.message}</div>
    <button
      type="button"
      class="close-btn"
      onclick={close}
      aria-label="Close notification"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    </button>
  </div>
  {#if item.duration > 0}
    <div
      class="progress-bar"
      class:paused={isPaused}
      style:animation-duration="{item.duration}ms"
    ></div>
  {/if}
</div>

<style>
  .toast {
    position: relative;
    width: 300px;
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    margin-bottom: 10px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.3);
    overflow: hidden;
    pointer-events: auto;
    font-family: 'Fira Code', monospace;
  }

  .toast-content {
    display: flex;
    align-items: center;
    padding: 12px 16px;
    gap: 12px;
  }

  .message {
    flex: 1;
    font-size: 0.9rem;
    color: var(--c-text);
  }

  .icon {
    color: var(--c-neon);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: var(--c-text);
    opacity: 0.5;
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.2s;
  }

  .close-btn:hover,
  .close-btn:focus-visible {
    opacity: 1;
  }

  .close-btn:focus-visible {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  .progress-bar {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 3px;
    background: var(--c-neon);
    opacity: 0.7;
    transform-origin: left;
    animation-name: toast-progress;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
  }

  .progress-bar.paused {
    animation-play-state: paused;
  }

  @keyframes toast-progress {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }

  /* Type variants */
  .toast-warning {
    border-color: #f59e0b;
  }
  .toast-warning .icon {
    color: #f59e0b;
  }
  .toast-warning .progress-bar {
    background: #f59e0b;
  }

  .toast-error {
    border-color: #ef4444;
  }
  .toast-error .icon {
    color: #ef4444;
  }
  .toast-error .progress-bar {
    background: #ef4444;
  }
</style>
