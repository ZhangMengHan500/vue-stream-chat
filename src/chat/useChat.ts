import { computed, onUnmounted, reactive, ref } from 'vue'

import { contextFor, restore, samples, STORAGE_KEY } from './history'
import { streamChat } from './stream'
import type { Conversation, Message, Mode } from './types'

function useHistory() {
  const warning = ref('')
  const items = ref<Conversation[]>([])
  const currentId = ref('')
  const active = computed(() => items.value.find(item => item.id === currentId.value))

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
      sessionStorage.setItem('qingzhou.current', currentId.value)
    } catch {
      warning.value = '浏览器存储不可用或已满，新消息可能无法保存。'
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    items.value = raw ? restore(raw) : samples()
    currentId.value = sessionStorage.getItem('qingzhou.current') || ''
    if (!raw) save()
  } catch {
    warning.value = '无法读取本地记录，本次对话仅在当前页面保留。'
    return { items, currentId, active, warning, save: () => undefined }
  }
  return { items, currentId, active, warning, save }
}

/** 管理单个页面的会话。切换时中止旧请求，避免把迟到的回复写入新会话。 */
export function useChat() {
  const { items, currentId, active, warning, save } = useHistory()
  const mode = ref<Mode>('standard')
  const isBusy = ref(false)
  let pending: AbortController | undefined

  function stop() {
    if (!pending) return
    pending.abort()
    pending = undefined
    isBusy.value = false
    const last = active.value?.messages.at(-1)
    if (last?.status === 'streaming') last.status = 'stopped'
    save()
  }

  function select(id = '') {
    if (id !== currentId.value) stop()
    currentId.value = id
    save()
  }

  function remove(id: string) {
    if (id === currentId.value) select()
    items.value = items.value.filter(item => item.id !== id)
    save()
  }

  async function generate(messages: Message[], retry: boolean) {
    const controller = new AbortController()
    pending = controller
    isBusy.value = true
    const input = { messages: contextFor(messages), mode: mode.value, retry }
    const answer = reactive<Message>({ role: 'assistant', content: '', status: 'streaming' })
    messages.push(answer)
    save()
    try {
      await streamChat(input, controller.signal, text => {
        if (!controller.signal.aborted) answer.content += text
      })
      if (!controller.signal.aborted) answer.status = 'done'
    } catch (error) {
      if (controller.signal.aborted) return
      answer.status = 'failed'
      answer.error = error instanceof Error ? error.message : '生成失败'
    } finally {
      if (pending === controller) {
        pending = undefined
        isBusy.value = false
        save()
      }
    }
  }

  function send(text: string) {
    const content = text.trim()
    if (!content || content.length > 4000 || isBusy.value) return
    if (!active.value) {
      const id = crypto.getRandomValues(new Uint32Array(4)).join('-')
      const title = Array.from(content.replace(/\s+/g, ' ')).slice(0, 32).join('')
      items.value.unshift({ id, title, createdAt: Date.now(), messages: [] })
      currentId.value = id
    }
    const messages = active.value!.messages
    messages.push({ role: 'user', content, status: 'done' })
    return generate(messages, false)
  }

  function retry() {
    const messages = active.value?.messages
    if (!messages || isBusy.value || messages.at(-1)?.role !== 'assistant') return
    messages.pop()
    return generate(messages, true)
  }

  window.addEventListener('pagehide', stop)
  onUnmounted(() => {
    window.removeEventListener('pagehide', stop)
    stop()
  })
  return { items, active, isBusy, warning, mode, select, remove, stop, send, retry }
}
