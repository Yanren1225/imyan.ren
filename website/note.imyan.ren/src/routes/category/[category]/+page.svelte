<script lang="ts">
  import type { PageData } from './$types'
  import { HoverCard, Terminal } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  let { data }: { data: PageData } = $props()
</script>

<svelte:head>
  <title>{data.category} - {i18n.t.title}</title>
</svelte:head>

<div class="container">
  <div class="terminal-header-wrapper">
    <Terminal title="note / category" meta={data.category}>
      <div class="command-nav">
        <a href="/" class="cmd-link">{i18n.t.back_home}</a>
        <span class="cmd-sep">/</span>
        <a href="/category" class="cmd-link">{i18n.t.all_categories}</a>
      </div>
      <div class="command-output">
        <h1 class="page-title">{data.category}</h1>
        <p class="command-summary">
          {i18n.t.found_notes_category
            .replace('{count}', String(data.posts.length))
            .replace(
              '{unit}',
              data.posts.length === 1 ? i18n.t.note_singular : i18n.t.note_plural,
            )
            .replace('{category}', data.category)}
        </p>
      </div>
    </Terminal>
  </div>

  <div class="post-grid">
    {#each data.posts as post}
      <HoverCard
        as="a"
        href="/post/{encodeURIComponent(post.slug)}"
        class="post-card"
      >
        <h2 class="post-title">{post.title}</h2>
        <div class="post-meta">
          <time datetime={post.date}>{post.date.slice(0, 10)}</time>
        </div>
        {#if post.excerpt}
          <p class="post-excerpt">{post.excerpt}</p>
        {/if}
        <div class="post-tags">
          {#each post.tags as tag}
            <span class="tag">#{tag}</span>
          {/each}
        </div>
      </HoverCard>
    {/each}

    {#if data.posts.length === 0}
      <p class="empty-state">{i18n.t.no_notes_category}</p>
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

  .command-nav {
    padding-bottom: 10px;
    border-bottom: 1px solid var(--c-border);
  }

  .command-output {
    color: var(--c-text);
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

  .cmd-sep {
    opacity: 0.4;
    margin: 0 6px;
  }

  .post-grid {
    display: grid;
    gap: 20px;
  }

  :global(.post-card) {
    padding: 24px;
    flex-direction: column;
    text-decoration: none;
    color: var(--c-text);
  }

  .post-title {
    font-size: 1.4rem;
    font-weight: 600;
    margin-bottom: 10px;
    transition: color 0.2s;
  }

  .post-meta {
    font-size: 0.85rem;
    color: var(--c-text);
    opacity: 0.7;
    margin-bottom: 12px;
  }

  .post-excerpt {
    margin-bottom: 16px;
    opacity: 0.9;
    line-height: 1.6;
  }

  .post-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .tag {
    font-size: 0.8rem;
    color: var(--c-neon);
  }

  .empty-state {
    text-align: center;
    padding: 40px;
    color: var(--c-text);
    opacity: 0.5;
  }
</style>
