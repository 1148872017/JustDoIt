import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '.tmp', 'shots')
fs.mkdirSync(OUT, { recursive: true })

const shot = async (page, name) => {
  await page.waitForTimeout(320)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('shot', name)
}

const SMALL_PLAN = `# 周三：测试日
### 训练
| 动作名称 | 方案 | 休息（s） | 动作要领与注意事项 | 临时替换方案 |
|---|---|---|---|---|
| 平板支撑 | 5秒×2组 | 5 | 收紧肚子<br>别塌腰 | 居家：跪姿平板 5秒×2组 |
| 俯卧撑 | 10次×2组 | 5 | 手肘约45° | |
`

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
)
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
})
const page = await ctx.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text())
})
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message))

await page.goto('http://127.0.0.1:5178/', { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await shot(page, '01-today-empty')

// 导入示例
await page.getByRole('button', { name: '导入训练计划' }).click()
await page.waitForTimeout(300)
await shot(page, '02-import-step1')
await page.getByRole('button', { name: /载入示例计划/ }).click()
await page.waitForTimeout(600)
await shot(page, '03-import-preview')
const previewText = await page.locator('.card').first().innerText()
console.log('PREVIEW:', previewText.replace(/\n/g, ' | '))

await page.getByRole('button', { name: '确认导入' }).click()
await page.waitForTimeout(400)
await shot(page, '04-import-confirm')
await page.getByRole('button', { name: '确认覆盖' }).click()
await page.waitForTimeout(700)
await shot(page, '05-week')

await page.locator('.tabbar button', { hasText: '今日' }).click()
await page.waitForTimeout(500)
await shot(page, '06-today')

// 换成小计划，方便快速走完流程
await page.locator('.tabbar button', { hasText: '设置' }).click()
await page.waitForTimeout(300)
await shot(page, '07-settings')
await page.getByRole('button', { name: /导入 \/ 替换方案/ }).click()
await page.waitForTimeout(300)
await page.getByRole('button', { name: '粘贴 Markdown 文本' }).click()
await page.waitForTimeout(200)
await page.locator('.modal textarea').fill(SMALL_PLAN)
await page.getByRole('button', { name: '解析' }).click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: '确认导入' }).click()
await page.waitForTimeout(300)
await page.getByRole('button', { name: '确认覆盖' }).click()
await page.waitForTimeout(600)
await page.getByRole('button', { name: /今日/ }).click()
await page.waitForTimeout(500)
await shot(page, '08-today-small')

// 训练
await page.getByRole('button', { name: /开始训练|继续训练/ }).click()
await page.waitForTimeout(500)
await shot(page, '09-ready')

await page.getByRole('button', { name: '开 始' }).click()
await page.waitForTimeout(400)
await shot(page, '10-leadin')
await page.waitForTimeout(3000)
await shot(page, '11-timing')

await page.waitForTimeout(2600)
await shot(page, '12-timeup')

await page.getByRole('button', { name: '+15s 继续' }).click()
await page.waitForTimeout(500)
await shot(page, '13-plus15')

await page.waitForTimeout(15500)
await page.getByRole('button', { name: '完 成' }).click()
await page.waitForTimeout(500)
await shot(page, '14-rest')

await page.getByRole('button', { name: '跳过休息' }).click()
await page.waitForTimeout(500)
await shot(page, '15-ready2')

await page.getByRole('button', { name: '开 始' }).click()
await page.waitForTimeout(3600)
await shot(page, '16-timing2')
await page.getByRole('button', { name: '完 成' }).click()
await page.waitForTimeout(500)
await shot(page, '17-transition')

await page.getByRole('button', { name: '跳过休息' }).click()
await page.waitForTimeout(500)
await shot(page, '18-ready-reps')
await page.getByRole('button', { name: '开 始' }).click()
await page.waitForTimeout(3600)
await shot(page, '19-active')
await page.getByRole('button', { name: '完 成' }).click()
await page.waitForTimeout(400)
await page.getByRole('button', { name: '跳过休息' }).click()
await page.waitForTimeout(400)
await page.getByRole('button', { name: '开 始' }).click()
await page.waitForTimeout(3600)
await page.getByRole('button', { name: '完 成' }).click()
await page.waitForTimeout(600)
await shot(page, '20-done')

// 替换动作面板
await page.getByRole('button', { name: '返回今日' }).click()
await page.waitForTimeout(400)
await shot(page, '21-today-after')

await browser.close()
console.log('done')
