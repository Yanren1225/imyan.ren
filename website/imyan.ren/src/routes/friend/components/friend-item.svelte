<script lang="ts">
  import { HoverCard } from '@yanren/common'
  import type { IFriendItem } from '$lib/types'
  import { createAvatar } from '@dicebear/core'
  import { pixelArt } from '@dicebear/collection'
  import ImageWithPlaceholder from '$lib/components/image-with-placeholder/image-with-placeholder.svelte'

  let props: IFriendItem = $props()

  let hasErrored = $state(false)

  const fallbackAvatar = $derived(
    createAvatar(pixelArt, {
      seed: props.name,
      scale: 85,
    }).toDataUri(),
  )

  const avatarSrc = $derived(
    !props.avatar?.trim() || hasErrored ? fallbackAvatar : props.avatar,
  )

  const handleError = () => {
    if (hasErrored) return
    hasErrored = true
  }
</script>

{#snippet cardContent()}
  <ImageWithPlaceholder
    src={avatarSrc}
    alt={props.name}
    size={50}
    onerror={handleError}
  />
  <div class="flex flex-col flex-1 min-w-0 justify-center">
    <p class="name" title={props.name}>{props.name}</p>
    <p class="desc" title={props.desc}>{props.desc}</p>
  </div>
{/snippet}

{#if props.isAccessDenied}
  <HoverCard as="div" denied class="friend-item">
    {@render cardContent()}
  </HoverCard>
{:else}
  <HoverCard
    as="a"
    href={props.link}
    target="_blank"
    rel="noopener noreferrer"
    class="friend-item"
  >
    {@render cardContent()}
  </HoverCard>
{/if}

<style>
  @media (hover: hover) {
    :global(.friend-item.is-denied:hover .name) {
      color: #ff3c3c !important;
      text-shadow: 0 0 5px #ff3c3c !important;
      text-decoration: line-through;
    }
  }

  :global(.friend-item) {
    padding: 12px 20px;
    align-items: center;
    gap: 16px;

    @media (hover: hover) {
      &:hover {
        :global(.img-placeholder-container) {
          transform: scale(1.1);
        }

        .name {
          color: var(--c-neon);
          text-shadow: 0 0 5px var(--c-neon);
        }
      }
    }

    .name {
      font-weight: bold;
      font-size: 16px;
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: all 0.3s ease;
    }

    .desc {
      font-size: 12px;
      opacity: 0.6;
      white-space: nowrap;
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
</style>
