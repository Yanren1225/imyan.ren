<script lang="ts">
  import type { PageData } from './$types'
  import { MarkdownBody, Terminal } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  let { data }: { data: PageData } = $props()
</script>

<svelte:head>
  {#if data.post.hidden}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

<div class="post-container">
  <div class="terminal-header-wrapper">
    <Terminal title="note / post" meta="{data.post.slug}.md">
      <div class="post-nav-row">
        <a href="/" class="cmd-link">{i18n.t.back_home}</a>
      </div>
      <div class="file-info">
        <div class="meta-line">
          <span class="meta-label">{i18n.t.label_title}</span>
          <span class="meta-value">{data.post.title}</span>
        </div>
        <div class="meta-line">
          <span class="meta-label">{i18n.t.label_date}</span>
          <span class="meta-value"
            >{new Date(data.post.date).toISOString().split('T')[0]}</span
          >
        </div>
        <div class="meta-line">
          <span class="meta-label">{i18n.t.label_category}</span>
          {#if data.hasPublicCategory}
            <a
              href="/category/{encodeURIComponent(data.post.category)}"
              class="meta-link">{data.post.category}</a
            >
          {:else}
            <span class="meta-value">{data.post.category}</span>
          {/if}
        </div>
      </div>
    </Terminal>
  </div>

  <MarkdownBody>
    {@html data.post.content}
  </MarkdownBody>

  {#if data.post.tags && data.post.tags.length > 0}
    <div class="post-footer">
      <div class="tags">
        {#each data.post.tags as tag}
          <span class="tag">#{tag}</span>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .post-container {
    width: 100%;
    margin: 0 auto;
  }

  .terminal-header-wrapper {
    margin-bottom: 40px;
  }

  .file-info {
    font-family: 'Fira Code', monospace;
    color: var(--c-text);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .post-nav-row {
    padding-bottom: 10px;
    border-bottom: 1px solid var(--c-border);
  }

  .meta-line {
    display: flex;
    gap: 10px;
  }

  .meta-label {
    opacity: 0.6;
    min-width: 80px;
  }

  .meta-value {
    color: var(--c-neon);
  }

  .meta-link {
    color: var(--c-neon);
    text-decoration: underline;
    text-decoration-style: dashed;
  }

  .meta-link:hover {
    text-decoration-style: solid;
  }

  .cmd-link {
    color: var(--c-neon);
    text-decoration: underline;
    text-decoration-style: dashed;
  }

  .cmd-link:hover {
    text-decoration-style: solid;
  }

  .post-footer {
    margin-top: 60px;
    padding-top: 30px;
    border-top: 1px solid var(--c-bg-soft);
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .tag {
    color: var(--c-text);
    opacity: 0.6;
    font-size: 0.9rem;
  }
</style>
