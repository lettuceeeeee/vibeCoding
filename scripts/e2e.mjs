import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'D:\\download\\SLBrowser\\SLBrowser.exe',
  headless: true,
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:5173/vibeCoding/', { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'DataLab', exact: true }).waitFor()
  await page.getByRole('button', { name: /体验示例/ }).click()
  await page.locator('.project-title').waitFor()
  if (await page.locator('.project-title').inputValue() !== '温度变化实验') throw new Error('示例项目未正确打开')
  const rows = await page.locator('.data-table tbody tr').count()
  if (rows !== 5) throw new Error(`示例数据应为5行，实际为${rows}行`)

  const temperature = page.getByLabel('第1行温度')
  await temperature.fill('23.5')
  await page.getByText('● 已保存').waitFor()
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByLabel('第1行温度').inputValue() !== '23.5') throw new Error('刷新后数据未从IndexedDB恢复')

  await page.getByRole('button', { name: '数据校验' }).click()
  await page.getByText('校验通过，没有发现问题').waitFor()
  await page.getByRole('button', { name: '图表', exact: true }).click()
  await page.locator('.chart-canvas canvas').waitFor()
  if (await page.locator('.chart-items > button').count() !== 2) throw new Error('示例项目应包含2个图表')

  await page.getByRole('button', { name: '导出', exact: true }).click()
  await page.getByRole('button', { name: '导出 CSV' }).waitFor()
  await page.getByRole('button', { name: '导出项目备份' }).waitFor()
  await page.screenshot({ path: 'artifacts/datalab-demo.png', fullPage: true })
  if (errors.length) throw new Error(`页面运行错误：${errors.join('; ')}`)
  console.log('E2E passed: create sample → edit → auto-save → reload → validate → chart → export')
} finally {
  await browser.close()
}
