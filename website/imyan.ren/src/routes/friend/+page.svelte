<script lang="ts">
  import { onDestroy } from 'svelte'
  import { Terminal } from '@yanren/common'
  import ScrollReveal from '$lib/components/scroll-reveal/scroll-reveal.svelte'
  import ImageWithPlaceholder from '$lib/components/image-with-placeholder/image-with-placeholder.svelte'
  import FriendItem from './components/friend-item.svelte'
  import { i18n } from '$lib/i18n'
  import type { PageData } from './$types'

  type CopyFormat = 'text' | 'json' | 'md'

  let { data }: { data: PageData } = $props()

  let copyFormat = $state<CopyFormat>('text')
  let copied = $state(false)
  let copiedField = $state<string | null>(null)
  let showDenied = $state(false)
  let lastRandomLink = $state<string | null>(null)

  let copyTimer: ReturnType<typeof setTimeout> | undefined
  let fieldTimer: ReturnType<typeof setTimeout> | undefined

  onDestroy(() => {
    if (copyTimer) clearTimeout(copyTimer)
    if (fieldTimer) clearTimeout(fieldTimer)
  })

  const myInfo = $derived({
    name: i18n.t.yanren,
    websiteName: i18n.locale === 'zh-cn' ? '我是炎忍' : "I'm Yanren",
    link: 'https://imyan.ren',
    avatar: 'https://github.com/yanren1225.png',
    descr: i18n.t.my_friend_descr,
  })

  const profileFields = $derived([
    { key: 'name', label: i18n.t.friend_info.name, value: myInfo.name, isUrl: false },
    { key: 'site', label: i18n.t.friend_info.site_name, value: myInfo.websiteName, isUrl: false },
    { key: 'link', label: i18n.t.friend_info.address, value: myInfo.link, isUrl: true },
    { key: 'avatar', label: i18n.t.friend_info.avatar, value: myInfo.avatar, isUrl: true },
    { key: 'descr', label: i18n.t.friend_info.description, value: myInfo.descr, isUrl: false },
  ])

  const formatOptions: { id: CopyFormat; label: string }[] = [
    { id: 'text', label: 'Text' },
    { id: 'json', label: 'JSON' },
    { id: 'md', label: 'MD' },
  ]

  const activeFriends = $derived(
    data.friendData
      .filter((group) => group.class_desc !== 'isAccessDenied')
      .flatMap((group) => group.link_list),
  )

  const getDescription = (key?: string) => {
    if (key === 'isAccessDenied') {
      return i18n.t.access_denied
    }
    return i18n.t.friend_list
  }

  function buildProfileText(format: CopyFormat): string {
    if (format === 'json') {
      return JSON.stringify(
        {
          name: myInfo.websiteName,
          author: myInfo.name,
          link: myInfo.link,
          avatar: myInfo.avatar,
          desc: myInfo.descr,
        },
        null,
        2,
      )
    }

    if (format === 'md') {
      return `- [${myInfo.websiteName}](${myInfo.link}) — ${myInfo.descr}`
    }

    return [
      `${i18n.t.friend_info.name}: ${myInfo.name}`,
      `${i18n.t.friend_info.site_name}: ${myInfo.websiteName}`,
      `${i18n.t.friend_info.address}: ${myInfo.link}`,
      `${i18n.t.friend_info.avatar}: ${myInfo.avatar}`,
      `${i18n.t.friend_info.description}: ${myInfo.descr}`,
    ].join('\n')
  }

  async function copyProfile() {
    try {
      await navigator.clipboard.writeText(buildProfileText(copyFormat))
      copied = true
      if (copyTimer) clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied = false
      }, 1800)
    } catch {
      copied = false
    }
  }

  async function copyField(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      copiedField = key
      if (fieldTimer) clearTimeout(fieldTimer)
      fieldTimer = setTimeout(() => {
        copiedField = null
      }, 1400)
    } catch {
      copiedField = null
    }
  }

  function openRandomFriend() {
    if (activeFriends.length === 0) return
    const pool =
      activeFriends.length > 1
        ? activeFriends.filter((item) => item.link !== lastRandomLink)
        : activeFriends
    const pick = pool[Math.floor(Math.random() * pool.length)]
    lastRandomLink = pick.link
    window.open(pick.link, '_blank', 'noopener,noreferrer')
  }
</script>

<div id="friend">
  <div class="friend-part">
    <h1 class="friend-desc"><span class="section-slash">//</span> {i18n.t.my_friend}</h1>

    <Terminal title="friend / profile" meta="imyan.ren">
      <div class="profile-layout">
        <div class="profile-avatar-wrap">
          <ImageWithPlaceholder
            src={myInfo.avatar}
            alt={myInfo.name}
            size={64}
            loading="eager"
            class="profile-avatar"
          />
        </div>

        <div class="profile-main">
          <div class="info-list">
            {#each profileFields as field (field.key)}
              <button
                type="button"
                class="info-row"
                class:is-copied={copiedField === field.key}
                title={i18n.t.friend_copy}
                onclick={() => copyField(field.key, field.value)}
              >
                <span class="label">{field.label}</span>
                <span class="value" class:url-text={field.isUrl}>{field.value}</span>
                <span class="row-hint" aria-live="polite">
                  {copiedField === field.key ? i18n.t.friend_copied : i18n.t.friend_copy}
                </span>
              </button>
            {/each}
          </div>
        </div>

        <div class="profile-actions">
          <div class="format-tabs" role="group" aria-label="Copy format">
            {#each formatOptions as opt (opt.id)}
              <button
                type="button"
                class="format-tab"
                class:is-active={copyFormat === opt.id}
                aria-pressed={copyFormat === opt.id}
                onclick={() => (copyFormat = opt.id)}
              >
                {opt.label}
              </button>
            {/each}
          </div>

          <button type="button" class="action-btn is-primary" onclick={copyProfile}>
            {copied ? i18n.t.friend_copied : i18n.t.friend_copy}
          </button>
        </div>
      </div>

      <div class="profile-footer">
        <span class="apply-note">
          {i18n.t.friend_apply_prefix}
          <a href="/comment" class="apply-link">/var/log</a>{i18n.t.friend_apply_suffix}
        </span>
      </div>
    </Terminal>
  </div>

  {#each data.friendData as item}
    {@const isDeniedGroup = item.class_desc === 'isAccessDenied'}
    <div class="friend-part">
      <div class="section-head">
        <h2 class="friend-desc" class:is-muted={isDeniedGroup}>
          <span class="section-slash" class:is-muted={isDeniedGroup}>//</span>
          {getDescription(item.class_desc)}
          <span class="section-count">[{item.link_list.length}]</span>
        </h2>

        {#if isDeniedGroup}
          <button
            type="button"
            class="action-btn is-subtle"
            aria-expanded={showDenied}
            aria-controls="denied-friends-list"
            onclick={() => (showDenied = !showDenied)}
          >
            {showDenied ? i18n.t.friend_collapse : i18n.t.friend_expand}
          </button>
        {:else if item.link_list.length > 0}
          <button
            type="button"
            class="action-btn"
            onclick={openRandomFriend}
          >
            {i18n.t.friend_random} ↗
          </button>
        {/if}
      </div>

      {#if !isDeniedGroup}
        <div class="friends-box">
          {#each item.link_list as friend, index (friend.link)}
            <ScrollReveal delay={Math.min(index * 24, 140)}>
              <FriendItem {...friend} />
            </ScrollReveal>
          {/each}
        </div>
      {:else if showDenied}
        <div id="denied-friends-list" class="friends-box is-denied-grid">
          {#each item.link_list as friend (friend.link)}
            <FriendItem {...friend} isAccessDenied={true} />
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>

<style>
  #friend {
    display: flex;
    flex-direction: column;
    gap: 36px;

    .friend-part {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .friend-desc {
      margin: 0;
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 1.15rem;
      color: var(--c-text);
      font-weight: 600;
      display: inline-flex;
      align-items: baseline;
      gap: 0.35rem;
    }

    .friend-desc.is-muted {
      opacity: 0.72;
      font-size: 1rem;
    }

    .section-slash {
      color: var(--c-neon);
    }

    .section-slash.is-muted {
      color: var(--c-text);
      opacity: 0.55;
    }

    .section-count {
      font-size: 0.85em;
      font-weight: 400;
      opacity: 0.52;
    }

    .friends-box {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;

      @media (max-width: 1000px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      @media (max-width: 600px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .friends-box.is-denied-grid {
      gap: 10px;
    }

    .profile-layout {
      display: flex;
      align-items: flex-start;
      gap: 20px;

      @media (max-width: 720px) {
        flex-direction: column;
        align-items: stretch;
        gap: 16px;
      }
    }

    .profile-avatar-wrap {
      flex-shrink: 0;
      padding-top: 2px;
    }

    :global(.profile-avatar) {
      border-color: var(--c-border);
    }

    .profile-main {
      flex: 1;
      min-width: 0;
    }

    .info-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .info-row {
      display: flex;
      align-items: baseline;
      gap: 12px;
      width: calc(100% + 16px);
      padding: 5px 8px;
      margin: 0 -8px;
      border: 1px solid transparent;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 14px;
      text-align: left;
      cursor: pointer;
      transition:
        background-color 0.14s ease,
        border-color 0.14s ease;

      @media (max-width: 600px) {
        flex-wrap: wrap;
        gap: 2px 10px;
      }
    }

    .info-row:hover,
    .info-row:focus-visible {
      background-color: var(--c-bg-soft);
      border-color: var(--c-border);
    }

    .info-row:focus-visible {
      outline: 2px solid var(--c-neon);
      outline-offset: 1px;
    }

    .info-row.is-copied {
      border-color: var(--c-neon);
    }

    .label {
      min-width: 84px;
      color: var(--c-text);
      opacity: 0.58;
      font-weight: 500;
      flex-shrink: 0;
    }

    .value {
      flex: 1;
      min-width: 0;
      color: var(--c-text);
      opacity: 0.92;
      line-height: 1.45;
    }

    .url-text {
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 12.5px;
      word-break: break-all;
    }

    .row-hint {
      flex-shrink: 0;
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 11px;
      color: var(--c-neon);
      opacity: 0;
      transition: opacity 0.14s ease;
    }

    .info-row:hover .row-hint,
    .info-row:focus-visible .row-hint,
    .info-row.is-copied .row-hint {
      opacity: 1;
    }

    @media (max-width: 600px) {
      .info-row .row-hint {
        display: none;
      }

      .info-row.is-copied .row-hint {
        display: inline;
        opacity: 1;
      }
    }

    .profile-actions {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      flex-shrink: 0;

      @media (max-width: 720px) {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    .format-tabs {
      display: inline-flex;
      border: 1px solid var(--c-border);
      border-radius: 0;
    }

    .format-tab {
      padding: 4px 9px;
      border: 0;
      border-right: 1px solid var(--c-border);
      border-radius: 0;
      background: transparent;
      color: var(--c-text);
      opacity: 0.68;
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      transition:
        background-color 0.14s ease,
        color 0.14s ease,
        opacity 0.14s ease;
    }

    .format-tab:last-child {
      border-right: 0;
    }

    .format-tab:hover,
    .format-tab:focus-visible {
      opacity: 1;
      color: var(--c-neon);
    }

    .format-tab.is-active {
      background: var(--c-neon);
      color: var(--c-bg);
      opacity: 1;
      font-weight: 600;
    }

    .format-tab:focus-visible {
      outline: 2px solid var(--c-neon);
      outline-offset: -2px;
    }

    .action-btn {
      padding: 5px 12px;
      border: 1px solid var(--c-border);
      border-radius: 0;
      background: transparent;
      color: var(--c-text);
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      transition:
        background-color 0.16s ease,
        border-color 0.16s ease,
        color 0.16s ease;
    }

    .action-btn.is-primary {
      width: 100%;
      border-color: var(--c-neon);
      color: var(--c-neon);
      font-weight: 600;

      @media (max-width: 720px) {
        width: auto;
        min-width: 84px;
      }
    }

    .action-btn.is-subtle {
      font-size: 11px;
      padding: 4px 10px;
      opacity: 0.78;
    }

    .action-btn:hover,
    .action-btn:focus-visible {
      background: var(--c-neon);
      border-color: var(--c-neon);
      color: var(--c-bg);
      opacity: 1;
    }

    .action-btn:focus-visible {
      outline: 2px solid var(--c-neon);
      outline-offset: 2px;
    }

    .profile-footer {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--c-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .apply-note {
      font-size: 12.5px;
      color: var(--c-text);
      opacity: 0.72;
    }

    .apply-link {
      font-family: 'Fira Code', 'Consolas', monospace;
      color: var(--c-neon);
      text-decoration: none;
      border-bottom: 1px solid transparent;
      transition: border-color 0.14s ease;
    }

    .apply-link:hover,
    .apply-link:focus-visible {
      border-bottom-color: var(--c-neon);
    }

    .apply-link:focus-visible {
      outline: 2px solid var(--c-neon);
      outline-offset: 2px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #friend .info-row,
    #friend .row-hint,
    #friend .format-tab,
    #friend .action-btn,
    #friend .apply-link {
      transition: none;
    }
  }
</style>
