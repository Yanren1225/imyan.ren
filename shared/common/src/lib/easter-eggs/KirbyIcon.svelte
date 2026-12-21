<script lang="ts">
  interface Props {
    size?: number
    class?: string
    label?: string
  }

  let { size = 64, class: className = '', label = '' }: Props = $props()
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 16 16"
  shape-rendering="crispEdges"
  class="kirby-icon {className}"
  role={label ? 'img' : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : 'true'}
>
  <rect class="y" x="11" y="1" width="1" height="1" />
  <rect class="H" x="12" y="1" width="1" height="1" />
  <rect class="y" x="13" y="1" width="1" height="1" />
  <rect class="y" x="10" y="2" width="1" height="1" />
  <rect class="H" x="11" y="2" width="3" height="1" />
  <rect class="y" x="14" y="2" width="1" height="1" />
  <rect class="r" x="5" y="3" width="6" height="1" />
  <rect class="H" x="11" y="3" width="4" height="1" />
  <rect class="y" x="15" y="3" width="1" height="1" />
  <rect class="r" x="4" y="4" width="1" height="1" />
  <rect class="g" x="6" y="4" width="4" height="1" />
  <rect class="h" x="10" y="4" width="1" height="1" />
  <rect class="r" x="11" y="4" width="1" height="1" />
  <rect class="H" x="12" y="4" width="3" height="1" />
  <rect class="y" x="15" y="4" width="1" height="1" />
  <rect class="r" x="3" y="5" width="1" height="1" />
  <rect class="g" x="4" y="5" width="8" height="1" />
  <rect class="r" x="12" y="5" width="1" height="1" />
  <rect class="H" x="13" y="5" width="1" height="1" />
  <rect class="y" x="14" y="5" width="1" height="1" />
  <rect class="r" x="2" y="6" width="1" height="1" />
  <rect class="g" x="3" y="6" width="10" height="1" />
  <rect class="r" x="13" y="6" width="1" height="1" />
  <rect class="r" x="2" y="7" width="2" height="1" />
  <rect class="g" x="4" y="7" width="2" height="1" />
  <rect class="e" x="6" y="7" width="1" height="1" />
  <rect class="g" x="7" y="7" width="2" height="1" />
  <rect class="e" x="9" y="7" width="1" height="1" />
  <rect class="g" x="10" y="7" width="2" height="1" />
  <rect class="r" x="12" y="7" width="2" height="1" />
  <rect class="r" x="2" y="8" width="1" height="1" />
  <rect class="y" x="3" y="8" width="1" height="1" />
  <rect class="g" x="4" y="8" width="2" height="1" />
  <rect class="E" x="6" y="8" width="1" height="1" />
  <rect class="g" x="7" y="8" width="2" height="1" />
  <rect class="E" x="9" y="8" width="1" height="1" />
  <rect class="g" x="10" y="8" width="2" height="1" />
  <rect class="y" x="12" y="8" width="1" height="1" />
  <rect class="r" x="13" y="8" width="1" height="1" />
  <rect class="r" x="2" y="9" width="2" height="1" />
  <rect class="g" x="4" y="9" width="2" height="1" />
  <rect class="b" x="6" y="9" width="1" height="1" />
  <rect class="g" x="7" y="9" width="2" height="1" />
  <rect class="b" x="9" y="9" width="1" height="1" />
  <rect class="g" x="10" y="9" width="2" height="1" />
  <rect class="r" x="12" y="9" width="2" height="1" />
  <rect class="g" x="2" y="10" width="2" height="1" />
  <rect class="B" x="4" y="10" width="1" height="1" />
  <rect class="g" x="5" y="10" width="6" height="1" />
  <rect class="B" x="11" y="10" width="1" height="1" />
  <rect class="g" x="12" y="10" width="2" height="1" />
  <rect class="g" x="2" y="11" width="5" height="1" />
  <rect class="m" x="7" y="11" width="2" height="1" />
  <rect class="g" x="9" y="11" width="5" height="1" />
  <rect class="g" x="3" y="12" width="10" height="1" />
  <rect class="h" x="2" y="13" width="2" height="1" />
  <rect class="g" x="4" y="13" width="8" height="1" />
  <rect class="h" x="1" y="14" width="2" height="1" />
  <rect class="f" x="4" y="14" width="1" height="1" />
  <rect class="y" x="5" y="14" width="1" height="1" />
  <rect class="f" x="6" y="14" width="1" height="1" />
  <rect class="f" x="9" y="14" width="1" height="1" />
  <rect class="y" x="10" y="14" width="1" height="1" />
  <rect class="f" x="11" y="14" width="1" height="1" />
</svg>

<style>
  .kirby-icon {
    display: block;
    flex-shrink: 0;
  }

  .g { fill: #4fb03a; }
  .r { fill: #d93829; }
  .y { fill: #f0c431; }
  .H { fill: #c98e2c; }
  .h { fill: #8a5a18; }
  .f { fill: #1c5e41; }
  .B { fill: #ff85b8; }
  .e { fill: #ffffff; }
  .E { fill: #161b22; }
  .b { fill: #2b8db0; }
  .m { fill: #c93a55; }

  :global(:root[data-theme='dark']) .g { fill: #58c942; }
  :global(:root[data-theme='dark']) .r { fill: #e04435; }
  :global(:root[data-theme='dark']) .y { fill: #f5cc42; }
  :global(:root[data-theme='dark']) .H { fill: #d49a35; }
  :global(:root[data-theme='dark']) .h { fill: #9e6a22; }
  :global(:root[data-theme='dark']) .f { fill: #267854; }
  :global(:root[data-theme='dark']) .b { fill: #38a3c9; }
  :global(:root[data-theme='dark']) .m { fill: #db4864; }
</style>
