<script lang="ts">
  import { Terminal } from '@yanren/common'
  import { i18n } from '$lib/i18n'

  type Payment = {
    id: 'alipay' | 'wechat' | 'qq'
    icon: string
    link: string
    qrDataUrl: string
  }

  let { payments }: { payments: Payment[] } = $props()

  let activeId = $state<Payment['id']>('alipay')

  const activePayment = $derived(
    payments.find((item) => item.id === activeId) ?? payments[0],
  )

  const getPaymentName = (id: Payment['id']) => i18n.t[id]

  const handlePay = (payment: Payment) => {
    const link =
      payment.id === 'alipay'
        ? `alipays://platformapi/startapp?appId=10000007&qrcode=${encodeURIComponent(payment.link)}`
        : payment.link

    if (link.startsWith('alipays://')) {
      window.location.href = link
      return
    }

    window.open(link, '_blank', 'noopener,noreferrer')
  }
</script>

<section class="payment-region" aria-labelledby="pay-title">
  <Terminal title="pay / support">
    <div class="checkout-grid">
      <!-- Left: Intro & vertical method selector -->
      <div class="checkout-left">
        <div class="intro-block">
          <h1 id="pay-title" class="title font-outfit">{i18n.t.payTitle}</h1>
          <p class="intro">{i18n.t.introText}</p>
          <p class="sub-text">{i18n.t.subText}</p>
        </div>

        <div class="method-list" role="group" aria-label={i18n.t.chooseMethod}>
          {#each payments as item, index (item.id)}
            <button
              type="button"
              class="method-row {item.id}"
              class:active={activePayment?.id === item.id}
              aria-pressed={activePayment?.id === item.id}
              onclick={() => (activeId = item.id)}
            >
              <span class="method-meta">
                <span class="method-idx">0{index + 1}</span>
                <span class="method-icon {item.icon}" aria-hidden="true"></span>
                <span class="method-name">{getPaymentName(item.id)}</span>
              </span>
              <span class="method-arrow" aria-hidden="true">→</span>
            </button>
          {/each}
        </div>
      </div>

      <!-- Right: Single focused QR display -->
      {#if activePayment}
        <div class="checkout-right {activePayment.id}">
          <div class="qr-frame">
            <span class="corner corner-tl" aria-hidden="true"></span>
            <span class="corner corner-tr" aria-hidden="true"></span>
            <span class="corner corner-bl" aria-hidden="true"></span>
            <span class="corner corner-br" aria-hidden="true"></span>
            <img
              src={activePayment.qrDataUrl}
              alt={i18n.t.qrAlt.replace('{payment}', getPaymentName(activePayment.id))}
              class="qrcode-image"
              width="212"
              height="212"
            />
          </div>

          <div class="qr-footer">
            <p class="instruction">{i18n.t.scanQrCode}</p>
            <p class="save-hint">{i18n.t.saveImg}</p>

            {#if activePayment.id !== 'wechat'}
              <button
                class="open-app-btn"
                type="button"
                onclick={() => handlePay(activePayment)}
              >
                <span class="btn-icon {activePayment.icon}" aria-hidden="true"></span>
                <span>{i18n.t.openApp.replace('{payment}', getPaymentName(activePayment.id))}</span>
                <span aria-hidden="true">↗</span>
              </button>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  </Terminal>
</section>

<style>
  .payment-region {
    width: 100%;
  }

  .checkout-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 280px);
    gap: 24px;
    align-items: stretch;
  }

  .checkout-left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
    min-width: 0;
  }

  .intro-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .title {
    margin: 0;
    font-size: clamp(1.75rem, 4vw, 2.25rem);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.02em;
    color: var(--c-text);
  }

  .intro {
    margin: 0;
    font-family: 'Rubik', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 0.95rem;
    line-height: 1.65;
    color: var(--c-text);
    opacity: 0.88;
  }

  .sub-text {
    margin: 0;
    font-family: 'Rubik', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    font-size: 0.85rem;
    line-height: 1.6;
    color: var(--c-text);
    opacity: 0.62;
  }

  .method-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .method-row {
    width: 100%;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border: 1px solid var(--c-border);
    border-radius: 0;
    background: transparent;
    color: var(--c-text);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.875rem;
    cursor: pointer;
    transition:
      background-color 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }

  .method-row:hover,
  .method-row:focus-visible {
    border-color: var(--c-neon);
    color: var(--c-neon);
  }

  .method-row:focus-visible {
    outline: 2px solid var(--c-neon);
    outline-offset: 2px;
  }

  .method-row.active {
    background: var(--c-neon);
    border-color: var(--c-neon);
    color: var(--c-bg);
    font-weight: 600;
  }

  .method-row:active {
    transform: none;
  }

  .method-meta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .method-idx {
    font-size: 0.78rem;
    opacity: 0.62;
  }

  .method-row.active .method-idx {
    opacity: 0.8;
  }

  .method-icon {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  .method-name {
    white-space: nowrap;
  }

  .method-arrow {
    font-size: 0.9rem;
    opacity: 0.65;
    transition: transform 0.16s ease, opacity 0.16s ease;
  }

  .method-row:hover .method-arrow,
  .method-row.active .method-arrow {
    opacity: 1;
    transform: translateX(2px);
  }

  /* Right column */
  .checkout-right {
    --accent-color: var(--c-neon);
    padding-left: 24px;
    border-left: 1px solid var(--c-border);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
  }

  .checkout-right.alipay {
    --accent-color: #1677ff;
  }

  .checkout-right.wechat {
    --accent-color: #07c160;
  }

  .checkout-right.qq {
    --accent-color: #12a9e8;
  }

  .qr-frame {
    position: relative;
    width: min(100%, 224px);
    aspect-ratio: 1;
    padding: 8px;
    box-sizing: border-box;
    background: #fff;
    border: 1px solid var(--c-border);
  }

  .corner {
    position: absolute;
    width: 9px;
    height: 9px;
    border-color: var(--accent-color);
    pointer-events: none;
  }

  .corner-tl {
    top: -1px;
    left: -1px;
    border-top: 2px solid;
    border-left: 2px solid;
  }

  .corner-tr {
    top: -1px;
    right: -1px;
    border-top: 2px solid;
    border-right: 2px solid;
  }

  .corner-bl {
    bottom: -1px;
    left: -1px;
    border-bottom: 2px solid;
    border-left: 2px solid;
  }

  .corner-br {
    bottom: -1px;
    right: -1px;
    border-bottom: 2px solid;
    border-right: 2px solid;
  }

  .qrcode-image {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: contain;
  }

  .qr-footer {
    width: 100%;
    max-width: 224px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;
  }

  .instruction {
    margin: 0;
    font-size: 0.78rem;
    color: var(--c-text);
    opacity: 0.78;
  }

  .save-hint {
    display: none;
    margin: 0;
    font-size: 0.72rem;
    color: var(--c-text);
    opacity: 0.56;
  }

  .open-app-btn {
    display: none;
    margin-top: 6px;
    width: 100%;
    padding: 9px 12px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid var(--accent-color);
    border-radius: 0;
    background: transparent;
    color: var(--accent-color);
    font-family: 'Fira Code', 'Consolas', monospace;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 0.16s ease,
      color 0.16s ease;
  }

  .open-app-btn:hover,
  .open-app-btn:focus-visible {
    background: var(--accent-color);
    color: #fff;
  }

  .btn-icon {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  @media (max-width: 720px) {
    .checkout-grid {
      grid-template-columns: 1fr;
      gap: 20px;
    }

    .checkout-right {
      padding-left: 0;
      padding-top: 20px;
      border-left: 0;
      border-top: 1px solid var(--c-border);
    }

    .save-hint {
      display: block;
    }

    .open-app-btn {
      display: inline-flex;
    }
  }
</style>
