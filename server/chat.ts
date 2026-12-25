import type { ChatRequest, Turn } from '../src/chat/types'
import { mockChat } from './mock'

interface Config {
  CHAT_PROVIDER?: string
  CHAT_ENDPOINT?: string
  CHAT_MODEL?: string
  CHAT_API_KEY?: string
}

function isTurn(value: unknown): value is Turn {
  if (!value || typeof value !== 'object' || !('role' in value) || !('content' in value)) return false
  return (value.role === 'user' || value.role === 'assistant') &&
    typeof value.content === 'string' && !!value.content.trim() && value.content.length <= 64000
}

function isChat(value: unknown): value is ChatRequest {
  if (!value || typeof value !== 'object') return false
  const { messages, mode, retry } = value as Partial<ChatRequest>
  return (mode === 'standard' || mode === 'brief') && typeof retry === 'boolean' &&
    Array.isArray(messages) && messages.length <= 21 && messages.every(isTurn) &&
    messages.at(-1)?.role === 'user'
}

async function proxyChat(input: ChatRequest, signal: AbortSignal, config: Config) {
  const { CHAT_PROVIDER, CHAT_ENDPOINT, CHAT_MODEL, CHAT_API_KEY } = config
  if (CHAT_PROVIDER !== 'remote' || !CHAT_ENDPOINT || !CHAT_MODEL || !CHAT_API_KEY) {
    return new Response(null, { status: 501 })
  }
  const messages = input.messages.map(({ role, content }) => ({ role, content }))
  const instruction = input.mode === 'brief' ? '请简短回答，只保留结论。' : '请直接回答用户的问题。'
  const upstream = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + CHAT_API_KEY },
    body: JSON.stringify({
      model: CHAT_MODEL,
      stream: true,
      messages: [{ role: 'system', content: instruction }, ...messages]
    })
  })
  if (!upstream.ok || !upstream.headers.get('content-type')?.includes('text/event-stream')) {
    await upstream.body?.cancel()
    return new Response(null, { status: upstream.status === 429 ? 429 : 502 })
  }
  return new Response(upstream.body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } })
}

/** 校验浏览器请求，按服务端配置返回模拟流或转发上游 SSE。 */
export async function chat(request: Request, config: Config) {
  if (request.method !== 'POST') return new Response(null, { status: 405 })
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return new Response(null, { status: 415 })
  }
  try {
    const input: unknown = await request.json()
    if (!isChat(input)) return new Response(null, { status: 400 })
    if (!config.CHAT_PROVIDER || config.CHAT_PROVIDER === 'mock') return mockChat(input)
    return await proxyChat(input, request.signal, config)
  } catch (error) {
    if (error instanceof SyntaxError) return new Response(null, { status: 400 })
    console.warn('请求模型失败', error instanceof Error ? error.name : 'unknown')
    return new Response(null, { status: 502 })
  }
}
