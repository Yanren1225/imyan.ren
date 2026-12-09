import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { marked } from 'marked'
import sanitizeHtml from 'sanitize-html'

function resolvePostsDir(): string {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url))
  const direct = path.resolve(moduleDir, '../../../posts')
  if (fs.existsSync(direct)) {
    return direct
  }

  // When bundled into .svelte-kit/output/server/**, walk up to the package root.
  let current = moduleDir
  while (true) {
    const candidate = path.join(current, 'posts')
    if (
      fs.existsSync(path.join(current, 'package.json')) &&
      fs.existsSync(candidate)
    ) {
      return candidate
    }
    const parent = path.dirname(current)
    if (parent === current) {
      break
    }
    current = parent
  }

  return direct
}

const POSTS_DIR = resolvePostsDir()
const SLUG_PATTERN = /^[a-zA-Z0-9_-]+$/

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat([
    'img',
    'h1',
    'h2',
    'del',
    's',
    'details',
    'summary',
    'input',
  ]),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ['href', 'name', 'target', 'rel', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    code: ['class'],
    pre: ['class'],
    span: ['class'],
    div: ['class'],
    input: ['type', 'checked', 'disabled'],
    th: ['align'],
    td: ['align'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const href = (attribs.href ?? '').trim()
      if (/^https?:\/\//i.test(href)) {
        const existingRel = (attribs.rel ?? '')
          .split(/\s+/)
          .map((token) => token.trim())
          .filter(Boolean)
        const relTokens = new Set(existingRel)
        relTokens.add('noopener')
        relTokens.add('noreferrer')
        return {
          tagName,
          attribs: {
            ...attribs,
            rel: Array.from(relTokens).join(' '),
          },
        }
      }
      return { tagName, attribs }
    },
    input: (tagName, attribs) => {
      if (attribs.type?.toLowerCase() === 'checkbox') {
        const nextAttribs: sanitizeHtml.Attributes = {
          type: 'checkbox',
          disabled: '',
        }
        if ('checked' in attribs) {
          nextAttribs.checked = attribs.checked
        }
        return { tagName, attribs: nextAttribs }
      }
      return { tagName, attribs }
    },
  },
  exclusiveFilter: (frame) =>
    frame.tag === 'input' && frame.attribs.type?.toLowerCase() !== 'checkbox',
}

/**
 * Sanitize rendered Markdown HTML to prevent stored XSS and unsafe links/inputs.
 */
export function sanitizeMarkdownHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS)
}

// 定义文章的数据结构接口
export interface Post {
  slug: string // 文章的唯一标识 ID (文件名)
  title: string // 标题
  date: string // 发布日期
  category: string // 分类
  tags: string[] // 标签列表
  excerpt?: string // 摘要
  content: string // 渲染后的 HTML 内容
  hidden?: boolean // 是否隐藏 (不显示在列表中)
}

async function parsePostFile(slug: string, filePath: string): Promise<Post> {
  const fileContent = fs.readFileSync(filePath, 'utf-8')

  // 使用 gray-matter 解析 frontmatter (元数据) 和正文
  const { data, content } = matter(fileContent)

  // 使用 marked 将 Markdown 正文渲染为 HTML，并清理危险标签和属性
  const renderedContent = sanitizeMarkdownHtml(await marked(content))

  return {
    slug,
    title: data.title || slug,
    date: data.date
      ? new Date(data.date).toISOString()
      : new Date().toISOString(),
    category: data.category || 'Uncategorized',
    tags: data.tags || [],
    excerpt: data.excerpt || '',
    content: renderedContent, // 完整的 HTML 内容
    hidden: data.hidden || false, // 默认为不隐藏
  }
}

/**
 * 获取所有文章列表
 * @param options 可选配置，includeHidden 为 true 时包含隐藏文章
 */
export async function getPosts(options?: {
  includeHidden?: boolean
}): Promise<Post[]> {
  // 如果目录不存在，直接返回空数组
  if (!fs.existsSync(POSTS_DIR)) {
    return []
  }

  // 读取目录下所有 .md 结尾且 slug 合法的文件
  const files = fs
    .readdirSync(POSTS_DIR)
    .filter(
      (file) =>
        file.endsWith('.md') && SLUG_PATTERN.test(file.replace(/\.md$/, '')),
    )

  // 并发处理所有文件
  const posts = await Promise.all(
    files.map((filename) => {
      // 从文件名去除 .md 后缀作为 slug
      const slug = filename.replace(/\.md$/, '')
      const filePath = path.resolve(POSTS_DIR, filename)
      return parsePostFile(slug, filePath)
    }),
  )

  // 如果 includeHidden 为 true，则返回所有文章
  // 否则，过滤掉 hidden 为 true 的文章
  const filteredPosts = options?.includeHidden
    ? posts
    : posts.filter((post) => !post.hidden)

  // 按日期降序排序 (最新的在前面)
  return filteredPosts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )
}

/**
 * 获取单篇文章详情
 * @param slug 文章的 slug (文件名)
 */
export async function getPost(slug: string): Promise<Post | null> {
  if (!SLUG_PATTERN.test(slug)) {
    return null
  }

  const filePath = path.resolve(POSTS_DIR, `${slug}.md`)
  if (!filePath.startsWith(POSTS_DIR + path.sep)) {
    return null
  }

  // 如果文件不存在，返回 null
  if (!fs.existsSync(filePath)) {
    return null
  }

  return parsePostFile(slug, filePath)
}
