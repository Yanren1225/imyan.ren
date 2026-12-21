<script lang="ts">
  interface Props {
    title?: string
    meta?: string
    showStatus?: boolean
    children?: import('svelte').Snippet
    class?: string
    [key: string]: any
  }
  let {
    title = '',
    meta = '',
    showStatus = true,
    children,
    class: className,
    ...others
  }: Props = $props()
</script>

<div class="terminal-box {className || ''}" {...others}>
  {#if title || meta}
    <div class="terminal-header" aria-hidden="true">
      <span class="tui-title">{title}</span>
      {#if meta}
        <span class="tui-meta">{meta}</span>
      {:else if showStatus}
        <span class="tui-dot"></span>
      {/if}
    </div>
  {/if}
  <div class="terminal-content">
    {@render children?.()}
  </div>
</div>

<style>
  .terminal-box {
    background: var(--c-card-bg);
    box-sizing: border-box;
    border-radius: 0;
    box-shadow: none;
    width: 100%;
    border: 1px solid var(--c-border);
    font-family: 'Fira Code', 'Consolas', monospace;
    color: var(--c-text);
    position: relative;
  }

  .terminal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 6px 14px;
    border-bottom: 1px solid var(--c-border);
    background: var(--c-bg-soft);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12px;
    line-height: 1.4;
  }

  .tui-title {
    color: var(--c-text);
    opacity: 0.7;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tui-meta {
    color: var(--c-neon);
    font-size: 12px;
    flex-shrink: 0;
    opacity: 0.9;
  }

  .tui-dot {
    width: 6px;
    height: 6px;
    background: var(--c-neon);
    flex-shrink: 0;
  }

  .terminal-content {
    padding: 16px 20px;
    font-size: 15px;
    line-height: 1.6;
    word-break: break-word;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  @media (max-width: 600px) {
    .terminal-header {
      padding: 6px 12px;
    }

    .terminal-content {
      padding: 14px 16px;
      font-size: 14px;
      gap: 12px;
    }
  }
</style>
