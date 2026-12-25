<script setup lang="ts">
import { CircleHelp, Menu, Moon, PanelLeftOpen, SquarePen, Sun, X } from '@lucide/vue'
import { nextTick, onUnmounted, ref } from 'vue'

import { useChat } from './chat/useChat'
import ChatComposer from './components/ChatComposer.vue'
import ChatSidebar from './components/ChatSidebar.vue'
import ChatThread from './components/ChatThread.vue'
import WelcomePanel from './components/WelcomePanel.vue'

const { items, active, mode, warning, isBusy, select, send, retry, stop, remove } = useChat()
const mobile = matchMedia('(max-width: 760px)')
const isMobile = ref(mobile.matches)
const isOpen = ref(!isMobile.value)
const isDark = ref(false)
const sidebar = ref<InstanceType<typeof ChatSidebar>>()
const composer = ref<InstanceType<typeof ChatComposer>>()
const dialog = ref<HTMLDialogElement>()
const panel = ref('')

function resize() {
  isMobile.value = mobile.matches
  isOpen.value = !mobile.matches
}

function choose(id?: string) {
  select(id)
  if (isMobile.value) isOpen.value = false
  else nextTick(() => composer.value?.focus()).catch(console.error)
}

function toggleTheme() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
}

function show(title: string) {
  panel.value = title
  dialog.value?.showModal()
}

function onKey(event: KeyboardEvent) {
  if (dialog.value?.open) return
  if (event.key === 'Escape' && isMobile.value) isOpen.value = false
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    isOpen.value = true
    nextTick(() => sidebar.value?.focus()).catch(console.error)
  }
}

mobile.addEventListener('change', resize)
window.addEventListener('keydown', onKey)
onUnmounted(() => {
  mobile.removeEventListener('change', resize)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <button v-if="isMobile && isOpen" class="shade" aria-label="关闭侧栏" @click="isOpen = false"></button>
  <ChatSidebar v-show="isOpen" ref="sidebar" :items="items" :active-id="active?.id"
    @select="choose" @remove="remove" @close="isOpen = false" @settings="show('设置')" />
  <main :inert="isMobile && isOpen">
    <header>
      <button v-if="!isOpen" class="icon" aria-label="打开侧栏" @click="isOpen = true">
        <component :is="isMobile ? Menu : PanelLeftOpen" :size="20" />
      </button>
      <h2 class="truncate">{{ active?.title || '新对话' }}</h2>
      <button class="icon" :aria-label="isDark ? '浅色模式' : '深色模式'" title="切换主题" @click="toggleTheme">
        <Sun v-if="isDark" :size="19" /><Moon v-else :size="19" />
      </button>
      <button v-if="isMobile" class="icon" aria-label="新建对话" @click="choose()"><SquarePen :size="19" /></button>
      <button v-else class="icon" aria-label="使用帮助" title="使用帮助" @click="show('使用帮助')">
        <CircleHelp :size="19" />
      </button>
    </header>
    <p v-if="warning" role="alert">{{ warning }}</p>
    <div class="content">
      <ChatThread v-if="active" :key="active.id" :messages="active.messages" :busy="isBusy" @retry="retry" />
      <div v-else class="start"><WelcomePanel @ask="send" /></div>
    </div>
    <ChatComposer :key="active?.id" ref="composer" v-model="mode" :busy="isBusy" @send="send" @stop="stop" />
  </main>
  <dialog ref="dialog" aria-labelledby="dialog-title">
    <div class="heading">
      <h2 id="dialog-title">{{ panel }}</h2>
      <button class="icon" aria-label="关闭" @click="dialog?.close()"><X :size="18" /></button>
    </div>
    <template v-if="panel === '设置'">
      <button class="setting" @click="toggleTheme">切换到{{ isDark ? '浅色' : '深色' }}模式</button>
      <label class="setting">默认回答方式
        <select v-model="mode"><option value="standard">标准回答</option><option value="brief">简短回答</option></select>
      </label>
    </template>
    <template v-else>
      <p>按 Enter 发送，Shift + Enter 换行。按 Ctrl / ⌘ + K 搜索对话。</p>
      <p>点击发送区的方块可以停止生成。上滑阅读时，当前页面会暂停自动滚动。</p>
      <p>本地模拟模式下，发送「模拟失败」可以体验失败重试。</p>
    </template>
    <p>会话保存在当前浏览器中。清除网站数据会同时删除会话记录。</p>
  </dialog>
</template>

<style>
#app { display: flex; height: 100vh; height: 100dvh; overflow: hidden; }
main { display: flex; flex-direction: column; flex: 1; min-width: 0; }
header, .heading, .setting { display: flex; gap: 7px; align-items: center; }
header { min-height: 66px; padding: 0 26px 0 32px; border-bottom: 1px solid var(--border); }
header h2, .heading h2 { font-size: 16px; font-weight: 600; margin-right: auto; }
.content { flex: 1; min-height: 0; position: relative; }
.start { display: flex; height: 100%; overflow-y: auto; padding: 0 36px; }
.shade, dialog::backdrop { background: #15152d52; }
.shade { position: fixed; inset: 0; z-index: 3; }
[role=alert] { color: var(--danger); text-align: center; }
dialog { width: min(400px, 90vw); padding: 22px; background: var(--surface); color: inherit; border: none; border-radius: 18px; }
dialog p { line-height: 1.75; margin-top: 15px; color: var(--muted); }
.setting { justify-content: space-between; padding: 12px 0; }
button.setting, .setting select { color: var(--accent); }
@media (max-width: 760px) {
  header { min-height: 56px; padding-inline: 10px; gap: 2px; }
  header h2 { font-size: 15px; margin-left: 4px; }
  .start { padding-inline: 16px; }
}
</style>
