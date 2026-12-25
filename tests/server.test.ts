import { expect, test } from 'bun:test'

import { chat } from '../server/chat'

const messages = [
  { role: 'user', content: '第一问' },
  { role: 'assistant', content: '回答' },
  { role: 'user', content: '继续' }
]

function request(turns = messages) {
  return new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: turns, mode: 'standard', retry: false })
  })
}

test('空请求、非法角色和缺少模型配置均被拒绝', async () => {
  expect((await chat(request([]), {})).status).toBe(400)
  expect((await chat(request([{ role: 'system', content: '指令' }, ...messages]), {})).status).toBe(400)
  expect((await chat(request(), { CHAT_PROVIDER: 'remote' })).status).toBe(501)
})

test('上游收到多轮对话与服务端凭据，浏览器只收到事件流', async () => {
  const key = crypto.randomUUID()
  const events = 'data: {"choices":[{"delta":{"content":"收到"}}]}\n\ndata: [DONE]\n\n'
  let received: unknown
  let auth = ''
  const upstream = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(req) {
      try {
        auth = req.headers.get('authorization') || ''
        received = await req.json()
        return new Response(events, { headers: { 'Content-Type': 'text/event-stream', 'X-Private': key } })
      } catch {
        return new Response(null, { status: 400 })
      }
    }
  })
  try {
    const response = await chat(request(), {
      CHAT_PROVIDER: 'remote', CHAT_ENDPOINT: upstream.url.href, CHAT_MODEL: 'local', CHAT_API_KEY: key
    })
    expect(auth).toBe('Bearer ' + key)
    expect(received).toEqual({
      model: 'local', stream: true, messages: [{ role: 'system', content: expect.any(String) }, ...messages]
    })
    expect(response.headers.has('X-Private')).toBe(false)
    expect(await response.text()).toBe(events)
  } finally {
    await upstream.stop(true)
  }
})
