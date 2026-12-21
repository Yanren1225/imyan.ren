<script lang="ts">
  import { onMount } from 'svelte'
  import { signIn, signOut } from '@auth/sveltekit/client'
  import {
    browserSupportsWebAuthn,
    startAuthentication,
    WebAuthnError,
  } from '@simplewebauthn/browser'
  import { HoverCard, Terminal, TerminalPrompt } from '@yanren/common'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()

  let sessionId = $state('')
  let passkeySupported = $state(false)
  let passkeyLoading = $state(false)
  let passkeyError = $state('')

  onMount(() => {
    // Keep client-only checks here so SSR and hydration render identically.
    sessionId = Math.random().toString(36).substring(7).toUpperCase()
    passkeySupported = browserSupportsWebAuthn()
  })

  async function handlePasskeyLogin() {
    passkeyError = ''
    passkeyLoading = true
    try {
      const optionsRes = await fetch('/api/passkey/login/options', {
        method: 'POST',
        headers: { Accept: 'application/json' },
      })
      const optionsData = await optionsRes.json().catch(() => ({}))
      if (!optionsRes.ok) {
        passkeyError =
          typeof optionsData?.error === 'string'
            ? optionsData.error
            : 'Unable to start passkey authentication.'
        return
      }

      const assertion = await startAuthentication({ optionsJSON: optionsData })

      const verifyRes = await fetch('/api/passkey/login/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ response: assertion }),
      })
      const verifyData = await verifyRes.json().catch(() => ({}))
      if (!verifyRes.ok || typeof verifyData?.ticket !== 'string') {
        passkeyError =
          typeof verifyData?.error === 'string'
            ? verifyData.error
            : 'Passkey verification failed.'
        return
      }

      const signInRes = await signIn('credentials', {
        ticket: verifyData.ticket,
        redirectTo: data.callbackUrl,
        redirect: false,
      })

      if (signInRes?.error) {
        passkeyError = 'Unable to create session. Please try again.'
        return
      }

      window.location.href = signInRes?.url || data.callbackUrl
    } catch (err) {
      if (err instanceof WebAuthnError && err.code === 'ERROR_CEREMONY_ABORTED') {
        return
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        passkeyError = 'Passkey request was cancelled or timed out.'
        return
      }
      passkeyError = err instanceof Error ? err.message : 'Passkey sign-in failed.'
    } finally {
      passkeyLoading = false
    }
  }
</script>

<div class="auth-page">
  <div class="auth-shell">
    <Terminal>
      {#if data.user}
        <TerminalPrompt hostname="root@auth.imyan.ren:~$" showCursor>
          session --status
        </TerminalPrompt>

        <div class="profile-row">
          {#if data.user.image}
            <img
              src={data.user.image}
              alt={data.user.name || data.user.email || 'User avatar'}
              class="avatar"
            />
          {:else}
            <div class="avatar avatar-fallback">
              {(data.user.name || data.user.email || '?').slice(0, 1)}
            </div>
          {/if}
          <div class="profile-meta">
            <div class="profile-name">{data.user.name || 'Authorized User'}</div>
            {#if data.user.email}
              <div class="profile-email">{data.user.email}</div>
            {/if}
          </div>
        </div>

        <div class="actions">
          <HoverCard
            as="a"
            href={data.callbackUrl}
            class="auth-btn"
          >
            <span>Continue</span>
            <svg
              class="icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </HoverCard>

          <HoverCard
            as="a"
            href="/account"
            enableTopBar={false}
            class="auth-btn auth-btn-secondary"
          >
            Manage Account &amp; Passkeys
          </HoverCard>

          <button
            type="button"
            onclick={() => signOut({ redirectTo: window.location.href })}
            class="text-action"
          >
            [switch account / logout]
          </button>
        </div>
      {:else}
        <TerminalPrompt hostname="root@auth.imyan.ren:~$" showCursor>
          auth --login
        </TerminalPrompt>

        <p class="auth-hint">Authentication required to continue.</p>

        <div class="actions">
          {#if passkeySupported && data.passkeyAvailable}
            <HoverCard
              as="button"
              type="button"
              onclick={handlePasskeyLogin}
              disabled={passkeyLoading}
              class="auth-btn"
            >
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="8" cy="15" r="4" />
                <path d="m10.85 12.15 8.15-8.15" />
                <path d="m16 7 2 2" />
                <path d="m18.5 4.5 2 2" />
              </svg>
              <span>{passkeyLoading ? 'Verifying Passkey...' : 'Login via Passkey'}</span>
            </HoverCard>

            {#if passkeyError}
              <p role="alert" class="notice notice-error">{passkeyError}</p>
            {/if}

            <div class="divider"><span>or</span></div>
          {/if}

          <HoverCard
            as="button"
            type="button"
            onclick={() => signIn('github', { redirectTo: data.callbackUrl })}
            class="auth-btn"
          >
            <span class="i-simple-icons-github text-lg op-85"></span>
            <span>Login via GitHub</span>
          </HoverCard>

          <HoverCard
            as="button"
            type="button"
            onclick={() => signIn('google', { redirectTo: data.callbackUrl })}
            class="auth-btn"
          >
            <span class="i-simple-icons-google text-lg op-85"></span>
            <span>Login via Google</span>
          </HoverCard>
        </div>
      {/if}

      <div class="session-meta">
        SESSION_ID: <span>{sessionId || '------'}</span>
      </div>
    </Terminal>
  </div>
</div>

<style>
  .auth-page {
    width: 100%;
    min-height: 60vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem 0;
  }

  .auth-shell {
    width: 100%;
    max-width: 28rem;
  }

  .auth-hint {
    margin: 0;
    font-size: 0.85rem;
    opacity: 0.65;
    word-break: normal;
  }

  .profile-row {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.85rem;
    border: 1px dashed var(--c-border);
    background: var(--c-bg-soft);
  }

  .avatar {
    width: 2.5rem;
    height: 2.5rem;
    object-fit: cover;
    border: 1px solid var(--c-border);
    flex-shrink: 0;
  }

  .avatar-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--c-card-bg);
    font-size: 1rem;
    text-transform: uppercase;
  }

  .profile-meta {
    min-width: 0;
  }

  .profile-name {
    font-size: 0.9rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-email {
    font-size: 0.78rem;
    opacity: 0.65;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  :global(.auth-btn) {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    padding: 0.75rem 1rem;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.85rem;
    cursor: pointer;
    box-sizing: border-box;
    word-break: normal;
  }

  :global(.auth-btn:disabled) {
    opacity: 0.6;
    cursor: wait;
  }

  :global(.auth-btn-secondary) {
    font-size: 0.78rem;
    opacity: 0.85;
  }

  .icon {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  .divider {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    opacity: 0.5;
  }

  .divider::before,
  .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    border-top: 1px dashed var(--c-border);
  }

  .notice {
    margin: 0;
    padding: 0.6rem 0.75rem;
    font-size: 0.75rem;
    line-height: 1.5;
    word-break: normal;
    border: 1px solid var(--c-border);
  }

  .notice-error {
    color: #ff3c3c;
    border-color: color-mix(in srgb, #ff3c3c 45%, transparent);
    background: color-mix(in srgb, #ff3c3c 8%, transparent);
  }

  .text-action {
    align-self: center;
    margin-top: 0.25rem;
    padding: 0.25rem 0;
    border: 0;
    background: transparent;
    color: var(--c-text);
    opacity: 0.6;
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.75rem;
    cursor: pointer;
    transition: opacity 0.2s, color 0.2s;
  }

  .text-action:hover,
  .text-action:focus-visible {
    opacity: 1;
    color: #ff3c3c;
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .session-meta {
    padding-top: 0.75rem;
    border-top: 1px dashed var(--c-grid);
    font-size: 0.7rem;
    opacity: 0.45;
    text-align: center;
    letter-spacing: 0.06em;
  }
</style>
