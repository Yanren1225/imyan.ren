<script lang="ts">
  import Terminal from '../terminal/Terminal.svelte'
  import TerminalPrompt from '../terminal/TerminalPrompt.svelte'
  import TerminalLine from '../terminal/TerminalLine.svelte'

  interface Props {
    status?: number | string
    message?: string
    hostname?: string
    backHref?: string
  }

  let {
    status = 404,
    message = 'Unknown Error',
    hostname = 'root@imyan.ren:~$',
    backHref = '/',
  }: Props = $props()
</script>

<div class="error-page">
  <Terminal>
    <TerminalPrompt {hostname}>
      <span class="command">cat /status</span>
    </TerminalPrompt>
    <TerminalLine>
      <h1 class="error-code">{status}</h1>
    </TerminalLine>

    <TerminalPrompt {hostname}>
      <span class="command">cat /message</span>
    </TerminalPrompt>
    <TerminalLine>
      <span class="error-message">{message}</span>
    </TerminalLine>

    <TerminalPrompt {hostname}>
      <span class="command">help</span>
    </TerminalPrompt>
    <TerminalLine>Available commands:</TerminalLine>
    <TerminalLine>
      <a href={backHref} class="home-link">cd /home</a>
      <span class="help-desc">- Return to homepage</span>
    </TerminalLine>

    <TerminalPrompt {hostname} showCursor></TerminalPrompt>
  </Terminal>
</div>

<style>
  .error-page {
    padding: 80px 20px;
    max-width: 800px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 60vh;
  }

  .command {
    margin-left: 10px;
    color: var(--c-text);
  }

  .error-code {
    color: #c62828;
    font-weight: bold;
    font-size: inherit;
    line-height: inherit;
    margin: 0;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .error-code {
      color: #ff5f5f;
    }
  }

  :global(:root[data-theme='dark']) .error-code {
    color: #ff5f5f;
  }

  .error-message {
    color: var(--c-text);
    opacity: 0.9;
  }

  .home-link {
    color: var(--c-neon);
    text-decoration: underline;
    font-weight: bold;
  }

  .home-link:hover {
    text-decoration: none;
    opacity: 0.8;
  }

  .home-link:focus-visible {
    outline: 1px dashed var(--c-neon);
    outline-offset: 3px;
  }

  .help-desc {
    margin-left: 10px;
    opacity: 0.7;
    font-size: 0.9em;
  }
</style>
