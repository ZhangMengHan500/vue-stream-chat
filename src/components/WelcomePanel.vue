<script setup lang="ts">
import { ArrowUpRight, CodeXml, Lightbulb, Map, PenLine } from '@lucide/vue'

import { STARTERS } from '../chat/examples'

defineEmits<{ ask: [text: string] }>()
const icons = [PenLine, CodeXml, Map, Lightbulb]
</script>

<template>
  <section class="welcome">
    <svg class="sky" viewBox="0 0 380 146" aria-hidden="true">
      <defs>
        <linearGradient id="wing" x1="0" x2=".85" y1=".55" y2=".65">
          <stop stop-color="#b4a9ff"/><stop offset=".65" stop-color="#826eff"/><stop offset="1" stop-color="#5e49ed"/>
        </linearGradient>
        <linearGradient id="nose" x1=".64" x2=".35" y1="0" y2="1">
          <stop stop-color="#9986ff"/><stop offset="1" stop-color="#5143e4"/>
        </linearGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#dcdbff"/><stop offset="1" stop-color="#f3f2ff" stop-opacity=".1"/>
        </linearGradient>
        <path id="star" d="M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9Z"/>
      </defs>
      <g fill="url(#mist)">
        <path d="M12 103q4-12 20-11a21 21 0 0 1 40-3q17-5 23 14Z"/>
        <path d="M250 108q3-18 23-17a26 26 0 0 1 50-3q28-6 33 20Z"/>
        <path d="M92 58q4-10 14-10a14 14 0 0 1 27-2q12 0 15 12Z" opacity=".65"/>
      </g>
      <path d="M24 110C59 135 118 141 130 112C144 78 87 90 104 116C120 140 172 113 188 87"
        fill="none" stroke="#a7a1fa" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="4 6"/>
      <use href="#star" x="153" y="27" fill="#9081fc"/>
      <use href="#star" x="266" y="60" fill="#a79cff"/>
      <use href="#star" x="83" y="72" fill="#c1b9ff" transform="translate(25 22) scale(.7)"/>
      <circle cx="304" cy="43" r="2.5" fill="#c3bbff"/>
      <circle cx="126" cy="76" r="2.2" fill="#9284f8"/>
      <circle cx="246" cy="107" r="2.1" fill="#c5bbff"/>
      <path d="M141 59 250 16q5-2 3 4l-33 95q-1 4-5 1l-29-28-12 15-2-29-31-11q-5-2 0-4Z" fill="url(#wing)"/>
      <path d="m172 74 73-52-60 61-11 20Z" fill="#d6d2ff"/>
      <path d="m174 103 11-20 13 12Z" fill="#4537bc"/>
      <path d="M185 83 252 16.5q2 .5 1 3.5l-33 95q-1 4-5 1Z" fill="url(#nose)"/>
      <path d="m172 74 74-52-71 56Z" fill="#f8f7ff"/>
    </svg>
    <h1>你好，我是轻舟</h1>
    <p>今天想聊点什么？</p>
    <div class="prompts">
      <button v-for="(item, index) in STARTERS" :key="item.title" @click="$emit('ask', item.prompt)">
        <span class="tile"><component :is="icons[index]" :size="21" /></span>
        <span class="text"><strong>{{ item.title }}</strong><span>{{ item.prompt }}</span></span>
        <ArrowUpRight class="arrow" :size="16" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.welcome { max-width: 736px; width: 100%; margin: auto; text-align: center; padding: 20px 0 38px; }
.sky { display: block; width: min(342px, 80%); margin: 0 auto 8px; }
h1 { font-size: 32px; line-height: 1.4; letter-spacing: .5px; }
p { color: var(--muted); font-size: 16px; margin: 10px 0 35px; }
.prompts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
button {
  background: var(--surface);
  min-height: 88px;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 17px 16px 17px 19px;
  text-align: left;
  border-radius: 16px;
  border: 1px solid var(--border);
  box-shadow: 0 2px 5px #39366004;
}
button:hover { border-color: var(--highlight); box-shadow: 0 4px 14px #5648b910; }
.tile {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 13px;
  color: #7953ed;
  background: #f0ebff;
}
button:nth-child(2) .tile { color: #377cf3; background: #eaf3ff; }
button:nth-child(3) .tile { color: #149e83; background: #e3f8f1; }
button:nth-child(4) .tile { color: #e68a25; background: #fff3de; }
.text { display: grid; gap: 6px; font-size: 13px; color: var(--muted); }
strong { font-size: 15px; font-weight: 600; color: var(--text); }
.arrow { margin-left: auto; align-self: flex-start; color: var(--faint); flex: none; }
button:hover .arrow { color: var(--accent); }
@media (max-height: 760px) {
  .sky { width: 245px; }
  p { margin: 6px 0 22px; }
  .welcome { padding: 8px 0 15px; }
}
@media (max-width: 1060px) {
  button { padding: 14px; gap: 10px; }
  .arrow { display: none; }
}
@media (max-width: 620px) {
  .welcome { padding: 8px 0 22px; }
  h1 { font-size: 25px; }
  p { margin: 7px 0 26px; font-size: 14px; }
  .sky { width: 245px; }
  .prompts { gap: 10px; }
  button { display: flex; align-items: flex-start; position: relative; padding: 14px; border-radius: 14px; }
  .tile { width: 33px; height: 33px; border-radius: 10px; position: absolute; top: 13px; }
  strong { padding-left: 41px; font-size: 14px; line-height: 32px; }
  .text { align-content: start; gap: 9px; font-size: 12px; line-height: 1.6; min-height: 79px; }
}
@media (max-width: 365px) {
  button { padding: 10px; }
  .tile { width: 28px; height: 28px; }
  strong { padding-left: 33px; }
}
</style>
