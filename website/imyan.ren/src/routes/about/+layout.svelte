<script lang="ts">
  import { MarkdownBody } from '@yanren/common'
  import { i18n } from '$lib/i18n'
  import mascot from '$assets/favicon.svg'

  let { children } = $props()
</script>

<MarkdownBody>
  <div class="about-mascot">
    <img
      src={mascot}
      alt={i18n.locale === 'zh-cn' ? '炎忍的像素绿卡比形象' : "Yanren's pixel green Kirby mascot"}
      width="84"
      height="84"
      class="mascot-img"
    />
    <div class="mascot-callout" aria-hidden="true">
      <svg
        class="mascot-arrow"
        width="28"
        height="22"
        viewBox="0 0 28 22"
        fill="none"
      >
        <path
          d="M27 5 H15 V15 H5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="square"
          stroke-linejoin="miter"
        />
        <path
          d="M9 11 L4 15 L9 19"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="square"
          stroke-linejoin="miter"
        />
      </svg>
      <span class="mascot-label font-mono">
        {i18n.locale === 'zh-cn' ? '这是我' : 'this is me'}
      </span>
    </div>
  </div>

  {@render children()}
</MarkdownBody>

<style>
  .about-mascot {
    display: flex;
    align-items: flex-start;
    margin-bottom: 0.75rem;
  }

  .mascot-img {
    width: 84px;
    height: 84px;
    display: block;
    flex-shrink: 0;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
    border-radius: 0 !important;
  }

  .mascot-callout {
    display: flex;
    align-items: flex-start;
    margin-top: 6px;
    margin-left: -4px;
    color: var(--c-neon);
  }

  .mascot-arrow {
    margin-top: 8px;
    flex-shrink: 0;
  }

  .mascot-label {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border: 1px solid var(--c-neon);
    border-radius: 0;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.25;
    white-space: nowrap;
  }

  :global(.markdown-body .about-mascot + h1) {
    margin-top: 0.5rem;
  }
</style>
