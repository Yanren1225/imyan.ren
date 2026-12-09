import type { IFriendData } from '$lib/types'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const prerender = true

function resolveLinkPath(): string {
  const direct = fileURLToPath(new URL('../../../static/link.json', import.meta.url))
  if (existsSync(direct)) {
    return direct
  }

  // When bundled into .svelte-kit/output/server/**, walk up to the package root.
  let current = dirname(fileURLToPath(import.meta.url))
  while (true) {
    const candidate = join(current, 'static/link.json')
    if (
      existsSync(join(current, 'package.json')) &&
      existsSync(candidate)
    ) {
      return candidate
    }
    const parent = dirname(current)
    if (parent === current) {
      break
    }
    current = parent
  }

  return resolve(direct)
}

export function load() {
  const linkPath = resolveLinkPath()
  const data = JSON.parse(readFileSync(linkPath, 'utf-8')) as IFriendData[]

  return {
    friendData: data,
  }
}
