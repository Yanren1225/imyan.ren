<script lang="ts">
  import { tick } from 'svelte'
  import { deserialize, enhance } from '$app/forms'
  import {
    Terminal,
    modal,
    toast,
  } from '@yanren/common'
  import { invalidateAll } from '$app/navigation'
  import { formatBytes } from '$lib/utils'
  import { env } from '$env/dynamic/public'
  import FileCard from '$lib/components/FileCard.svelte'

  let { data } = $props()
  let isDragging = $state(false)
  let uploadForm: HTMLFormElement
  let fileToDelete = $state('')
  let deleteForm: HTMLFormElement

  interface UploadingFile {
    id: string
    key: string
    size: number
    progress: number
    status: 'uploading' | 'done' | 'error'
    previewUrl?: string
  }

  // Simple Set implementation for Svelte 5 reactivity
  class SvelteSet<T> {
    #set = $state(new Set<T>())

    add(item: T) {
      if (!this.#set.has(item)) {
        this.#set = new Set([...this.#set, item])
      }
    }

    delete(item: T) {
      if (this.#set.has(item)) {
        const newSet = new Set(this.#set)
        newSet.delete(item)
        this.#set = newSet
      }
    }

    has(item: T) {
      return this.#set.has(item)
    }
  }

  let uploadingFiles = $state<UploadingFile[]>([])
  let deletingFiles = new SvelteSet<string>()

  function createUploadId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }

  function uploadFile(file: File) {
    const id = createUploadId()
    const tempKey = file.name
    const isImage =
      (file.type.startsWith('image/') && !file.type.includes('svg')) ||
      /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name)
    const previewUrl = isImage ? URL.createObjectURL(file) : undefined

    const revokePreview = () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }

    const markError = (message: string) => {
      revokePreview()
      uploadingFiles = uploadingFiles.map((f) =>
        f.id === id ? { ...f, status: 'error', previewUrl: undefined } : f,
      )
      toast.error(message)
    }

    // Add to optimistic UI
    uploadingFiles = [
      ...uploadingFiles,
      { id, key: tempKey, size: file.size, progress: 0, status: 'uploading', previewUrl },
    ]

    const xhr = new XMLHttpRequest()
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const percentComplete = (e.loaded / e.total) * 100
        // Update progress
        uploadingFiles = uploadingFiles.map((f) =>
          f.id === id ? { ...f, progress: percentComplete } : f,
        )
      }
    }

    xhr.onload = async () => {
      if (xhr.status === 401) {
        revokePreview()
        uploadingFiles = uploadingFiles.filter((f) => f.id !== id)
        toast.error('Session expired. Please sign in again.')
        window.location.reload()
        return
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = deserialize(xhr.responseText)
          if (result.type === 'success') {
            revokePreview()
            uploadingFiles = uploadingFiles.filter((f) => f.id !== id)
            await invalidateAll()
            toast.success(`Uploaded ${tempKey}`)
            return
          }
          if (result.type === 'redirect') {
            revokePreview()
            uploadingFiles = uploadingFiles.filter((f) => f.id !== id)
            window.location.href = result.location
            return
          }
          const errMsg =
            result.type === 'failure' && typeof result.data?.error === 'string'
              ? result.data.error
              : result.type === 'error' && typeof result.error?.message === 'string'
                ? result.error.message
                : `Failed to upload ${tempKey}`
          markError(errMsg)
          return
        } catch {
          markError(`Failed to upload ${tempKey}`)
          return
        }
      }

      markError(`Failed to upload ${tempKey} (${xhr.status})`)
    }

    xhr.onerror = () => {
      markError(`Error uploading ${tempKey}`)
    }

    const formData = new FormData()
    formData.append('file', file) // Matches the name='file' in the original form
    xhr.open('POST', '?/upload')
    xhr.setRequestHeader('Accept', 'application/json')
    xhr.setRequestHeader('x-sveltekit-action', 'true')
    xhr.send(formData)
  }

  function handleFileSelect(e: Event) {
    const input = e.target as HTMLInputElement
    if (input.files && input.files.length > 0) {
      Array.from(input.files).forEach((file) => uploadFile(file))
      input.value = '' // Reset input
    }
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    isDragging = false

    if (e.dataTransfer?.files.length) {
      Array.from(e.dataTransfer.files).forEach((file) => uploadFile(file))
    }
  }

  async function confirmDelete(key: string) {
    const isConfirmed = await modal.confirm({
      title: 'Confirm Deletion',
      content: `Are you sure you want to delete ${key}? This action cannot be undone.`,
      confirmText: 'Delete',
      type: 'warning',
    })

    if (isConfirmed) {
      fileToDelete = key
      await tick()
      deleteForm.requestSubmit()
    }
  }

  async function copyUrl(key: string) {
    const domain = env.PUBLIC_ASSETS_DOMAIN || 'assets.imyan.ren'
    const encodedKey = key.split('/').map(encodeURIComponent).join('/')
    const url = `https://${domain}/${encodedKey}`
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Copied URL to clipboard')
    } catch {
      toast.error('Failed to copy URL to clipboard')
    }
  }
</script>

<div class="container">
  <div class="terminal-wrapper">
    <Terminal title="r2 / {data.bucketName}" meta={`${data.files.length} files`}>
      <div class="bucket-bar">
        {#if data.error}
          <div class="command-output error">{data.error}</div>
        {:else}
          <div class="command-output">
            Total size: {formatBytes(
              data.files.reduce((acc, file) => acc + (file.size || 0), 0),
            )}
            {#if data.truncated}
              <span class="truncated-notice">(truncated at {data.files.length} objects)</span>
            {/if}
          </div>
        {/if}

        <form action="?/logout" method="POST" class="inline-block">
          <button type="submit" class="logout-btn">logout</button>
        </form>
      </div>
    </Terminal>
  </div>

  <div class="upload-area">
    <!-- Upload Zone -->
    <div
      role="button"
      tabindex="0"
      aria-label="Upload file drop zone"
      class="upload-zone {isDragging ? 'dragging' : ''}"
      ondragover={(e) => {
        e.preventDefault()
        isDragging = true
      }}
      ondragleave={() => (isDragging = false)}
      ondrop={handleDrop}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          document.getElementById('file-upload')?.click()
        }
      }}
    >
      <form
        action="?/upload"
        method="POST"
        enctype="multipart/form-data"
        bind:this={uploadForm}
        class="upload-form"
        onsubmit={(e) => e.preventDefault()}
      >
        <div class="upload-icon">
          <div class="i-material-symbols-upload text-3xl"></div>
        </div>
        <div class="upload-text">
          <span class="primary">Upload Files</span>
          <span class="secondary">Drag & drop or directly select</span>
        </div>

        <input
          type="file"
          name="file"
          class="hidden"
          id="file-upload"
          multiple
          onchange={handleFileSelect}
        />
        <label for="file-upload" class="file-label-overlay"></label>
      </form>
    </div>
  </div>

  <div class="file-grid">
    <!-- Uploading Files -->
    {#each uploadingFiles as file (file.id)}
      <FileCard {file} isUploading={true} progress={file.progress} />
    {/each}

    <!-- Real Files -->
    {#each data.files as file (file.key)}
      <FileCard
        {file}
        isDeleting={deletingFiles.has(file.key)}
        onCopy={copyUrl}
        onDelete={confirmDelete}
      />
    {/each}
  </div>

  {#if data.error}
    <div class="error-state" role="alert">
      <p>{data.error}</p>
    </div>
  {:else if data.files.length === 0}
    <div class="empty-state">
      <p>No files in bucket</p>
    </div>
  {/if}

  <form
    action="?/delete"
    method="POST"
    use:enhance={() => {
      const targetKey = fileToDelete
      deletingFiles.add(targetKey)
      return async ({ result, update }) => {
        try {
          if (result.type === 'success') {
            await update()
            toast.success(`Deleted ${targetKey}`)
          } else if (result.type === 'failure') {
            await update()
            const errMsg =
              typeof result.data?.error === 'string'
                ? result.data.error
                : `Failed to delete ${targetKey}`
            toast.error(errMsg)
          } else if (result.type === 'error') {
            toast.error(result.error?.message || `Failed to delete ${targetKey}`)
          } else if (result.type === 'redirect') {
            await update()
          } else {
            toast.error('Session expired. Please sign in again.')
            window.location.reload()
          }
        } finally {
          deletingFiles.delete(targetKey)
        }
      }
    }}
    bind:this={deleteForm}
    class="hidden"
  >
    <input type="hidden" name="key" value={fileToDelete} />
  </form>
</div>

<style>
  .container {
    width: 100%;
    margin: 0 auto;
  }

  .terminal-wrapper {
    margin-bottom: 30px;
  }

  .bucket-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .command-output {
    color: var(--c-text);
    opacity: 0.78;
  }

  .logout-btn {
    background: transparent;
    border: 1px solid #ef4444;
    border-radius: 0;
    padding: 4px 12px;
    color: #ef4444;
    cursor: pointer;
    font-family: inherit;
    font-size: 0.85rem;
    transition:
      background-color 0.16s ease,
      color 0.16s ease;
  }

  .logout-btn:hover,
  .logout-btn:focus-visible {
    background: #ef4444;
    color: #fff;
  }

  .command-output.error {
    color: #ef4444;
    opacity: 1;
  }

  .truncated-notice {
    opacity: 0.75;
    font-size: 0.85em;
    margin-left: 6px;
  }

  .upload-area {
    margin-bottom: 30px;
  }

  .upload-zone {
    width: 100%;
    border: 1px dashed var(--c-border);
    border-radius: 0;
    position: relative;
    transition: all 0.2s ease;
    background: color-mix(in srgb, var(--c-neon), transparent 95%);
  }

  .upload-zone:hover,
  .upload-zone.dragging {
    border-color: var(--c-neon);
    background: color-mix(in srgb, var(--c-neon), transparent 90%);
  }

  .upload-form {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    height: 100%;
    padding: 30px;
  }

  .upload-icon {
    color: var(--c-neon);
  }

  .upload-text {
    display: flex;
    flex-direction: column;
  }

  .upload-text .primary {
    font-weight: 600;
    color: var(--c-text);
  }

  .upload-text .secondary {
    font-size: 0.85rem;
    color: var(--c-text);
    opacity: 0.6;
  }

  .file-label-overlay {
    position: absolute;
    inset: 0;
    cursor: pointer;
  }

  .file-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 20px;
  }

  :global(.file-card) {
    display: flex;
    align-items: center;
    padding: 16px;
    gap: 16px;
    height: 100%;
  }

  .empty-state {
    padding: 60px;
    text-align: center;
    color: var(--c-text);
    opacity: 0.6;
    background: var(--c-bg-soft);
    border-radius: 0;
    border: 1px dashed var(--c-border);
  }

  .error-state {
    padding: 32px;
    text-align: center;
    color: #ef4444;
    background: rgb(239 68 68 / 0.08);
    border-radius: 0;
    border: 1px dashed rgb(239 68 68 / 0.45);
  }
</style>
