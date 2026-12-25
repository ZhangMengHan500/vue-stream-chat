<script setup lang="ts">
import { ArrowDown, Check, Copy, RotateCcw } from '@lucide/vue'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import type { Message } from '../chat/types'

const props = defineProps<{ messages: Message[], busy: boolean }>()
defineEmits<{ retry: [] }>()
const viewport = ref<HTMLElement>()
const isFollowing = ref(true)
const copied = ref(-1)
const limit = ref(40)
const visible = computed(() => props.messages.slice(-limit.value))
let frame = 0
let timeout: ReturnType<typeof setTimeout>

function render(text: string) {
  return DOMPurify.sanitize(marked.parse(text, { async: false, breaks: true }), {
    ALLOWED_TAGS: ['p', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre', 'blockquote', 'h1', 'h2', 'h3', 'a', 'br', 'hr', 'del'],
    ALLOWED_ATTR: ['href']
  })
}

function bottom() {
  const element = viewport.value
  if (element) element.scrollTop = element.scrollHeight
  isFollowing.value = true
}

function onScroll() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    const element = viewport.value
    frame = 0
    if (element) isFollowing.value = element.scrollHeight - element.scrollTop - element.clientHeight < 56
  })
}

async function copy(text: string, index: number) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = index
    clearTimeout(timeout)
    timeout = setTimeout(() => { copied.value = -1 }, 1500)
  } catch {
    window.prompt('无法自动复制，请手动选择下方内容', text)
  }
}

watch(() => props.messages.length, bottom, { flush: 'post' })
watch(() => [props.messages.at(-1)?.content, props.messages.at(-1)?.status], () => {
  if (isFollowing.value) bottom()
}, { flush: 'post' })
onMounted(bottom)
onUnmounted(() => {
  cancelAnimationFrame(frame)
  clearTimeout(timeout)
})
</script>

<template>
  <div ref="viewport" class="thread" @scroll.passive="onScroll">
    <div class="column">
      <button v-if="limit < messages.length" class="earlier" @click="limit += 40">查看更早的消息</button>
      <article v-for="(message, index) in visible" :key="messages.length - visible.length + index"
        :class="message.role" :aria-label="message.role === 'user' ? '我' : '轻舟'">
        <p v-if="message.role === 'user'">{{ message.content }}</p>
        <template v-else>
          <img src="/boat.svg" width="30" alt="" />
          <div class="reply">
            <strong>轻舟</strong>
            <div v-if="message.content" v-memo="[message.content]" class="markdown" v-html="render(message.content)"></div>
            <span v-if="message.status === 'streaming'" class="cursor" aria-label="回答中"></span>
            <div v-if="message.status === 'failed'" role="alert">{{ message.error }}</div>
            <div v-if="message.status === 'stopped'" class="note">已停止生成</div>
            <div v-if="message.status !== 'streaming'" class="actions">
              <button v-if="message.content" class="icon" aria-label="复制回答" title="复制回答" @click="copy(message.content, index)">
                <Check v-if="copied === index" :size="16" /><Copy v-else :size="16" />
              </button>
              <button v-if="!busy && index === visible.length - 1" @click="$emit('retry')">
                <RotateCcw :size="15" />{{ message.status === 'done' ? '重新生成' : '重试' }}
              </button>
            </div>
          </div>
        </template>
      </article>
    </div>
  </div>
  <button v-if="!isFollowing" class="icon down" aria-label="回到底部" @click="bottom"><ArrowDown :size="17" /></button>
</template>

<style scoped>
.thread { overflow-y: auto; padding: 30px 36px 10px; height: 100%; }
.earlier { display: block; margin: auto auto 24px; color: var(--accent); }
article { margin-bottom: 26px; display: flex; align-items: flex-start; gap: 12px; overflow-wrap: anywhere; line-height: 1.8; font-size: 15px; }
.user { justify-content: flex-end; }
.user p { white-space: pre-wrap; max-width: 86%; padding: 11px 17px; border-radius: 18px 18px 4px; background: var(--tint); }
.reply { min-width: 0; flex: 1; }
.markdown :deep(p), .markdown :deep(li) { margin-top: 8px; }
.markdown :deep(pre) { overflow-x: auto; padding: 16px; background: var(--side); border-radius: 12px; }
.markdown :deep(code) { font-size: .92em; background: var(--side); border-radius: 4px; padding: 2px; }
.markdown :deep(a) { color: var(--accent); }
.markdown :deep(h1), .markdown :deep(h2) { margin-top: 12px; font-size: 1.18em; }
.markdown :deep(ul), .markdown :deep(ol) { padding-left: 22px; }
.actions, .note, [role=alert] { display: flex; color: var(--muted); font-size: 13px; margin-top: 8px; }
[role=alert] { color: var(--danger); }
.actions { margin-left: -8px; gap: 6px; }
.actions button { display: flex; align-items: center; gap: 6px; padding: 7px; border-radius: 8px; }
.actions button:hover { background: var(--side); color: var(--accent); }
.cursor { display: inline-block; background: var(--accent); width: 9px; height: 9px; border-radius: 50%; margin-left: 6px; animation: pulse 1s infinite alternate; }
@keyframes pulse { to { opacity: .3; } }
.down {
  position: absolute;
  bottom: 6px;
  left: calc(50% - 17px);
  background: var(--surface);
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
  border-radius: 50%;
}
@media (max-width: 760px) {
  .thread { padding: 20px 16px 0; }
  article { gap: 8px; }
  img { width: 24px; }
}
</style>
