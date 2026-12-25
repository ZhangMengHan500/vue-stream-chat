import { expect, test } from 'bun:test'

import { contextFor, restore, samples } from '../src/chat/history'

test('刷新只恢复文字，不恢复未完成的网络请求', () => {
  const items = samples()
  items[0]!.messages[1]!.status = 'streaming'
  const restored = restore(JSON.stringify(items))
  expect(restored[0]!.messages[1]!.status).toBe('stopped')
  expect(restored[1]).toEqual(items[1]!)
})

test('空列表不会重新生成样例，异常结构被拒绝', () => {
  expect(restore('[]')).toEqual([])
  expect(() => restore('[null]')).toThrow()
  expect(() => restore('[{"messages":123}]')).toThrow()
})

test('只发送最近十轮，失败和停止的问答不会影响下一轮', () => {
  const messages = samples().flatMap(item => item.messages)
  messages[1]!.status = 'failed'
  messages[3]!.status = 'stopped'
  const turns = contextFor([...messages, ...messages, { role: 'user', content: '继续', status: 'done' }])
  expect(turns).toHaveLength(21)
  expect(turns[0]!.content).toBe(messages[4]!.content)
  expect(turns.at(-1)).toEqual({ role: 'user', content: '继续' })
})
