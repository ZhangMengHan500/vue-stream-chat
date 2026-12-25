import { EXAMPLES } from './examples'
import type { Conversation, Message, Turn } from './types'

export const STORAGE_KEY = 'qingzhou.sessions.v1'

function sampleTime(index: number, now: Date) {
  const date = new Date(now)
  if (index < 2) {
    const minutes = date.getHours() * 60 + date.getMinutes()
    return date.setHours(0, Math.max(0, minutes - 5 - index * 46))
  }
  date.setDate(date.getDate() - [0, 0, 1, 1, 2, 4, 6][index]!)
  return date.setHours(index % 2 ? 10 : 17, 23 + index)
}

/** 首次打开时提供可继续提问的本地样例。 */
export function samples(now = new Date()): Conversation[] {
  return EXAMPLES.map(({ title, question, answer }, index) => ({
    id: 'sample-' + index,
    title,
    createdAt: sampleTime(index, now),
    messages: [
      { role: 'user', content: question, status: 'done' },
      { role: 'assistant', content: answer, status: 'done' }
    ]
  }))
}

function isMessage(item: Message) {
  return item && typeof item.content === 'string' &&
    ['assistant', 'user'].includes(item.role) && ['streaming', 'stopped', 'done', 'failed'].includes(item.status)
}

function isConversation(item: Conversation) {
  return item && typeof item.id === 'string' && typeof item.title === 'string' &&
    Number.isFinite(item.createdAt) && Array.isArray(item.messages) &&
    item.messages.length > 0 && item.messages.every(isMessage)
}

/** 刷新后原请求无法续接，保留已收到的部分并允许重试。 */
export function restore(raw: string): Conversation[] {
  const items: unknown = JSON.parse(raw)
  if (!Array.isArray(items) || !items.every(isConversation)) throw new Error('历史记录格式无效')
  for (const item of items as Conversation[]) {
    for (const message of item.messages) {
      if (message.status === 'streaming') message.status = 'stopped'
    }
  }
  return items
}

/** 只携带最近十轮完整问答和当前问题，排除失败的半轮。 */
export function contextFor(messages: Message[]): Turn[] {
  return messages.filter((message, index) => {
    if (message.status !== 'done') return false
    return message.role === 'assistant' || index === messages.length - 1 ||
      messages[index + 1]?.status === 'done'
  }).slice(-21).map(({ role, content }) => ({ role, content }))
}
