<script lang="ts">
  import type { PageData } from './$types'
  import { LanguageSwitcher } from '@yanren/common'
  import Payments from '$lib/components/Payments.svelte'
  import { i18n, type Locale } from '$lib/i18n'

  let { data }: { data: PageData } = $props()

  const languages: { text: string; locale: Locale }[] = [
    { text: 'en_US', locale: 'en' },
    { text: 'zh_CN', locale: 'zh-cn' },
  ]

  const formatText = (text: string, isActive: boolean) => {
    return isActive ? `[ ${text} ]` : text
  }
</script>

<div class="page-container">
  <div class="language-wrapper">
    <LanguageSwitcher {i18n} {languages} {formatText} />
  </div>

  <Payments payments={data.payments} />
</div>

<style>
  .page-container {
    width: 100%;
    max-width: 48rem;
    min-height: 62vh;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    align-items: stretch;
    justify-content: center;
    margin: 0 auto;
    padding: 1rem 0 2rem;
  }

  .language-wrapper {
    width: 100%;
    display: flex;
    justify-content: flex-end;
  }

  @media (max-width: 600px) {
    .page-container {
      min-height: auto;
      padding-top: 0.5rem;
    }
  }
</style>
