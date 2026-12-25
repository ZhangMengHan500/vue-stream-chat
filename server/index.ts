import { resolve, sep } from 'node:path'

import { chat } from './chat'

const ROOT = resolve(import.meta.dir, '../dist')
const { CHAT_PROVIDER = 'mock', CHAT_MODEL, CHAT_ENDPOINT, CHAT_API_KEY } = Bun.env
const config = { CHAT_PROVIDER, CHAT_MODEL, CHAT_ENDPOINT, CHAT_API_KEY }

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 8787,
  idleTimeout: 130,
  maxRequestBodySize: 1024 * 1024,
  async fetch(request) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/chat') return chat(request, config)
    try {
      const path = resolve(ROOT, pathname === '/' ? 'index.html' : pathname.slice(1))
      if (path.startsWith(ROOT + sep) && await Bun.file(path).exists()) return new Response(Bun.file(path))
      return new Response('Not found', { status: 404 })
    } catch {
      return new Response('静态文件读取失败', { status: 500 })
    }
  }
})

console.log('轻舟服务', server.url.href, CHAT_PROVIDER)
