<script lang="ts">
  import { toast } from './store.svelte'
  import Toast from './Toast.svelte'
</script>

<div class="toaster" role="region" aria-label="Notifications">
  {#each toast.toasts as item (item.id)}
    <Toast {item} />
  {/each}
</div>

<style>
  .toaster {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    pointer-events: none;
  }
</style>
