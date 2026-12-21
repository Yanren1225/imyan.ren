<script lang="ts">
  import { HoverCard } from '@yanren/common'
  import type { IFriendItem } from '$lib/types'
  import { i18n } from '$lib/i18n'
  import { createAvatar } from '@dicebear/core'
  import { pixelArt } from '@dicebear/collection'
  import ImageWithPlaceholder from '$lib/components/image-with-placeholder/image-with-placeholder.svelte'

  let props: IFriendItem = $props()

  let hasErrored = $state(false)

  function getHostname(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '')
    } catch {
      return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    }
  }

  const fallbackAvatar = $derived(
    createAvatar(pixelArt, {
      seed: props.name,
      scale: 85,
    }).toDataUri(),
  )

  const avatarSrc = $derived(
    !props.avatar?.trim() || hasErrored ? fallbackAvatar : props.avatar,
  )

  const descText = $derived(props.desc?.trim() || '')
  const hostname = $derived(getHostname(props.link))
  const subtitle = $derived(descText || hostname)
  const isFallbackHost = $derived(!descText)

  const handleError = () => {
    if (hasErrored) return
    hasErrored = true
  }
</script>

{#if props.isAccessDenied}
  <div class="friend-denied" aria-disabled="true">
    <ImageWithPlaceholder
      src={avatarSrc}
      alt={props.name}
      size={36}
      class="denied-avatar"
      onerror={handleError}
    />
    <div class="friend-meta">
      <p class="name" title={props.name}>{props.name}</p>
      <p class="desc is-host" title={hostname}>{hostname}</p>
    </div>
    <span class="offline-tag">
      <span class="offline-dot" aria-hidden="true"></span>
      {i18n.t.friend_offline}
    </span>
  </div>
{:else}
  <HoverCard
    as="a"
    href={props.link}
    target="_blank"
    rel="noopener noreferrer"
    class="friend-item"
  >
    <ImageWithPlaceholder
      src={avatarSrc}
      alt={props.name}
      size={48}
      class="friend-avatar"
      onerror={handleError}
    />
    <div class="friend-meta">
      <p class="name" title={props.name}>{props.name}</p>
      <p class="desc" class:is-host={isFallbackHost} title={subtitle}>
        {subtitle}
      </p>
    </div>
    <span class="ext-arrow" aria-hidden="true">↗</span>
  </HoverCard>
{/if}

<style>
  .friend-meta {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    justify-content: center;
    gap: 2px;
  }

  .name {
    margin: 0;
    font-weight: 600;
    font-size: 15px;
    line-height: 1.35;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.16s ease;
  }

  .desc {
    margin: 0;
    font-size: 12px;
    opacity: 0.68;
    white-space: nowrap;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .desc.is-host {
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11px;
    opacity: 0.52;
  }

  .ext-arrow {
    flex-shrink: 0;
    align-self: flex-start;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 12px;
    line-height: 1;
    color: var(--c-text);
    opacity: 0.25;
    transition:
      opacity 0.16s ease,
      color 0.16s ease,
      transform 0.16s ease;
  }

  :global(.friend-item) {
    box-sizing: border-box;
    padding: 12px 16px;
    align-items: center;
    gap: 14px;
    height: 100%;
  }

  :global(.friend-item .friend-avatar) {
    flex-shrink: 0;
    border-color: var(--c-border);
    transition: border-color 0.16s ease;
  }

  @media (hover: hover) {
    :global(.friend-item:hover) {
      :global(.friend-avatar) {
        border-color: var(--c-neon);
      }

      .name {
        color: var(--c-neon);
      }

      .ext-arrow {
        opacity: 1;
        color: var(--c-neon);
        transform: translate(1px, -1px);
      }
    }
  }

  :global(.friend-item:focus-visible) {
    :global(.friend-avatar) {
      border-color: var(--c-neon);
    }

    .name {
      color: var(--c-neon);
    }

    .ext-arrow {
      opacity: 1;
      color: var(--c-neon);
    }
  }

  /* Restrained greyscale archive row for offline links */
  .friend-denied {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border: 1px dashed var(--c-border);
    border-radius: 0;
    background-color: var(--c-bg-soft);
    color: var(--c-text);
    opacity: 0.68;
    height: 100%;
    cursor: default;
  }

  :global(.friend-denied .denied-avatar) {
    flex-shrink: 0;
    border-color: var(--c-border);
  }

  :global(.friend-denied .denied-avatar img) {
    filter: grayscale(100%);
    opacity: 0.72;
  }

  .friend-denied .name {
    font-size: 13px;
    font-weight: 500;
    text-decoration: line-through;
    opacity: 0.85;
  }

  .offline-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 11px;
    opacity: 0.62;
    letter-spacing: 0.02em;
  }

  .offline-dot {
    width: 6px;
    height: 6px;
    background-color: #ef4444;
    border-radius: 0;
    opacity: 0.8;
  }

  @media (prefers-reduced-motion: reduce) {
    .name,
    .ext-arrow,
    :global(.friend-item .friend-avatar) {
      transition: none;
    }
  }
</style>
