import { writable } from 'svelte/store'

export interface ModalOptions {
  title?: string
  content?: string
  confirmText?: string
  cancelText?: string
  type?: 'info' | 'warning' | 'error'
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

interface ModalInstance extends ModalOptions {
  id: string
  isOpen: boolean
  resolve?: (value: boolean) => void
}

function generateModalId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
  )
}

function createModalStore() {
  const { subscribe, update } = writable<ModalInstance[]>([])

  function open(options: ModalOptions) {
    const id = generateModalId()
    const instance: ModalInstance = {
      ...options,
      id,
      isOpen: true,
      onCancel: () => {
        options.onCancel?.()
        close(id)
      },
    }
    update((modals) => [...modals, instance])

    return {
      close: () => close(id),
    }
  }

  function close(id: string) {
    let closedModal: ModalInstance | undefined
    update((modals) => {
      closedModal = modals.find((m) => m.id === id)
      return modals.filter((m) => m.id !== id)
    })
    closedModal?.resolve?.(false)
  }

  function confirm(options: ModalOptions): Promise<boolean> {
    return new Promise((resolve) => {
      const id = generateModalId()
      let settled = false
      let submitting = false

      const settle = (value: boolean) => {
        if (settled) return
        settled = true
        resolve(value)
      }

      const instance: ModalInstance = {
        ...options,
        id,
        isOpen: true,
        resolve: settle,
        onConfirm: async () => {
          if (submitting || settled) return
          submitting = true
          let confirmed = false
          try {
            await options.onConfirm?.()
            confirmed = true
          } finally {
            settle(confirmed)
            close(id)
          }
        },
        onCancel: () => {
          if (settled) return
          options.onCancel?.()
          settle(false)
          close(id)
        },
      }
      update((modals) => [...modals, instance])
    })
  }

  return {
    subscribe,
    open,
    close,
    confirm,
  }
}

export const modal = createModalStore()
