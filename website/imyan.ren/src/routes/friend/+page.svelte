<script lang="ts">
  import { Terminal } from '@yanren/common'
  import ScrollReveal from '$lib/components/scroll-reveal/scroll-reveal.svelte'
  import FriendItem from './components/friend-item.svelte'
  import { i18n } from '$lib/i18n'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()

  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  const myInfo = $derived({
    name: i18n.t.yanren,
    websiteName: i18n.locale === 'zh-cn' ? '我是炎忍' : "I'm Yanren",
    link: 'https://imyan.ren',
    avatar: 'https://github.com/yanren1225.png',
    descr: i18n.t.my_friend_descr,
  })

  const getDescription = (key?: string) => {
    if (key === 'isAccessDenied') {
      return i18n.t.access_denied
    }
    return i18n.t.friend_list
  }

  async function copyProfile() {
    const text = [
      `${i18n.t.friend_info.name}: ${myInfo.name}`,
      `${i18n.t.friend_info.site_name}: ${myInfo.websiteName}`,
      `${i18n.t.friend_info.address}: ${myInfo.link}`,
      `${i18n.t.friend_info.avatar}: ${myInfo.avatar}`,
      `${i18n.t.friend_info.description}: ${myInfo.descr}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }
</script>

<div id="friend">
  <div class="friend-part">
    <h1 class="friend-desc"><span class="section-slash">//</span> {i18n.t.my_friend}</h1>

    <Terminal title="friend / profile" meta="imyan.ren">
      <div class="profile-layout">
        <div class="info-list">
          <div class="info-item">
            <span class="label">{i18n.t.friend_info.name}</span>
            <span class="value">{myInfo.name}</span>
          </div>

          <div class="info-item">
            <span class="label">{i18n.t.friend_info.site_name}</span>
            <span class="value">{myInfo.websiteName}</span>
          </div>

          <div class="info-item">
            <span class="label">{i18n.t.friend_info.address}</span>
            <span class="value url-text">{myInfo.link}</span>
          </div>

          <div class="info-item">
            <span class="label">{i18n.t.friend_info.avatar}</span>
            <span class="value url-text">{myInfo.avatar}</span>
          </div>

          <div class="info-item">
            <span class="label">{i18n.t.friend_info.description}</span>
            <span class="value">{myInfo.descr}</span>
          </div>
        </div>

        <button type="button" class="copy-btn" onclick={copyProfile}>
          {#if copied}
            {i18n.locale === 'zh-cn' ? '已复制' : 'Copied'}
          {:else}
            {i18n.locale === 'zh-cn' ? '复制信息' : 'Copy info'}
          {/if}
        </button>
      </div>
    </Terminal>
  </div>

  {#each data.friendData as item}
    <div class="friend-part">
      <h2 class="friend-desc"><span class="section-slash">//</span> {getDescription(item.class_desc)}</h2>
      <div class="friends-box">
        {#each item.link_list as friend, index}
          <ScrollReveal delay={Math.min(index * 30, 150)}>
            <FriendItem
              {...friend}
              isAccessDenied={item.class_desc === 'isAccessDenied'}
            />
          </ScrollReveal>
        {/each}
      </div>
    </div>
  {/each}
</div>

<style>
  #friend {
    display: flex;
    flex-direction: column;
    gap: 36px;

    .friends-box {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-gap: 16px;

      @media (max-width: 1000px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      @media (max-width: 600px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .friend-part {
      display: flex;
      flex-direction: column;
      gap: 16px;

      .friend-desc {
        margin: 0;
        font-family: 'Fira Code', 'Consolas', monospace;
        font-size: 1.15rem;
        color: var(--c-text);
        font-weight: 600;
      }

      .section-slash {
        color: var(--c-neon);
        margin-right: 0.25rem;
      }
    }

    .profile-layout {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;

      @media (max-width: 600px) {
        flex-direction: column;
        align-items: stretch;
      }
    }

    .info-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-width: 0;
    }

    .info-item {
      display: flex;
      align-items: baseline;
      gap: 14px;
      font-size: 14px;

      @media (max-width: 600px) {
        flex-direction: column;
        gap: 2px;
      }
    }

    .label {
      min-width: 78px;
      color: var(--c-text);
      opacity: 0.6;
      font-weight: 500;
      flex-shrink: 0;
    }

    .value {
      color: var(--c-text);
      opacity: 0.92;
      line-height: 1.5;
    }

    .url-text {
      word-break: break-all;
      user-select: all;
    }

    .copy-btn {
      padding: 6px 14px;
      border: 1px solid var(--c-neon);
      border-radius: 0;
      background: transparent;
      color: var(--c-neon);
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition:
        background-color 0.16s ease,
        color 0.16s ease;
    }

    .copy-btn:hover,
    .copy-btn:focus-visible {
      background: var(--c-neon);
      color: var(--c-bg);
    }

    .copy-btn:focus-visible {
      outline: 2px solid var(--c-neon);
      outline-offset: 2px;
    }
  }
</style>
