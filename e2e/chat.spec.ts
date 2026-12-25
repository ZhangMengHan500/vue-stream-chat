import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const composer = (page: Page) => page.getByRole('textbox', { name: '输入消息' })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('问题逐步返回，停止后保留片段并可刷新', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', message => {
    if (message.type() === 'warning') warnings.push(message.text())
  })
  await page.getByText('旅行规划').click()
  await expect(page.getByText(/周六看湖/)).toBeVisible()
  await button(page, '停止生成').click()
  await expect(page.getByText('已停止生成')).toBeVisible()
  await expect(page.getByText(/中国茶叶博物馆/)).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(/周六看湖/)).toBeVisible()
  await expect(button(page, '重试')).toBeVisible()
  expect(warnings.filter(text => text.includes('关闭事件流失败'))).toEqual([])
})

test('503 后重试原问题，消息不重复', async ({ page }) => {
  await composer(page).fill('模拟失败')
  await composer(page).press('Enter')
  await expect(page.getByRole('alert')).toContainText('503')
  await button(page, '重试').click()
  await expect(page.getByText(/重试成功/)).toBeVisible()
  await expect(button(page, '重新生成')).toBeVisible()
  await expect(page.getByRole('article', { name: '我' })).toHaveCount(1)
  await expect(page.getByRole('article', { name: '轻舟' })).toHaveCount(1)
})

test('切换会话中止旧流，搜索和新建互不干扰', async ({ page }) => {
  await page.getByText('编程助手').click()
  await expect(button(page, '停止生成')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox').fill('京都')
  await page.getByText('京都三日游路线').click()
  await expect(page.getByText(/每天只挑一个区域/)).toBeVisible()
  await page.getByRole('searchbox').clear()
  await page.getByText('用 JS 写一个防抖函数').click()
  await expect(page.getByText('已停止生成')).toBeVisible()
  await button(page, '新建对话').click()
  await expect(page.getByRole('article')).toHaveCount(0)
})

test('窄屏抽屉能进入和删除会话，无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await button(page, '打开侧栏').click()
  await page.getByText('Vue 3 组合式 API 入门').click()
  await expect(page.getByRole('complementary')).toBeHidden()
  await expect(page.locator('pre')).toContainText('count.value')
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBe(360)
  await button(page, '打开侧栏').click()
  page.once('dialog', dialog => dialog.accept().catch(console.error))
  await button(page, '删除对话').first().click()
  await expect(page.getByText('Vue 3 组合式 API 入门')).toHaveCount(0)
})

test('拒绝空白输入，组合输入和换行不会误发', async ({ page }) => {
  const area = composer(page)
  await area.fill('   ')
  await expect(button(page, '发送')).toBeDisabled()
  await area.fill('你好')
  await area.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await area.press('Shift+Enter')
  await expect(area).toHaveValue('你好\n')
  await expect(page.getByRole('article')).toHaveCount(0)
})

test('长回答自动滚动，上翻可暂停跟随', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 520 })
  await page.getByText('编程助手').click()
  const thread = page.locator('.thread')
  await expect.poll(() => thread.evaluate(node => node.scrollTop)).toBeGreaterThan(90)
  await thread.evaluate(node => { node.scrollTop = 0 })
  await expect(button(page, '回到底部')).toBeVisible()
  await expect(button(page, '重新生成')).toBeVisible()
  expect(await thread.evaluate(node => node.scrollTop)).toBe(0)
  await button(page, '回到底部').click()
  await expect(button(page, '重新生成')).toBeInViewport()
})
