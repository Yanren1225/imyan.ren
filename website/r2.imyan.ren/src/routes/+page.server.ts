import { clearOAuthSession } from '@yanren/auth'
import { r2, BUCKET_NAME, ENDPOINT } from '$lib/server/r2'
import { fail, redirect } from '@sveltejs/kit'
import type { PageServerLoad, Actions } from './$types'
import { XMLParser } from 'fast-xml-parser'
import { env } from '$env/dynamic/private'

// Helper to parse S3 XML response
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_'
})

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024
// Public assets must not be able to execute scripts when served from the assets domain.
// Block both by extension and by declared MIME type; HTML/SVG/XML are intentionally rejected.
const BLOCKED_EXTENSIONS = new Set([
  'bat',
  'cmd',
  'com',
  'exe',
  'js',
  'mjs',
  'cjs',
  'msi',
  'ps1',
  'scr',
  'sh',
  'html',
  'htm',
  'xhtml',
  'xml',
  'xsl',
  'xslt',
  'svg',
  'wasm',
  'php',
  'jsp',
  'asp',
  'aspx',
  'shtml',
  'mhtml',
  'mht',
  'hta',
  'vbs',
  'vbe',
  'wsf',
  'jar',
  'swf',
])
const BLOCKED_MIME_TYPES = new Set([
  'application/javascript',
  'application/x-javascript',
  'application/x-msdownload',
  'application/x-sh',
  'application/xhtml+xml',
  'application/xml',
  'application/wasm',
  'image/svg+xml',
  'text/html',
  'text/javascript',
  'text/xml',
  'text/x-shellscript',
])

const CONTROL_CHAR_REGEX = /[\x00-\x1f\x7f]/
const EXTENSION_REGEX = /^[a-z0-9]{1,16}$/
const SAFE_MIME_REGEX = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/

const encodeKey = (key: string) => key.split('/').map(encodeURIComponent).join('/')

const isValidObjectKey = (key: string): boolean => {
  if (!key || key.trim().length === 0) return false
  if (key.startsWith('/') || key.endsWith('/')) return false
  if (key.includes('\\')) return false
  if (CONTROL_CHAR_REGEX.test(key)) return false
  const segments = key.split('/')
  return segments.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..')
}

const getExtension = (filename: string): string => {
  const base = filename.split(/[/\\]/).pop() ?? ''
  const lastDot = base.lastIndexOf('.')
  if (lastDot <= 0) return ''
  return base.slice(lastDot + 1).toLowerCase()
}

const isBlockedMime = (mime: string): boolean => {
  if (!mime) return false
  return (
    BLOCKED_MIME_TYPES.has(mime) ||
    mime.includes('html') ||
    mime.includes('svg') ||
    mime.includes('javascript') ||
    mime.includes('ecmascript') ||
    mime.includes('xml')
  )
}

export const load: PageServerLoad = async ({ depends }) => {
  depends('r2:files')

  const bucketName = env.R2_BUCKET_NAME || 'R2 Storage'

  try {
    // ListObjectsV2 URL
    const url = `${ENDPOINT}/${BUCKET_NAME}?list-type=2`

    // Sign and fetch using aws4fetch
    const response = await r2.fetch(url)

    if (!response.ok) {
      throw new Error(`S3 list failed: ${response.status} ${response.statusText}`)
    }

    const xml = await response.text()
    const result = parser.parse(xml)

    // Handle empty bucket case where Contents is undefined
    const contents = result.ListBucketResult?.Contents
    const filesData = contents ? (Array.isArray(contents) ? contents : [contents]) : []

    const files = filesData
      .map((file: any) => ({
        key: file.Key,
        lastModified: new Date(file.LastModified),
        size: Number(file.Size),
        etag: file.ETag?.replace(/"/g, ''), // Remove quotes if present
      }))
      .sort((a: any, b: any) => {
        return (b.lastModified?.getTime() ?? 0) - (a.lastModified?.getTime() ?? 0)
      })

    return {
      files,
      bucketName,
    }
  } catch (error) {
    console.error('Failed to list files:', error)
    return {
      files: [],
      bucketName,
      error: 'Failed to fetch files',
    }
  }
}

export const actions = {
  upload: async ({ request }) => {
    const data = await request.formData()
    const file = data.get('file')

    if (!(file instanceof File)) {
      return fail(400, { missing: true })
    }

    if (file.size === 0) {
      return fail(400, { error: 'Empty files are not allowed' })
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      return fail(413, { error: 'File is too large' })
    }

    if (CONTROL_CHAR_REGEX.test(file.name) || file.name.trimEnd().endsWith('.')) {
      return fail(400, { error: 'Invalid filename' })
    }

    const ext = getExtension(file.name)
    if (ext && !EXTENSION_REGEX.test(ext)) {
      return fail(400, { error: 'Invalid file extension' })
    }

    const normalizedMime = (file.type || '').split(';')[0].trim().toLowerCase()
    if ((ext && BLOCKED_EXTENSIONS.has(ext)) || isBlockedMime(normalizedMime)) {
      return fail(400, { error: 'File type is not allowed' })
    }

    const contentType = SAFE_MIME_REGEX.test(normalizedMime)
      ? normalizedMime
      : 'application/octet-stream'

    try {
      // Calculate hash
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const hash = hashArray
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')

      // Get date parts
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')

      const key = ext ? `${year}/${month}/${hash}.${ext}` : `${year}/${month}/${hash}`

      // Upload using aws4fetch
      // Note: R2/S3 usually requires the key to be path-encoded
      const url = `${ENDPOINT}/${BUCKET_NAME}/${encodeKey(key)}`

      const response = await r2.fetch(url, {
        method: 'PUT',
        body: buffer,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(buffer.byteLength)
        }
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`)
      }

      return { success: true }
    } catch (error) {
      console.error('Upload failed:', error)
      return fail(500, { error: 'Upload failed' })
    }
  },

  delete: async ({ request }) => {
    const data = await request.formData()
    const rawKey = data.get('key')

    if (typeof rawKey !== 'string' || rawKey.length === 0) {
      return fail(400, { missing: true })
    }

    if (!isValidObjectKey(rawKey)) {
      return fail(400, { error: 'Invalid object key' })
    }

    try {
      const url = `${ENDPOINT}/${BUCKET_NAME}/${encodeKey(rawKey)}`

      const response = await r2.fetch(url, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error(`Delete failed: ${response.status}`)
      }

      return { success: true }
    } catch (error) {
      console.error('Delete failed:', error)
      return fail(500, { error: 'Delete failed' })
    }
  },

  logout: async ({ cookies, url }) => {
    clearOAuthSession(cookies)
    const issuer = (env.OAUTH_ISSUER || 'https://auth.imyan.ren').replace(/\/+$/, '')
    const logoutUrl = new URL(`${issuer}/oauth/logout`)
    if (env.OAUTH_CLIENT_ID) {
      logoutUrl.searchParams.set('client_id', env.OAUTH_CLIENT_ID)
      logoutUrl.searchParams.set('post_logout_redirect_uri', `${url.origin}/`)
    }
    throw redirect(303, logoutUrl.toString())
  },
} satisfies Actions
