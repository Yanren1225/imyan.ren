<script lang="ts">
  import { ErrorPage } from '@yanren/common'
</script>

<ErrorPage
  status={403}
  message="Your identity has been verified, but you are not on the authorized personnel list. (WHITELIST_REJECTION)"
  hostname="root@auth.imyan.ren:~$"
  backHref="/"
/>
