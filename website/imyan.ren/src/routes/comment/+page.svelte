<script lang="ts">
  import { Terminal } from '@yanren/common'
  import { i18n } from '$lib/i18n'
  import Waline from '$lib/components/waline/waline.svelte'
</script>

<section id="comment-page">
  <h1 class="page-heading">
    <span class="section-slash">//</span>
    {i18n.t.comment_title}
  </h1>

  <Terminal title="comment / guestbook" meta="comment.imyan.ren">
    <Waline serverURL="https://comment.imyan.ren/" path="imyan.ren" />
  </Terminal>
</section>

<style>
  #comment-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 24px;
  }

  .page-heading {
    margin: 0;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 1.15rem;
    font-weight: 600;
    color: var(--c-text);
    display: inline-flex;
    align-items: baseline;
    gap: 0.35rem;
  }

  .section-slash {
    color: var(--c-neon);
  }
</style>
