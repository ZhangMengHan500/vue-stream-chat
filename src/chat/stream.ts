import type { ChatRequest } from './types'

interface Chunk {
  error?: unknown
  choices?: { delta?: { content?: unknown } }[]
}

const ERRORS: Record<number, string> = {
  400: '消息格式有误，请检查输入',
  413: '对话内容过长，请新建对话',
  429: '请求太频繁，请稍后再试',
  501: '服务端模型配置不完整',
  502: '模型服务连接失败'
}

function readEvent(block: string) {
  const data = block.split(/\r?\n/).filter(line => line.startsWith('data:'))
    .map(line => line.slice(5).trimStart()).join('\n')
  if (data === '[DONE]') return null
  if (!data) return ''
  const chunk: Chunk = JSON.parse(data)
  if (!chunk || chunk.error || !Array.isArray(chunk.choices)) throw new Error('模型返回了无效数据')
  const text = chunk.choices[0]?.delta?.content
  return typeof text === 'string' ? text : ''
}

/** 解析 UTF-8 事件流。只有收到结束标记，才将本轮记为成功。 */
export async function consumeStream(body: ReadableStream<Uint8Array>, append: (text: string) => void) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let hasText = false
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) throw new Error('连接中断，回答未完成')
      // 一个网络分片可能跨事件、跨字符，甚至落在 CR 和 LF 之间。
      const events = (buffer + decoder.decode(value, { stream: true })).split(/\r?\n\r?\n/)
      buffer = events.pop()!
      for (const event of events) {
        const text = readEvent(event)
        if (text === null && !hasText) throw new Error('模型没有返回内容')
        if (text === null) return
        if (text) append(text)
        hasText ||= !!text.trim()
      }
    }
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('无法解析模型返回的消息')
    throw error
  } finally {
    await reader.cancel().catch(error => {
      if (error?.name !== 'AbortError') console.warn('关闭事件流失败', error)
    })
    reader.releaseLock()
  }
}

/** 将本轮上下文发往同源服务，通过 append 逐段更新回复。 */
export async function streamChat(input: ChatRequest, signal: AbortSignal, append: (text: string) => void) {
  try {
    const response = await fetch(import.meta.env.VITE_CHAT_URL || '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(input),
      signal: AbortSignal.any([signal, AbortSignal.timeout(125000)])
    })
    if (!response.ok || !response.body) {
      throw new Error(ERRORS[response.status] || '服务暂时不可用（' + response.status + '）')
    }
    await consumeStream(response.body, append)
  } catch (error) {
    if (error instanceof TypeError) throw new Error('网络连接异常，请检查网络后重试')
    if (error instanceof DOMException && error.name === 'TimeoutError') throw new Error('等待回复超时')
    throw error
  }
}
