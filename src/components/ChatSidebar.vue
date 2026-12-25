<script setup lang="ts">
import { MessageSquare, PanelLeftClose, Plus, Search, Settings2, Trash2 } from '@lucide/vue'
import { computed, ref, watch } from 'vue'

import type { Conversation } from '../chat/types'

const props = defineProps<{ items: Conversation[], activeId?: string }>()
const emit = defineEmits<{ close: [], select: [id?: string], remove: [id: string], settings: [] }>()
const search = ref<HTMLInputElement>()
const query = ref('')
const limit = ref(30)
const filtered = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return props.items.filter(item => item.title.toLowerCase().includes(keyword))
})
const groups = computed(() => {
  const grouped = new Map<string, Conversation[]>()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (const item of filtered.value.slice(0, limit.value)) {
    const day = Math.ceil((today.getTime() - item.createdAt) / 86400000)
    const label = day <= 0 ? '今天' : day === 1 ? '昨天' : day <= 7 ? '近 7 天' : '更早'
    if (!grouped.has(label)) grouped.set(label, [])
    grouped.get(label)!.push(item)
  }
  return [...grouped]
})
watch(query, () => { limit.value = 30 })

function formatTime(time: number, group: string) {
  const date = new Date(time)
  if (group === '今天' || group === '昨天') {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  }
  return (date.getMonth() + 1) + '/' + date.getDate()
}

function remove(item: Conversation) {
  if (confirm('删除「' + item.title + '」？此操作无法撤销。')) emit('remove', item.id)
}

defineExpose({ focus: () => search.value?.focus() })
</script>

<template>
  <aside aria-label="会话列表">
    <div class="brand">
      <img src="/boat.svg" width="32" alt="" />轻舟 AI
      <button class="icon" aria-label="收起侧栏" title="收起侧栏" @click="emit('close')">
        <PanelLeftClose :size="19" />
      </button>
    </div>
    <button class="primary new" @click="query = ''; emit('select')"><Plus :size="19" />新建对话</button>
    <label class="search">
      <Search :size="16" />
      <input ref="search" v-model="query" type="search" maxlength="100" placeholder="搜索对话" aria-label="搜索对话" />
      <kbd v-if="!query">Ctrl K</kbd>
    </label>
    <nav>
      <section v-for="[label, chats] in groups" :key="label">
        <h2>{{ label }}</h2>
        <div v-for="item in chats" :key="item.id" class="row" :class="{ selected: item.id === activeId }">
          <button class="open" :title="item.title" @click="emit('select', item.id)">
            <MessageSquare :size="16" />
            <span class="truncate">{{ item.title }}</span>
            <time :title="new Date(item.createdAt).toLocaleString()">{{ formatTime(item.createdAt, label) }}</time>
          </button>
          <button class="icon delete" aria-label="删除对话" @click="remove(item)"><Trash2 :size="15" /></button>
        </div>
      </section>
      <p v-if="!filtered.length">{{ query ? '没有找到相关对话' : '还没有对话' }}</p>
      <button v-if="limit < filtered.length" class="more" @click="limit += 30">显示更多</button>
    </nav>
    <footer>
      <svg viewBox="0 0 36 36" width="34" aria-hidden="true">
        <clipPath id="profile"><circle cx="18" cy="18" r="18"/></clipPath>
        <g clip-path="url(#profile)">
          <path fill="#dedfff" d="M0 0h36v36H0z"/>
          <circle cx="24" cy="10" r="5" fill="#fff4dc"/>
          <path fill="#9385f3" d="M0 22 13 10 26 25 36 19v17H0Z"/>
          <path fill="#665adb" d="M0 29 12 24 18 26 30 16 36 22v14H0Z"/>
          <path fill="#403ea1" d="m0 26 12 1 12 4 12-3v8H0Z"/>
        </g>
      </svg>
      本地用户
      <button class="icon" aria-label="设置" title="设置" @click="emit('settings')"><Settings2 :size="19" /></button>
    </footer>
  </aside>
</template>

<style scoped>
aside {
  width: 276px;
  flex: none;
  background: var(--side);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding-inline: 18px;
}
.brand, footer, .search, .open { display: flex; align-items: center; gap: 10px; }
.brand { padding: 0 1px 0 5px; min-height: 78px; font-size: 21px; letter-spacing: -.4px; font-weight: 700; }
.icon { margin-left: auto; }
.new { min-height: 43px; border-radius: 12px; font-size: 15px; box-shadow: 0 3px 6px #6257de14; }
.search {
  margin: 14px 0 8px;
  border: 1px solid var(--border);
  border-radius: 11px;
  min-height: 40px;
  padding: 0 11px;
  background: var(--surface);
  color: var(--faint);
}
.search:focus-within { border-color: var(--highlight); }
input { flex: 1; color: var(--text); font-size: 13px; }
kbd { font: 11px system-ui; border: 1px solid var(--border); border-radius: 5px; padding: 2px 5px; }
nav { overflow-y: auto; flex: 1; margin: 0 -12px; padding: 0 8px 16px; }
h2 { color: var(--muted); font-size: 12px; font-weight: 400; padding: 22px 12px 8px; }
.row { border-radius: 10px; position: relative; }
.row:hover, .row:focus-within { background: var(--hover); }
.selected { background: var(--tint); color: var(--accent); }
.open { width: 100%; padding: 0 12px; min-height: 44px; text-align: left; border-radius: inherit; }
.open svg, time { color: var(--faint); }
.selected svg { color: var(--accent); }
time { margin-left: auto; font: 12px system-ui; }
.delete { position: absolute; right: 6px; top: 5px; opacity: 0; pointer-events: none; }
.delete:hover { color: var(--danger); }
.row:is(:hover,:focus-within) .delete { opacity: 1; pointer-events: auto; }
.row:is(:hover,:focus-within) time { visibility: hidden; }
p, .more { width: 100%; color: var(--muted); text-align: center; padding: 20px 0; }
footer { border-top: 1px solid var(--border); padding: 18px 1px 18px 6px; padding-bottom: max(18px, env(safe-area-inset-bottom)); }
@media (max-width: 760px) {
  aside { position: absolute; inset: 0 auto 0 0; width: min(310px, 86%); z-index: 4; }
  .delete { opacity: 1; pointer-events: auto; }
  .open { padding-right: 46px; }
  .row:is(:hover,:focus-within) time { visibility: visible; }
  kbd { display: none; }
}
</style>
