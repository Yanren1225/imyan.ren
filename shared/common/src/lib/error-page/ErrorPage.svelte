<script lang="ts">
  import Terminal from '../terminal/Terminal.svelte'
  import KirbyIcon from '../easter-eggs/KirbyIcon.svelte'

  interface Props {
    status?: number | string
    message?: string
    hostname?: string
    backHref?: string
  }

  let {
    status = 404,
    message = 'Unknown Error',
    hostname = '',
    backHref = '/',
  }: Props = $props()

  const hostLabel = $derived(
    hostname
      ? hostname.replace(/^root@/, '').replace(/:~\$$/, '').trim()
      : '',
  )

  const isNotFound = $derived(String(status) === '404')
</script>

<div class="error-page">
  <Terminal title="error / {status}" meta={hostLabel}>
    <div class="error-row">
      <div class="error-mascot">
        <KirbyIcon size={64} />
      </div>
      <div class="error-body">
        <h1 class="error-code">{status}</h1>
        {#if isNotFound}
          <p class="error-quip">Kirby inhaled this page.</p>
          <p class="error-message">{message}</p>
        {:else}
          <p class="error-message">{message}</p>
        {/if}
      </div>
    </div>

    <div class="error-actions">
      <a href={backHref} class="home-link">← Return home</a>
    </div>
  </Terminal>
</div>

<style>
  .error-page {
    padding: 64px 20px;
    max-width: 560px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 60vh;
  }

  .error-row {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .error-mascot {
    flex-shrink: 0;
  }

  .error-body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .error-code {
    color: #c62828;
    font-weight: 700;
    font-size: 2rem;
    line-height: 1.1;
    margin: 0;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .error-code {
      color: #ff5f5f;
    }
  }

  :global(:root[data-theme='dark']) .error-code {
    color: #ff5f5f;
  }

  .error-quip {
    color: var(--c-neon);
    font-size: 0.92rem;
    font-weight: 600;
    margin: 0;
  }

  .error-message {
    color: var(--c-text);
    opacity: 0.72;
    font-size: 0.85rem;
    margin: 0;
  }

  .error-actions {
    padding-top: 10px;
    border-top: 1px solid var(--c-border);
    display: flex;
    justify-content: flex-start;
  }

  .home-link {
    display: inline-flex;
    align-items: center;
    padding: 6px 14px;
    border: 1px solid var(--c-neon);
    border-radius: 0;
    background: transparent;
    color: var(--c-neon);
    text-decoration: none;
    font-size: 0.875rem;
    font-weight: 600;
    transition:
      background-color 0.16s ease,
      color 0.16s ease;
  }

  .home-link:hover,
  .home-link:focus-visible {
    background: var(--c-neon);
    color: var(--c-bg);
  }

  .home-link:focus-visible {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  @media (max-width: 480px) {
    .error-row {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }
  }
</style>
