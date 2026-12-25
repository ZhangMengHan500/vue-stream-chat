<script setup lang="ts">
import { ArrowUp, ChevronDown, Layers, Square } from '@lucide/vue'
import { ref, watch } from 'vue'

import type { Mode } from '../chat/types'

const props = defineProps<{ busy: boolean }>()
const mode = defineModel<Mode>({ required: true })
const emit = defineEmits<{ send: [text: string], stop: [] }>()
const input = ref<HTMLTextAreaElement>()
const draft = ref('')

watch(draft, () => {
  const area = input.value
  if (!area) return
  area.style.height = 'auto'
  area.style.height = area.scrollHeight + 'px'
}, { flush: 'post' })

function submit() {
  if (props.busy || !draft.value.trim()) return
  emit('send', draft.value)
  draft.value = ''
  input.value?.focus()
}

function onEnter(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.shiftKey) return
  event.preventDefault()
  submit()
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <footer>
    <form class="column" @submit.prevent="submit">
      <textarea ref="input" v-model="draft" placeholder="输入消息，和轻舟聊聊…" aria-label="输入消息"
        rows="1" maxlength="4000" @keydown.enter="onEnter" />
      <div class="tools">
        <label>
          <Layers :size="16" />
          {{ mode === 'standard' ? '标准回答' : '简短回答' }}
          <ChevronDown :size="14" />
          <select v-model="mode" aria-label="回答方式">
            <option value="standard">标准回答</option>
            <option value="brief">简短回答</option>
          </select>
        </label>
        <small v-if="draft.length > 3500">{{ draft.length }} / 4000</small>
        <button v-if="busy" class="primary" type="button" aria-label="停止生成" title="停止生成" @click="emit('stop')">
          <Square :size="14" fill="currentColor" />
        </button>
        <button v-else class="primary" type="submit" aria-label="发送" title="发送" :disabled="!draft.trim()">
          <ArrowUp :size="22" :style="{ strokeWidth: 2.4 }" />
        </button>
      </div>
    </form>
    <p>内容由 AI 生成，请注意甄别</p>
  </footer>
</template>

<style scoped>
footer { padding: 12px 36px max(18px, env(safe-area-inset-bottom)); }
form {
  padding: 17px 15px 13px 19px;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  border-radius: 22px;
  transition: border-color .2s;
}
form:focus-within { border-color: var(--highlight); }
textarea { resize: none; display: block; width: 100%; font-size: 15px; line-height: 24px; max-height: min(24dvh, 168px); }
.tools { display: flex; align-items: center; margin-top: 19px; gap: 14px; }
label {
  position: relative;
  border-radius: 9px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--muted);
  margin-right: auto;
  padding: 7px 9px;
  font-size: 13px;
  background: var(--side);
}
label:hover, label:focus-within { background: var(--hover); }
label svg:first-child { color: var(--accent); }
select { opacity: 0; position: absolute; inset: 0; width: 100%; }
.primary { width: 37px; height: 37px; border-radius: 50%; }
.primary:disabled { background: #b7b1f8; }
p { font-size: 12px; color: var(--faint); text-align: center; margin-top: 13px; }
@media (max-width: 760px) {
  footer { padding: 10px 14px max(10px, env(safe-area-inset-bottom)); }
  form { padding: 13px 12px 10px 15px; border-radius: 18px; }
  textarea { font-size: 16px; }
  .tools { margin-top: 10px; }
  p { margin-top: 8px; font-size: 11px; }
}
</style>
