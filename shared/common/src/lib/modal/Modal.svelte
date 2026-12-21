<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fade, scale } from 'svelte/transition'

  interface Props {
    title?: string
    content?: string
    confirmText?: string
    cancelText?: string
    type?: 'info' | 'warning' | 'error'
    isOpen?: boolean
    children?: Snippet
    onclose?: () => void
    onconfirm?: () => void
  }

  let {
    title = 'Confirm',
    content = '',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    type = 'info',
    isOpen = false,
    children,
    onclose = () => {},
    onconfirm = () => {},
  }: Props = $props()

  const titleId = $props.id()
  let dialogEl = $state<HTMLDivElement | null>(null)

  function getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.getAttribute('aria-hidden') !== 'true')
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (!isOpen) return

    if (e.key === 'Escape') {
      e.preventDefault()
      onclose()
      return
    }

    if (e.key === 'Tab' && dialogEl) {
      const focusables = getFocusableElements(dialogEl)
      if (focusables.length === 0) {
        e.preventDefault()
        dialogEl.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (e.shiftKey) {
        if (
          active === first ||
          active === dialogEl ||
          !dialogEl.contains(active)
        ) {
          e.preventDefault()
          last.focus()
        }
      } else if (active === last || !dialogEl.contains(active)) {
        e.preventDefault()
        first.focus()
      }
    }
  }

  $effect(() => {
    if (!isOpen || typeof document === 'undefined') return

    const previousActiveElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogEl?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      previousActiveElement?.focus()
    }
  })
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if isOpen}
  <div
    class="modal-overlay"
    transition:fade|global={{ duration: 200 }}
    onclick={(e) => {
      if (e.target === e.currentTarget) onclose()
    }}
    role="presentation"
  >
    <div
      bind:this={dialogEl}
      class="modal-content type-{type}"
      transition:scale|global={{ duration: 200, start: 0.95 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
    >
      <div class="modal-header">
        <h3 id={titleId} class="modal-title">{title}</h3>
        <button
          type="button"
          class="close-btn"
          onclick={onclose}
          aria-label="Close dialog"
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

      <div class="modal-body">
        {#if content}
          <p>{content}</p>
        {:else}
          {@render children?.()}
        {/if}
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-cancel" onclick={onclose}>
          {cancelText}
        </button>
        <button type="button" class="btn btn-confirm" onclick={onconfirm}>
          {confirmText}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(0 0 0 / 0.8);
  }

  .modal-content {
    width: 90%;
    max-width: 400px;
    background: var(--c-bg);
    border: 1px solid var(--c-border);
    border-radius: 0;
    box-shadow: none;
    font-family: 'Fira Code', monospace;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--c-border);
    background: var(--c-bg-soft);
  }

  .modal-title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--c-text);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: var(--c-text);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.6;
    transition: all 0.2s;
  }

  .close-btn:hover,
  .close-btn:focus-visible {
    opacity: 1;
    background: var(--c-bg-soft);
    color: var(--c-neon);
  }

  .close-btn:focus-visible,
  .btn-cancel:focus-visible,
  .btn-confirm:focus-visible {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  .modal-body {
    padding: 24px;
    color: var(--c-text);
    font-size: 0.95rem;
    background: var(--c-bg);
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px;
    border-top: 1px solid var(--c-border);
    background: var(--c-bg-soft);
  }

  .btn {
    padding: 6px 16px;
    font-size: 0.9rem;
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--c-border);
    border-radius: 0;
    font-family: inherit;
    text-transform: uppercase;
    transition:
      background-color 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }

  .btn-cancel {
    color: var(--c-text);
    border-color: var(--c-border);
  }

  .btn-cancel:hover,
  .btn-cancel:focus-visible {
    background: var(--c-text);
    border-color: var(--c-text);
    color: var(--c-bg);
  }

  .btn-confirm {
    background: transparent;
    color: var(--c-neon);
    border-color: var(--c-neon);
    font-weight: 600;
  }

  .btn-confirm:hover,
  .btn-confirm:focus-visible {
    background: var(--c-neon);
    border-color: var(--c-neon);
    color: var(--c-bg);
  }

  /* Warning Type Styling */
  .modal-content.type-warning {
    border-color: #f59e0b;
  }

  .type-warning .modal-header {
    border-color: #f59e0b;
    background: rgb(245 158 11 / 0.05);
  }

  .type-warning .modal-title {
    color: #f59e0b;
  }

  .type-warning .close-btn:hover {
    background: rgb(245 158 11 / 0.1);
    color: #f59e0b;
  }

  .type-warning .btn-confirm {
    background: transparent;
    border-color: #f59e0b;
    color: #f59e0b;
  }

  .type-warning .btn-confirm:hover,
  .type-warning .btn-confirm:focus-visible {
    background: #f59e0b;
    color: #000;
  }

  /* Error Type Styling */
  .modal-content.type-error {
    border-color: #ef4444;
  }

  .type-error .modal-header {
    border-color: #ef4444;
    background: rgb(239 68 68 / 0.05);
  }

  .type-error .modal-title {
    color: #ef4444;
  }

  .type-error .close-btn:hover {
    background: rgb(239 68 68 / 0.1);
    color: #ef4444;
  }

  .type-error .btn-confirm {
    background: transparent;
    border-color: #ef4444;
    color: #ef4444;
  }

  .type-error .btn-confirm:hover,
  .type-error .btn-confirm:focus-visible {
    background: #ef4444;
    color: white;
  }
</style>
