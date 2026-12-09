<script lang="ts">
  import { page } from '$app/state'
  import { ErrorPage } from '@yanren/common'
</script>

<ErrorPage
  status={page.status}
  message={page.error?.message}
  hostname="root@r2.imyan.ren:~$"
/>
