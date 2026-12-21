<script lang="ts">
  import { i18n } from '$lib/i18n'

  let part1 = $state('')
  let part2 = $state('')
  let part3 = $state('')
  let typing = $state(true)

  const getParts = () => {
    const l = i18n.locale
    const p1 = `${i18n.t.hey},\n${i18n.t.im}${l === 'en' ? ' ' : ''}`
    const p2 = i18n.t.yanren as string
    const p3 = '.'
    return [p1, p2, p3]
  }

  $effect(() => {
    const [p1, p2, p3] = getParts()

    part1 = ''
    part2 = ''
    part3 = ''
    typing = true

    // 用户要求减少动态效果时直接给出完整文案，光标常亮不闪
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      part1 = p1
      part2 = p2
      part3 = p3
      typing = false
      return
    }

    let charIndex = 0
    const totalLength = p1.length + p2.length + p3.length

    const interval = setInterval(() => {
      if (charIndex <= totalLength) {
        if (charIndex <= p1.length) {
          part1 = p1.slice(0, charIndex)
        } else if (charIndex <= p1.length + p2.length) {
          part1 = p1
          part2 = p2.slice(0, charIndex - p1.length)
        } else {
          part1 = p1
          part2 = p2
          part3 = p3.slice(0, charIndex - (p1.length + p2.length))
        }
        charIndex++
      } else {
        clearInterval(interval)
        typing = false
      }
    }, 100)

    return () => clearInterval(interval)
  })
</script>

<div class="font-outfit" id="hero">
  <div class="box">
    <!-- JS 启用时显示打字效果。span 之间不能留空白：pre-line 会把换行渲染成空格，把句号和光标挤开 -->
    <h1 class="typewriter-text" style="white-space: pre-line">
      <span>{part1}</span><span class="font-bold">{part2}</span><span>{part3}</span><span
        class="caret"
        aria-hidden="true"
      ><span class="caret-bar" class:blink={!typing}></span></span>
    </h1>
    <!-- JS 禁用时显示静态内容 -->
    <noscript>
      <p class="static-text" style="white-space: pre-line">
        <span>{i18n.t.hey},</span><br /><span>{i18n.t.im}{i18n.locale === 'en' ? ' ' : ''}</span><span class="font-bold">{i18n.t.yanren}</span><span>.</span>
      </p>
    </noscript>
  </div>
  <div class="info">
    <p>{i18n.t.info[0]}</p>
    <p>{i18n.t.info[1]}</p>
  </div>
</div>

<style>
  #hero {
    margin-top: 4.5rem;

    .info {
      margin-top: 24px;
    }

    .box {
      min-height: 6rem;
    }

    .box h1 {
      font-size: 3rem;
      font-weight: 400;
      line-height: 1;
      color: var(--c-text);

      & .font-bold {
        position: relative;
        display: inline-block;
        color: var(--c-text-hover);
      }
    }

    .info p {
      font-size: 1.125rem;
      line-height: 1.75rem;
      margin-top: 0.5rem;
      color: var(--c-text);
    }

    /* JS 禁用时隐藏打字效果版本 */
    @media (scripting: none) {
      .typewriter-text {
        display: none;
      }
    }

    /* noscript 内的静态文本样式继承 */
    :global(noscript .static-text) {
      font-size: 3rem;
      line-height: 1;
      color: var(--c-text);
    }

    :global(noscript .static-text .font-bold) {
      font-weight: bold;
      color: var(--c-text-hover);

      @media (prefers-color-scheme: dark) {
        text-shadow:
          0 0 6px var(--c-neon),
          0 0 18px rgb(from var(--c-neon) r g b / 0.5);
      }
    }
  }

  /* 站内主题（html[data-theme]）决定 hero 动效：
     深色走霓虹闪烁，浅色走故障抖动；媒体查询只留给禁用 JS 的 noscript 兜底 */
  :global(html[data-theme='dark']) #hero .font-bold {
    text-shadow:
      0 0 6px var(--c-neon),
      0 0 18px rgb(from var(--c-neon) r g b / 0.5);
    animation: neon-flicker 12s linear infinite;
  }

  :global(html[data-theme='light']) #hero .font-bold {
    animation: glitch-anim 6s infinite;
  }

  @keyframes caret-blink {
    0% {
      opacity: 1;
    }

    50% {
      opacity: 0;
    }
  }

  /* 光标用 0 高度的锚点 + 绝对定位竖条：
     不参与行盒计算，打字时不会把文字顶歪，也不会撑高行高 */
  .caret {
    position: relative;
    display: inline-block;
    width: 0.09em;
    height: 0;
    margin-left: 0.12em;
    vertical-align: baseline;
    pointer-events: none;
    user-select: none;
  }

  .caret-bar {
    position: absolute;
    bottom: -0.09em;
    left: 0;
    width: 100%;
    height: 0.82em;
    border-radius: 0;
    background: var(--c-text-hover);

    /* 打字过程中常亮，打完才开始闪，像真实终端 */
    &.blink {
      animation: caret-blink 1.06s step-end infinite;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .caret-bar,
    #hero .font-bold {
      animation: none !important;
    }
  }

  @keyframes neon-flicker {
    0%,
    72%,
    76%,
    80%,
    100% {
      opacity: 1;
      text-shadow:
        0 0 6px var(--c-neon),
        0 0 18px rgb(from var(--c-neon) r g b / 0.5);
    }

    74%,
    78% {
      opacity: 0.55;
      text-shadow: 0 0 4px rgb(from var(--c-neon) r g b / 0.45);
    }
  }

  @keyframes glitch-anim {
    0%,
    84%,
    89%,
    100% {
      text-shadow: none;
      transform: none;
    }
    85% {
      text-shadow:
        2px 0 #ff3c3c,
        -2px 0 #00a8e8;
      transform: skewX(10deg);
    }
    87% {
      text-shadow:
        -2px 0 #ff3c3c,
        2px 0 #00a8e8;
      transform: skewX(-10deg);
    }
  }
</style>
