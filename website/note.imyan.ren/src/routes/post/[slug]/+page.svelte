<script lang="ts">
  import type { PageData } from './$types'
  import { MarkdownBody, Terminal, TerminalPrompt } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  let { data }: { data: PageData } = $props()
</script>

<svelte:head>
  <title>{data.post.title} - {i18n.t.title}</title>
  {#if data.post.hidden}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

<div class="post-container">
  <div class="terminal-header-wrapper">
    <Terminal>
      <TerminalPrompt hostname="root@note.imyan.ren:~$">
        <a href="/" class="cmd-link">cd ~</a>
      </TerminalPrompt>
      <TerminalPrompt hostname="root@note.imyan.ren:~$"
        >cat {data.post.slug}.md</TerminalPrompt
      >
      <div class="file-info">
        <div class="meta-line">
          <span class="meta-label">Title:</span>
          <span class="meta-value">{data.post.title}</span>
        </div>
        <div class="meta-line">
          <span class="meta-label">Date:</span>
          <span class="meta-value"
            >{new Date(data.post.date).toISOString().split('T')[0]}</span
          >
        </div>
        <div class="meta-line">
          <span class="meta-label">Category:</span>
          {#if data.hasPublicCategory}
            <a
              href="/category/{encodeURIComponent(data.post.category)}"
              class="meta-link">{data.post.category}</a
            >
          {:else}
            <span class="meta-value">{data.post.category}</span>
          {/if}
        </div>
        <div class="meta-line separator">---</div>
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
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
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

  .separator {
    color: var(--c-grid);
    margin-top: 10px;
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
