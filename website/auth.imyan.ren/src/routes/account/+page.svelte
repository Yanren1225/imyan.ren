<script lang="ts">
  import { onMount } from 'svelte'
  import { signOut } from '@auth/sveltekit/client'
  import {
    browserSupportsWebAuthn,
    startRegistration,
    WebAuthnError,
  } from '@simplewebauthn/browser'
  import { HoverCard, Terminal } from '@yanren/common'
  import type { PageData } from './$types'

  type PasskeyItem = PageData['passkeys'][number]

  let { data }: { data: PageData } = $props()

  let passkeys = $state<PasskeyItem[]>([])
  let webAuthnSupported = $state(true)
  let newLabel = $state('')
  let adding = $state(false)
  let statusMessage = $state<{ kind: 'success' | 'error'; text: string } | null>(null)

  let editingId = $state<string | null>(null)
  let editingLabel = $state('')
  let savingId = $state<string | null>(null)

  let confirmDeleteId = $state<string | null>(null)
  let deletingId = $state<string | null>(null)

  $effect(() => {
    passkeys = data.passkeys
  })

  onMount(() => {
    webAuthnSupported = browserSupportsWebAuthn()
  })

  function formatTimestamp(ts: number | null): string {
    if (!ts) return 'never'
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts * 1000))
  }

  function formatTransport(t: string): string {
    switch (t) {
      case 'internal':
        return 'built-in'
      case 'hybrid':
        return 'phone/qr'
      case 'usb':
        return 'usb'
      case 'nfc':
        return 'nfc'
      case 'ble':
        return 'ble'
      default:
        return t
    }
  }

  async function handleAddPasskey(event: SubmitEvent) {
    event.preventDefault()
    if (!data.dbConfigured || !webAuthnSupported || adding) return

    statusMessage = null
    adding = true
    try {
      const optRes = await fetch('/api/passkey/register/options', {
        method: 'POST',
        headers: { Accept: 'application/json' },
      })
      const optionsData = await optRes.json().catch(() => ({}))
      if (!optRes.ok) {
        statusMessage = {
          kind: 'error',
          text:
            typeof optionsData?.error === 'string'
              ? optionsData.error
              : 'Failed to prepare passkey registration.',
        }
        return
      }

      const attestation = await startRegistration({ optionsJSON: optionsData })

      const verifyRes = await fetch('/api/passkey/register/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          response: attestation,
          label: newLabel.trim() || 'Passkey',
        }),
      })
      const verifyData = await verifyRes.json().catch(() => ({}))
      if (!verifyRes.ok || !verifyData?.passkey) {
        statusMessage = {
          kind: 'error',
          text:
            typeof verifyData?.error === 'string'
              ? verifyData.error
              : 'Failed to verify new passkey.',
        }
        return
      }

      passkeys = [verifyData.passkey as PasskeyItem, ...passkeys]
      newLabel = ''
      statusMessage = {
        kind: 'success',
        text: `Passkey "${verifyData.passkey.label}" added.`,
      }
    } catch (err) {
      if (err instanceof WebAuthnError && err.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
        statusMessage = {
          kind: 'error',
          text: 'This device or password manager already has a passkey registered for this account.',
        }
        return
      }
      if (err instanceof WebAuthnError && err.code === 'ERROR_CEREMONY_ABORTED') {
        return
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        statusMessage = {
          kind: 'error',
          text: 'Passkey creation was cancelled or timed out.',
        }
        return
      }
      statusMessage = {
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to add passkey.',
      }
    } finally {
      adding = false
    }
  }

  function startRename(item: PasskeyItem) {
    editingId = item.id
    editingLabel = item.label
    confirmDeleteId = null
    statusMessage = null
  }

  function cancelRename() {
    editingId = null
    editingLabel = ''
  }

  async function saveRename(id: string) {
    const label = editingLabel.trim()
    if (!label || savingId) return

    savingId = id
    statusMessage = null
    try {
      const res = await fetch(`/api/passkey/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ label }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) {
        statusMessage = {
          kind: 'error',
          text: typeof payload?.error === 'string' ? payload.error : 'Failed to rename passkey.',
        }
        return
      }

      const nextLabel = typeof payload?.label === 'string' ? payload.label : label
      passkeys = passkeys.map((item) => (item.id === id ? { ...item, label: nextLabel } : item))
      editingId = null
      editingLabel = ''
      statusMessage = { kind: 'success', text: 'Passkey renamed.' }
    } catch (err) {
      statusMessage = {
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to rename passkey.',
      }
    } finally {
      savingId = null
    }
  }

  async function removePasskey(id: string) {
    if (deletingId) return
    deletingId = id
    statusMessage = null
    try {
      const res = await fetch(`/api/passkey/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) {
        statusMessage = {
          kind: 'error',
          text: typeof payload?.error === 'string' ? payload.error : 'Failed to remove passkey.',
        }
        return
      }

      passkeys = passkeys.filter((item) => item.id !== id)
      confirmDeleteId = null
      statusMessage = { kind: 'success', text: 'Passkey removed.' }
    } catch (err) {
      statusMessage = {
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove passkey.',
      }
    } finally {
      deletingId = null
    }
  }
</script>

<div class="account-page">
  <!-- Session / Account Terminal -->
  <Terminal title="auth / account" meta={data.rpID}>
    <div class="account-header-row">
      <div class="command-output profile-row">
        {#if data.user.image}
          <img src={data.user.image} alt={data.user.name} class="avatar" />
        {:else}
          <div class="avatar avatar-fallback">{data.user.name.slice(0, 1)}</div>
        {/if}

        <div class="profile-meta">
          <div class="profile-name">{data.user.name}</div>
          <div class="profile-detail">{data.user.email}</div>
        </div>
      </div>

      <button
        type="button"
        onclick={() => signOut({ redirectTo: '/' })}
        class="logout-cmd"
      >logout</button>
    </div>
  </Terminal>

  <!-- Passkeys Management -->
  <Terminal title="auth / passkeys" meta={data.dbConfigured ? `${passkeys.length} registered` : 'unavailable'}>
    {#if !data.dbConfigured}
      <div class="notice notice-warn" role="alert">
        D1 binding <code>DB</code> is not configured yet. Bind <code>auth-passkeys</code> as
        <code>DB</code> in Cloudflare Pages (Settings → Functions → D1 database bindings) and redeploy.
      </div>
    {:else}
      {#if !webAuthnSupported}
        <div class="notice notice-warn">
          This browser does not support WebAuthn / Passkeys.
        </div>
      {/if}

      <form onsubmit={handleAddPasskey} class="add-form">
        <input
          type="text"
          bind:value={newLabel}
          maxlength="64"
          placeholder="Device label (e.g. MacBook Touch ID)"
          aria-label="Passkey device label"
          class="term-input"
        />
        <HoverCard
          as="button"
          type="submit"
          disabled={adding || !webAuthnSupported}
          class="add-btn"
        >
          <span>{adding ? 'waiting...' : '+ add passkey'}</span>
        </HoverCard>
      </form>

      {#if statusMessage}
        <div
          role={statusMessage.kind === 'error' ? 'alert' : 'status'}
          class="notice {statusMessage.kind === 'error' ? 'notice-error' : 'notice-success'}"
        >
          {statusMessage.text}
        </div>
      {/if}

      {#if passkeys.length === 0}
        <div class="empty-state">
          No passkeys registered yet. Add one above for faster sign-in.
        </div>
      {:else}
        <ul class="passkey-list">
          {#each passkeys as item (item.id)}
            <li class="passkey-item">
              <div class="passkey-main">
                {#if editingId === item.id}
                  <form
                    onsubmit={(e) => {
                      e.preventDefault()
                      saveRename(item.id)
                    }}
                    class="rename-form"
                  >
                    <input
                      type="text"
                      bind:value={editingLabel}
                      maxlength="64"
                      aria-label="New passkey label"
                      class="term-input term-input-sm"
                    />
                    <button
                      type="submit"
                      disabled={savingId === item.id || !editingLabel.trim()}
                      class="cmd-btn cmd-btn-accent"
                    >
                      save
                    </button>
                    <button type="button" onclick={cancelRename} class="cmd-btn">
                      cancel
                    </button>
                  </form>
                {:else}
                  <div class="passkey-title-row">
                    <span class="passkey-label">{item.label}</span>
                    <span class="tag">
                      {item.backedUp
                        ? 'synced'
                        : item.deviceType === 'multiDevice'
                          ? 'multi-device'
                          : 'device-bound'}
                    </span>
                    {#each item.transports as t}
                      <span class="tag tag-muted">{formatTransport(t)}</span>
                    {/each}
                  </div>
                {/if}

                <div class="passkey-meta">
                  <span>added: {formatTimestamp(item.createdAt)}</span>
                  <span>last_used: {formatTimestamp(item.lastUsedAt)}</span>
                </div>
              </div>

              {#if editingId !== item.id}
                <div class="passkey-actions">
                  {#if confirmDeleteId === item.id}
                    <span class="confirm-text">remove?</span>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onclick={() => removePasskey(item.id)}
                      class="cmd-btn cmd-btn-danger"
                    >
                      {deletingId === item.id ? '...' : 'confirm'}
                    </button>
                    <button
                      type="button"
                      onclick={() => (confirmDeleteId = null)}
                      class="cmd-btn"
                    >
                      cancel
                    </button>
                  {:else}
                    <button type="button" onclick={() => startRename(item)} class="cmd-btn">
                      rename
                    </button>
                    <button
                      type="button"
                      onclick={() => {
                        confirmDeleteId = item.id
                        editingId = null
                      }}
                      class="cmd-btn cmd-btn-danger-outline"
                    >
                      remove
                    </button>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}

      <p class="backup-note">
        GitHub and Google remain available as backup sign-in methods.
      </p>
    {/if}
  </Terminal>

  <!-- Login History -->
  {#if data.dbConfigured}
    <Terminal title="auth / logs" meta={`last ${data.loginLogs.length}`}>
      {#if data.loginLogs.length === 0}
        <div class="empty-state">No login events recorded yet.</div>
      {:else}
        <ul class="log-list">
          {#each data.loginLogs as log (log.id)}
            <li class="log-item">
              <div class="log-main">
                <span class="tag {log.method === 'oauth' ? 'log-method-oauth' : 'log-method'}">
                  {log.method}
                </span>
                {#if log.target}
                  <span class="log-label">→ {log.target}</span>
                {:else if log.passkeyLabel}
                  <span class="log-label">{log.passkeyLabel}</span>
                {/if}
                <span class="log-device">{log.device}</span>
              </div>
              <div class="log-meta">
                {#if log.ip}
                  <span>{log.ip}{log.country ? ` (${log.country})` : ''}</span>
                {/if}
                <span>{formatTimestamp(log.createdAt)}</span>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </Terminal>
  {/if}

  <!-- Quick Access -->
  <section class="sites-section" aria-label="Quick Access">
    <h2 class="section-heading"><span class="section-slash">//</span> services</h2>
    <div class="sites-grid">
      {#each data.sites as site (site.url)}
        <HoverCard as="a" href={site.url} class="site-card">
          <span class="site-name">{site.name}</span>
          <span class="site-desc">{site.desc}</span>
        </HoverCard>
      {/each}
    </div>
  </section>
</div>

<style>
  .account-page {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    padding-bottom: 1rem;
  }

  .command-output {
    font-size: 0.85rem;
    opacity: 0.78;
    word-break: normal;
  }

  .profile-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    opacity: 1;
  }

  .avatar {
    width: 3rem;
    height: 3rem;
    object-fit: cover;
    border: 1px solid var(--c-border);
    flex-shrink: 0;
  }

  .avatar-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--c-bg-soft);
    font-size: 1.1rem;
    text-transform: uppercase;
  }

  .profile-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .profile-name {
    font-size: 1rem;
    font-weight: 700;
    color: var(--c-text);
  }

  .profile-detail {
    font-size: 0.8rem;
    opacity: 0.68;
    word-break: break-all;
  }

  .account-header-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .logout-cmd {
    background: transparent;
    border: 1px solid #ff3c3c;
    border-radius: 0;
    padding: 0.4rem 0.85rem;
    color: #ff3c3c;
    font-family: inherit;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  .logout-cmd:hover,
  .logout-cmd:focus-visible {
    background: #ff3c3c;
    color: #fff;
  }

  .add-form {
    display: flex;
    gap: 0.75rem;
    align-items: stretch;
  }

  .term-input {
    flex: 1;
    min-width: 0;
    padding: 0.65rem 0.85rem;
    background: var(--c-bg-soft);
    border: 1px solid var(--c-border);
    border-radius: 0;
    color: var(--c-text);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.85rem;
    outline: none;
    transition: border-color 0.2s;
  }

  .term-input:focus {
    border-color: var(--c-neon);
  }

  .term-input-sm {
    padding: 0.35rem 0.6rem;
    font-size: 0.8rem;
  }

  :global(.add-btn) {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.65rem 1.15rem;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.82rem;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    word-break: normal;
    border-radius: 0;
  }

  :global(.add-btn:not(:disabled):hover),
  :global(.add-btn:not(:disabled):focus-visible) {
    background: var(--c-neon) !important;
    border-color: var(--c-neon) !important;
    color: var(--c-bg) !important;
  }

  :global(.add-btn:hover .hc-corner),
  :global(.add-btn:focus-visible .hc-corner) {
    opacity: 0 !important;
  }

  :global(.add-btn:disabled) {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .notice {
    padding: 0.75rem 0.9rem;
    font-size: 0.8rem;
    line-height: 1.6;
    word-break: normal;
    border: 1px solid var(--c-border);
  }

  .notice code {
    padding: 0.1rem 0.35rem;
    background: var(--c-bg-soft);
    border: 1px solid var(--c-grid);
  }

  .notice-warn {
    color: var(--c-terminal-hostname);
    border-color: color-mix(in srgb, var(--c-terminal-hostname) 45%, transparent);
    background: color-mix(in srgb, var(--c-terminal-hostname) 8%, transparent);
  }

  .notice-error {
    color: #ff3c3c;
    border-color: color-mix(in srgb, #ff3c3c 45%, transparent);
    background: color-mix(in srgb, #ff3c3c 8%, transparent);
  }

  .notice-success {
    color: var(--c-neon);
    border-color: color-mix(in srgb, var(--c-neon) 45%, transparent);
    background: color-mix(in srgb, var(--c-neon) 8%, transparent);
  }

  .empty-state {
    padding: 2rem 1rem;
    text-align: center;
    border: 1px dashed var(--c-border);
    font-size: 0.82rem;
    opacity: 0.6;
    word-break: normal;
  }

  .passkey-list {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .passkey-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.9rem 1rem;
    border: 1px solid var(--c-grid);
    background: var(--c-bg-soft);
    word-break: normal;
  }

  .passkey-main {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .passkey-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .passkey-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--c-text);
  }

  .tag {
    padding: 0.1rem 0.4rem;
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border: 1px solid var(--c-border);
    color: var(--c-terminal-highlight);
  }

  .tag-muted {
    color: var(--c-text);
    opacity: 0.58;
    border-color: var(--c-grid);
  }

  .passkey-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.25rem;
    font-size: 0.74rem;
    opacity: 0.58;
  }

  .rename-form {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .passkey-actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    flex-shrink: 0;
  }

  .confirm-text {
    font-size: 0.74rem;
    color: #ff3c3c;
  }

  .cmd-btn {
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--c-border);
    background: transparent;
    color: var(--c-text);
    opacity: 0.75;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.72rem;
    cursor: pointer;
    transition: opacity 0.15s, border-color 0.15s, color 0.15s, background-color 0.15s;
  }

  .cmd-btn:hover,
  .cmd-btn:focus-visible {
    opacity: 1;
    border-color: var(--c-neon);
    background: var(--c-neon);
    color: var(--c-bg);
  }

  .cmd-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .cmd-btn-accent {
    color: var(--c-neon);
    border-color: var(--c-neon);
    opacity: 1;
  }

  .cmd-btn-danger-outline {
    color: #ff3c3c;
    border-color: color-mix(in srgb, #ff3c3c 45%, transparent);
  }

  .cmd-btn-danger-outline:hover,
  .cmd-btn-danger-outline:focus-visible {
    border-color: #ff3c3c;
    background: #ff3c3c;
    color: #fff;
  }

  .cmd-btn-danger {
    color: #ff3c3c;
    border-color: #ff3c3c;
    background: transparent;
    opacity: 1;
  }

  .cmd-btn-danger:hover,
  .cmd-btn-danger:focus-visible {
    background: #ff3c3c;
    color: #fff;
  }

  .backup-note {
    margin: 0;
    font-size: 0.74rem;
    opacity: 0.5;
    word-break: normal;
  }

  .log-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .log-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1rem;
    padding: 0.65rem 0.9rem;
    border: 1px solid var(--c-grid);
    background: var(--c-bg-soft);
    font-size: 0.78rem;
    word-break: normal;
  }

  .log-main {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem 0.6rem;
    min-width: 0;
  }

  .log-method {
    color: var(--c-neon);
    border-color: color-mix(in srgb, var(--c-neon) 45%, transparent);
  }

  .log-method-oauth {
    color: var(--c-terminal-highlight);
    border-color: color-mix(in srgb, var(--c-terminal-highlight) 45%, transparent);
  }

  .log-label {
    font-weight: 600;
    color: var(--c-text);
  }

  .log-device {
    opacity: 0.65;
  }

  .log-meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.25rem 0.9rem;
    font-size: 0.72rem;
    opacity: 0.55;
    flex-shrink: 0;
  }

  .sites-section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .section-heading {
    margin: 0;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.82rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.85;
  }

  .section-slash {
    color: var(--c-neon);
    margin-right: 0.25rem;
  }

  .sites-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 0.75rem;
  }

  :global(.site-card) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.9rem 1rem;
    font-family: 'Fira Code', 'Consolas', monospace;
  }

  .site-name {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--c-text);
  }

  .site-desc {
    font-size: 0.74rem;
    opacity: 0.58;
  }

  @media (max-width: 600px) {
    .add-form {
      flex-direction: column;
    }

    .passkey-item {
      flex-direction: column;
    }

    .passkey-actions {
      align-self: flex-end;
    }

    .log-item {
      flex-direction: column;
      align-items: flex-start;
    }

    .log-meta {
      justify-content: flex-start;
    }
  }
</style>
