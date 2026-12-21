<script lang="ts">
  import { onMount } from 'svelte'
  import { signOut } from '@auth/sveltekit/client'
  import {
    browserSupportsWebAuthn,
    startRegistration,
    WebAuthnError,
  } from '@simplewebauthn/browser'
  import { HoverCard } from '@yanren/common'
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
    if (!ts) return 'Never'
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
        return 'Built-in'
      case 'hybrid':
        return 'Phone / QR'
      case 'usb':
        return 'USB'
      case 'nfc':
        return 'NFC'
      case 'ble':
        return 'Bluetooth'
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

<div class="min-h-screen w-full flex items-start justify-center px-4 py-12 sm:py-16">
  <div class="w-full max-w-2xl flex flex-col gap-6">
    <!-- Account header card -->
    <section
      class="border border-[var(--c-border)] bg-[var(--c-card-bg)] backdrop-blur p-6 rounded-lg shadow-2xl relative overflow-hidden"
    >
      <div
        class="absolute top-0 left-0 w-full h-1"
        style="background: linear-gradient(to right, #3b82f6, #a855f7)"
      ></div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          {#if data.user.image}
            <img
              src={data.user.image}
              alt={data.user.name}
              class="w-12 h-12 rounded-full object-cover border border-[var(--c-border)] shrink-0"
            />
          {:else}
            <div
              class="w-12 h-12 rounded-full border border-[var(--c-border)] bg-[var(--c-bg-soft)] flex items-center justify-center text-lg font-mono uppercase shrink-0"
            >
              {data.user.name.slice(0, 1)}
            </div>
          {/if}

          <div class="min-w-0">
            <h1 class="text-lg font-bold tracking-wide text-[var(--c-text)] truncate">
              {data.user.name}
            </h1>
            <p class="text-xs font-mono text-gray-400 truncate">{data.user.email}</p>
            <p class="text-[10px] font-mono text-gray-500 mt-1 uppercase tracking-widest">
              RP ID: <span class="text-[var(--c-text)] op-75">{data.rpID}</span>
            </p>
          </div>
        </div>

        <HoverCard
          as="button"
          type="button"
          enableTopBar={false}
          onclick={() => signOut({ redirectTo: '/' })}
          class="flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer shrink-0"
        >
          <svg
            class="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" x2="9" y1="12" y2="12" />
          </svg>
          <span>Sign Out</span>
        </HoverCard>
      </div>
    </section>

    <!-- Passkeys management card -->
    <section
      class="border border-[var(--c-border)] bg-[var(--c-card-bg)] backdrop-blur p-6 rounded-lg shadow-2xl"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 class="text-base font-bold tracking-wider text-[var(--c-text)] uppercase">
            Passkeys
          </h2>
          <p class="text-xs text-gray-400 mt-0.5">
            Sign in with Touch ID, Face ID, security keys, or your password manager.
          </p>
        </div>
        <span class="text-[11px] font-mono text-gray-500 uppercase tracking-wider shrink-0">
          {passkeys.length} Registered
        </span>
      </div>

      {#if !data.dbConfigured}
        <div
          class="border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-mono rounded p-4 leading-relaxed"
        >
          D1 binding <code class="px-1 py-0.5 bg-black/10 dark:bg-black/30 rounded">DB</code> is not configured yet.
          Create a Cloudflare D1 database, apply <code class="px-1 py-0.5 bg-black/10 dark:bg-black/30 rounded">schema.sql</code>,
          and bind it as <code class="px-1 py-0.5 bg-black/10 dark:bg-black/30 rounded">DB</code> in Cloudflare Pages /
          <code class="px-1 py-0.5 bg-black/10 dark:bg-black/30 rounded">wrangler.toml</code>.
        </div>
      {:else}
        {#if !webAuthnSupported}
          <div
            class="border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-mono rounded p-3 mb-4"
          >
            This browser does not support WebAuthn / Passkeys.
          </div>
        {/if}

        <form onsubmit={handleAddPasskey} class="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            type="text"
            bind:value={newLabel}
            maxlength="64"
            placeholder="Device label (e.g. MacBook Touch ID)"
            aria-label="Passkey device label"
            class="flex-1 min-w-0 px-3 py-2.5 text-sm bg-[var(--c-bg-soft)] border border-[var(--c-border)] rounded text-[var(--c-text)] placeholder:text-gray-500 focus:outline-none focus:border-[var(--c-neon)] transition-colors"
          />
          <HoverCard
            as="button"
            type="submit"
            disabled={adding || !webAuthnSupported}
            class="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium cursor-pointer whitespace-nowrap disabled:op-60 disabled:cursor-not-allowed shrink-0"
          >
            <svg
              class="w-4 h-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <line x1="12" x2="12" y1="5" y2="19" />
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
            <span>{adding ? 'Waiting...' : 'Add Passkey'}</span>
          </HoverCard>
        </form>

        {#if statusMessage}
          <div
            role={statusMessage.kind === 'error' ? 'alert' : 'status'}
            class="text-xs font-mono px-3 py-2 rounded mb-4 border {statusMessage.kind === 'error'
              ? 'text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10'
              : 'text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10'}"
          >
            {statusMessage.text}
          </div>
        {/if}

        {#if passkeys.length === 0}
          <div
            class="border border-dashed border-[var(--c-border)] rounded p-6 text-center text-xs font-mono text-gray-400"
          >
            No passkeys registered yet. Add one above for faster sign-in.
          </div>
        {:else}
          <ul class="flex flex-col gap-3 list-none p-0 m-0">
            {#each passkeys as item (item.id)}
              <li
                class="border border-[var(--c-border)] bg-[var(--c-bg-soft)] rounded p-4 flex flex-col gap-3"
              >
                <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    {#if editingId === item.id}
                      <form
                        onsubmit={(e) => {
                          e.preventDefault()
                          saveRename(item.id)
                        }}
                        class="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          bind:value={editingLabel}
                          maxlength="64"
                          aria-label="New passkey label"
                          class="flex-1 min-w-0 px-2.5 py-1 text-sm bg-[var(--c-bg)] border border-[var(--c-neon)] rounded text-[var(--c-text)] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={savingId === item.id || !editingLabel.trim()}
                          class="px-2.5 py-1 text-xs font-mono border border-[var(--c-neon)] text-[var(--c-neon)] rounded bg-transparent cursor-pointer disabled:op-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onclick={cancelRename}
                          class="px-2.5 py-1 text-xs font-mono border border-[var(--c-border)] text-gray-400 rounded bg-transparent cursor-pointer hover:text-[var(--c-text)]"
                        >
                          Cancel
                        </button>
                      </form>
                    {:else}
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-sm font-medium text-[var(--c-text)] break-words">
                          {item.label}
                        </span>
                        <span
                          class="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border border-[var(--c-border)] text-gray-400"
                        >
                          {item.backedUp ? 'Synced' : item.deviceType === 'multiDevice' ? 'Multi-device' : 'Device-bound'}
                        </span>
                        {#each item.transports as t}
                          <span
                            class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/15 text-gray-400"
                          >
                            {formatTransport(t)}
                          </span>
                        {/each}
                      </div>
                    {/if}

                    <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-gray-500">
                      <span>Added: {formatTimestamp(item.createdAt)}</span>
                      <span>Last used: {formatTimestamp(item.lastUsedAt)}</span>
                    </div>
                  </div>

                  {#if editingId !== item.id}
                    <div class="flex items-center gap-2 shrink-0">
                      {#if confirmDeleteId === item.id}
                        <span class="text-[11px] font-mono text-red-600 dark:text-red-400 mr-1">Remove?</span>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onclick={() => removePasskey(item.id)}
                          class="px-2.5 py-1 text-xs font-mono border border-red-500/60 bg-red-500/15 text-red-600 dark:text-red-400 rounded cursor-pointer hover:bg-red-500/25 disabled:op-50"
                        >
                          {deletingId === item.id ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onclick={() => (confirmDeleteId = null)}
                          class="px-2.5 py-1 text-xs font-mono border border-[var(--c-border)] text-gray-400 rounded bg-transparent cursor-pointer hover:text-[var(--c-text)]"
                        >
                          Cancel
                        </button>
                      {:else}
                        <button
                          type="button"
                          onclick={() => startRename(item)}
                          class="px-2.5 py-1 text-xs font-mono border border-[var(--c-border)] text-gray-400 rounded bg-transparent cursor-pointer hover:text-[var(--c-text)] hover:border-[var(--c-text)] transition-colors"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onclick={() => {
                            confirmDeleteId = item.id
                            editingId = null
                          }}
                          class="px-2.5 py-1 text-xs font-mono border border-red-500/30 text-red-600/90 dark:text-red-400/90 rounded bg-transparent cursor-pointer hover:border-red-500/70 hover:bg-red-500/10 transition-colors"
                        >
                          Remove
                        </button>
                      {/if}
                    </div>
                  {/if}
                </div>
              </li>
            {/each}
          </ul>
        {/if}

        <p class="mt-4 text-[11px] font-mono text-gray-500">
          GitHub and Google remain available as backup sign-in methods if you remove all passkeys.
        </p>
      {/if}
    </section>

    <!-- Connected sites -->
    <section
      class="border border-[var(--c-border)] bg-[var(--c-card-bg)] backdrop-blur p-5 rounded-lg"
    >
      <h2 class="text-xs font-mono uppercase tracking-widest text-gray-400 mb-3">
        Quick Access
      </h2>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {#each data.sites as site (site.url)}
          <HoverCard
            as="a"
            href={site.url}
            enableTopBar={false}
            class="flex flex-col gap-0.5 p-3"
          >
            <span class="text-xs font-mono font-medium text-[var(--c-text)] truncate">
              {site.name}
            </span>
            <span class="text-[10px] text-gray-500 truncate">{site.desc}</span>
          </HoverCard>
        {/each}
      </div>
    </section>
  </div>
</div>
