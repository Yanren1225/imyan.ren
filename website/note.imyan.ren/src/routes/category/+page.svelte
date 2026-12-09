<script lang="ts">
  import type { PageData } from './$types'
  import { HoverCard, Terminal, TerminalPrompt } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  let { data }: { data: PageData } = $props()
</script>

<svelte:head>
  <title>{i18n.t.all_categories} - {i18n.t.title}</title>
</svelte:head>

<div class="container">
  <div class="terminal-header-wrapper">
    <Terminal>
      <TerminalPrompt hostname="root@note.imyan.ren:~$">
        <a href="/" class="cmd-link">cd ~</a>
      </TerminalPrompt>
      <TerminalPrompt hostname="root@note.imyan.ren:~$"
        >{i18n.t.list_categories}</TerminalPrompt
      >
      <div class="command-output">
        <h1 class="page-title">{i18n.t.all_categories}</h1>
        <p class="command-summary">
          {i18n.t.found_categories.replace(
            '{count}',
            String(data.categories.length),
          )}
        </p>
      </div>
    </Terminal>
  </div>

  <div class="category-grid">
    {#each data.categories as category}
      <HoverCard
        as="a"
        href="/category/{encodeURIComponent(category.name)}"
        class="category-card"
      >
        <h2 class="category-name">{category.name}/</h2>
        <span class="category-count">
          {i18n.t.notes_count.replace('{count}', String(category.count))}
        </span>
      </HoverCard>
    {/each}

    {#if data.categories.length === 0}
      <p class="empty-state">{i18n.t.no_categories}</p>
    {/if}
  </div>
</div>

<style>
  .container {
    width: 100%;
  }

  .terminal-header-wrapper {
    margin-bottom: 40px;
  }

  .command-output {
    color: var(--c-text);
    padding-left: 20px;
    margin-top: 5px;
  }

  .page-title {
    font-size: 1.4rem;
    font-weight: 600;
    color: var(--c-neon);
    margin: 0 0 4px;
  }

  .command-summary {
    opacity: 0.7;
    margin: 0;
  }

  .cmd-link {
    color: var(--c-neon);
    text-decoration: underline;
    text-decoration-style: dashed;
  }

  .cmd-link:hover {
    text-decoration-style: solid;
  }

  .category-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 20px;
  }

  :global(.category-card) {
    padding: 24px;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    color: var(--c-text);
  }

  .category-name {
    font-family: 'Fira Code', monospace;
    font-size: 1.2rem;
    font-weight: 600;
    color: var(--c-neon);
    margin: 0;
  }

  .category-count {
    font-family: 'Fira Code', monospace;
    font-size: 0.85rem;
    color: var(--c-text);
    opacity: 0.7;
  }

  .empty-state {
    grid-column: 1 / -1;
    text-align: center;
    padding: 40px;
    color: var(--c-text);
    opacity: 0.5;
  }
</style>
