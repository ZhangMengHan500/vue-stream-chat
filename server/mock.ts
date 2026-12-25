import { EXAMPLES, STARTERS } from '../src/chat/examples'
import type { ChatRequest } from '../src/chat/types'

const ANSWERS = [
  '您好，感谢您今天抽出时间和我交流。\n\n您提到团队正在改进新用户的首次使用体验，我很感兴趣。之前做注册流程改版时，我也花了不少时间观察用户在哪一步停下来。很期待有机会和团队一起解决这类问题。\n\n如果需要补充项目材料，请随时联系我。再次感谢，祝工作顺利！',
  '防抖的关键是每次调用都取消上一次预约，只在最后一次调用后执行。\n\n```js\nfunction debounce(fn, delay = 300) {\n  let timer\n  return function (...args) {\n    clearTimeout(timer)\n    timer = setTimeout(() => fn.apply(this, args), delay)\n  }\n}\n\nconst search = debounce(console.log)\nsearch("Vue")\nsearch("Vue 3")\n```\n\n两次调用间隔不到 300 毫秒，控制台只会打印一次 `Vue 3`。',
  '周六看湖，周日进山。住在龙翔桥附近，两天都方便出发。\n\n**周六 · 西湖边**\n\n一早从断桥沿白堤走到孤山，逛逛西泠印社。午后坐船去三潭印月，从花港观鱼上岸，傍晚去太子湾散步。\n\n**周日 · 茶园里**\n\n早上从龙井村慢慢走到九溪烟树，沿途有茶田和溪流。午饭后如果还有时间，顺路去钱塘江边坐坐。\n\n下雨的话，把山路换成中国茶叶博物馆，出发前留意开放时间。',
  '可以从一个具体的声音开始。这里有三个能直接开录的选题。\n\n1. **末班车里的人**。在终点站下车的人，为什么这么晚才回家？\n2. **家里最老的东西**。请朋友带来一件舍不得扔的旧物，聊聊它的来历。\n3. **街角换了招牌**。找一家开了十年的小店，问问老板记忆里这条街的样子。\n\n第一期我会选旧物。录音时让嘉宾先不说名字，只描述触感和声音，让听众猜一猜。'
]

function answerFor(messages: ChatRequest['messages']) {
  const question = messages.at(-1)!.content.trim()
  const starter = STARTERS.findIndex(item => question.includes(item.prompt))
  if (ANSWERS[starter]) return ANSWERS[starter]
  const example = EXAMPLES.find(item => question.includes(item.question))
  if (example) return example.answer
  if (question === '模拟失败') return '重试成功。上一次请求没有完成，这次从头生成了回复。'
  if (/^(你好|嗨|hello|hi)[！!。\s]*$/i.test(question)) {
    return '你好，我是轻舟。想试试流式回答的话，可以问我「安排一次杭州周末两日游」，也可以在生成途中点停止，看看已经收到的内容会不会保留。'
  }
  const previous = messages.at(-3)?.content
  const context = previous ? '上一轮的问题是「' + previous.slice(0, 40) + '」。' : ''
  return context + '收到了「' + question.slice(0, 80) + '」。\n\n当前使用的是本地模拟服务，只能回答预设问题。你可以试试这两句。\n\n- ' + STARTERS[1]!.prompt + '\n- ' + STARTERS[2]!.prompt + '\n\n要自由提问，可以按 README 中的步骤接入真实模型。'
}

/** 按完整事件分片，取消请求后不再安排下一次写入。 */
export function mockChat(request: ChatRequest): Response {
  const { messages, mode, retry } = request
  if (!retry && messages.at(-1)?.content === '模拟失败') {
    return new Response(null, { status: 503 })
  }
  const answer = answerFor(messages)
  const chars = Array.from(mode === 'brief' ? answer.split('\n\n')[0]! : answer)
  const encoder = new TextEncoder()
  let timer: ReturnType<typeof setTimeout>
  let offset = 0
  const stream = new ReadableStream({
    start(controller) {
      function write() {
        if (offset >= chars.length) {
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
          return
        }
        const content = chars.slice(offset, offset + 3).join('')
        const chunk = { choices: [{ delta: { content } }] }
        controller.enqueue(encoder.encode('data: ' + JSON.stringify(chunk) + '\n\n'))
        offset += 3
        timer = setTimeout(write, 55)
      }
      timer = setTimeout(write, 320)
    },
    cancel() {
      clearTimeout(timer)
    }
  })
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
}
