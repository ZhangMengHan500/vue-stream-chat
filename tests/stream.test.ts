import { expect, test } from 'bun:test'

import { consumeStream } from '../src/chat/stream'

function parse(text: string, size = 128) {
  const bytes = new TextEncoder().encode(text)
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size))
      controller.close()
    }
  })
  const chunks: string[] = []
  return consumeStream(stream, chunk => chunks.push(chunk)).then(() => chunks.join(''))
}

const EVENT = 'data: {"choices":[{"delta":{"content":"你好🌊"}}]}\r\n\r\n'

test('逐字节读取中文、emoji 和 CRLF，忽略心跳与空增量', async () => {
  const source = ':ping\n\ndata: {"choices":[]}\n\n' + EVENT + 'data: [DONE]\n\n'
  expect(await parse(source, 1)).toBe('你好🌊')
})

test('一个分片内的多个事件只消费到 DONE', async () => {
  expect(await parse(EVENT + EVENT + 'data: [DONE]\n\n' + EVENT, 512)).toBe('你好🌊你好🌊')
})

test('异常断开不会被当作完整回复', async () => {
  await expect(parse(EVENT)).rejects.toThrow('连接中断')
})

test('坏帧、服务错误及空流给出可重试的错误', async () => {
  await expect(parse('data: {\n\n')).rejects.toThrow('无法解析')
  await expect(parse('data: {"error":"invalid"}\n\n')).rejects.toThrow('无效数据')
  await expect(parse('data: [DONE]\n\n')).rejects.toThrow('没有返回内容')
})
