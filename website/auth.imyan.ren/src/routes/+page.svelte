<script lang="ts">
  import { onMount } from 'svelte'
  import { signIn, signOut } from '@auth/sveltekit/client'
  import {
    browserSupportsWebAuthn,
    startAuthentication,
    WebAuthnError,
  } from '@simplewebauthn/browser'
  import { HoverCard } from '@yanren/common'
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

      const signInRes = await signIn('passkey', {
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

<div class="min-h-[calc(100vh-8vh)] w-full flex items-center justify-center px-4 py-8">
  <div
    class="border border-[var(--c-border)] bg-[var(--c-card-bg)] backdrop-blur p-8 rounded-lg shadow-2xl max-w-sm w-full relative overflow-hidden"
  >
    <div
      class="absolute top-0 left-0 w-full h-1"
      style="background: linear-gradient(to right, #3b82f6, #a855f7)"
    ></div>

    {#if data.user}
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold tracking-wider mb-2 text-[var(--c-text)]">
          SESSION ACTIVE
        </h1>
        <p class="text-xs text-gray-400 uppercase tracking-widest">
          Signed in as
        </p>
      </div>

      <div
        class="flex items-center gap-3 p-3 mb-6 border border-[var(--c-border)] bg-[var(--c-bg-soft)] rounded"
      >
        {#if data.user.image}
          <img
            src={data.user.image}
            alt={data.user.name || data.user.email || 'User avatar'}
            class="w-10 h-10 rounded-full object-cover border border-[var(--c-border)] shrink-0"
          />
        {:else}
          <div
            class="w-10 h-10 rounded-full border border-[var(--c-border)] flex items-center justify-center text-sm font-mono uppercase shrink-0"
          >
            {(data.user.name || data.user.email || '?').slice(0, 1)}
          </div>
        {/if}
        <div class="min-w-0">
          <div class="text-sm font-medium truncate text-[var(--c-text)]">
            {data.user.name || 'Authorized User'}
          </div>
          {#if data.user.email}
            <div class="text-xs font-mono text-gray-400 truncate">{data.user.email}</div>
          {/if}
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <HoverCard
          as="a"
          href={data.callbackUrl}
          class="flex items-center justify-center gap-2 p-3 w-full text-sm font-medium"
        >
          <span>Continue</span>
          <svg
            class="w-4 h-4"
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
          class="flex items-center justify-center gap-2 p-2.5 w-full text-xs font-mono uppercase tracking-wider op-80"
        >
          Manage Account &amp; Passkeys
        </HoverCard>

        <button
          type="button"
          onclick={() => signOut({ redirectTo: window.location.href })}
          class="mt-1 text-xs font-mono text-gray-400 hover:text-[var(--c-text)] transition-colors cursor-pointer bg-transparent border-0 py-1"
        >
          Switch account / Sign out
        </button>
      </div>
    {:else}
      <div class="mb-8 text-center">
        <h1 class="text-2xl font-bold tracking-wider mb-2 text-[var(--c-text)]">
          SYSTEM ACCESS
        </h1>
        <p class="text-xs text-gray-400 uppercase tracking-widest">
          Authentication Required
        </p>
      </div>

      <div class="flex flex-col gap-4">
        {#if passkeySupported && data.passkeyAvailable}
          <HoverCard
            as="button"
            type="button"
            onclick={handlePasskeyLogin}
            disabled={passkeyLoading}
            class="group flex items-center justify-center gap-3 p-3 w-full cursor-pointer disabled:op-60 disabled:cursor-wait"
          >
            <svg
              class="w-5 h-5 op-85 group-hover:op-100 transition-opacity shrink-0"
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
            <span class="text-sm font-medium">
              {passkeyLoading ? 'Verifying Passkey...' : 'Login via Passkey'}
            </span>
          </HoverCard>

          {#if passkeyError}
            <p
              role="alert"
              class="text-xs font-mono text-red-600 dark:text-red-400 border border-red-500/30 bg-red-500/10 px-3 py-2 rounded"
            >
              {passkeyError}
            </p>
          {/if}

          <div class="flex items-center gap-3 my-0.5">
            <div class="h-px flex-1 bg-[var(--c-border)]"></div>
            <span class="text-[10px] font-mono uppercase tracking-widest text-gray-500">or</span>
            <div class="h-px flex-1 bg-[var(--c-border)]"></div>
          </div>
        {/if}

        <HoverCard
          as="button"
          type="button"
          onclick={() => signIn('github', { redirectTo: data.callbackUrl })}
          class="group flex items-center justify-center gap-3 p-3 w-full cursor-pointer"
        >
          <span
            class="i-simple-icons-github text-xl op-80 group-hover:op-100 transition-opacity"
          ></span>
          <span class="text-sm font-medium">Login via GitHub</span>
        </HoverCard>

        <HoverCard
          as="button"
          type="button"
          onclick={() => signIn('google', { redirectTo: data.callbackUrl })}
          class="group flex items-center justify-center gap-3 p-3 w-full cursor-pointer"
        >
          <span
            class="i-simple-icons-google text-xl op-80 group-hover:op-100 transition-opacity"
          ></span>
          <span class="text-sm font-medium">Login via Google</span>
        </HoverCard>
      </div>
    {/if}

    <div class="mt-8 text-center">
      <p class="text-[10px] text-gray-600">
        SESSION ID: <span class="font-mono text-gray-500">{sessionId}</span>
      </p>
    </div>
  </div>
</div>
