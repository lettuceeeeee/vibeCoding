import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'

const browserCandidates = [
  process.env.DATALAB_BROWSER_PATH,
  'D:\\download\\SLBrowser\\SLBrowser.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean)
const executablePath = browserCandidates.find((path) => existsSync(path))
if (!executablePath) throw new Error('未找到Chromium浏览器，请通过 DATALAB_BROWSER_PATH 指定可执行文件路径')

const browser = await chromium.launch({
  executablePath,
  headless: true,
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:5173/vibeCoding/', { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'DataLab', exact: true }).waitFor()
  await page.locator('input[type="file"][accept=".csv,text/csv"]').setInputFiles('scripts/fixtures/csv-preview.csv')
  const importDialog = page.getByRole('dialog', { name: '确认数据后再导入' })
  await importDialog.waitFor()
  await importDialog.getByText('3 数据行').waitFor()
  await importDialog.getByLabel('实验组字段类型').selectOption('category')
  await page.screenshot({ path: 'artifacts/datalab-csv-preview.png', fullPage: true })
  await importDialog.getByRole('button', { name: '创建项目' }).click()
  await page.locator('.project-title').waitFor()
  if (await page.locator('.project-title').inputValue() !== 'csv-preview') throw new Error('CSV预览确认后未正确创建项目')
  await page.getByRole('button', { name: 'DataLab', exact: true }).click()
  await page.getByRole('button', { name: /载入测试案例/ }).click()
  await page.getByText(/已载入4个测试案例/).waitFor()
  await page.screenshot({ path: 'artifacts/datalab-home.png', fullPage: true })
  const validationCard = page.locator('.project-card').filter({ hasText: '数据校验练习' })
  await validationCard.getByRole('button', { name: '打开项目' }).click()
  await page.getByRole('button', { name: '清理数据' }).click()
  const cleaningDialog = page.getByRole('dialog', { name: '选择要执行的操作' })
  await cleaningDialog.getByText(/删除完全重复行/).waitFor()
  await page.screenshot({ path: 'artifacts/datalab-cleaning.png', fullPage: true })
  await cleaningDialog.getByRole('button', { name: '执行清洗' }).click()
  if (await page.locator('.data-table tbody tr').count() !== 5) throw new Error('安全清洗未删除重复行')
  await page.getByRole('button', { name: '撤销' }).click()
  if (await page.locator('.data-table tbody tr').count() !== 6) throw new Error('撤销未恢复清洗前数据')
  await page.getByRole('button', { name: 'DataLab', exact: true }).click()
  const temperatureCard = page.locator('.project-card').filter({ hasText: '温度变化实验' })
  await temperatureCard.getByRole('button', { name: '打开项目' }).click()
  await page.locator('.project-title').waitFor()
  if (await page.locator('.project-title').inputValue() !== '温度变化实验') throw new Error('示例项目未正确打开')
  const rows = await page.locator('.data-table tbody tr').count()
  if (rows !== 5) throw new Error(`示例数据应为5行，实际为${rows}行`)

  const temperature = page.getByLabel('第1行温度')
  await temperature.fill('23.5')
  await page.getByRole('button', { name: '撤销' }).click()
  if (await temperature.inputValue() !== '22.1') throw new Error('单元格撤销未恢复原值')
  await page.getByRole('button', { name: '重做' }).click()
  if (await temperature.inputValue() !== '23.5') throw new Error('单元格重做未恢复修改值')
  await page.getByText('● 已保存').waitFor()
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByLabel('第1行温度').inputValue() !== '23.5') throw new Error('刷新后数据未从IndexedDB恢复')

  await page.getByRole('button', { name: '数据校验' }).click()
  await page.getByText('校验通过，没有发现问题').waitFor()
  await page.getByRole('button', { name: /计算列/ }).click()
  const formulaDialog = page.getByRole('dialog', { name: '新建公式列' })
  await formulaDialog.getByLabel('结果字段名称').fill('温度差')
  await formulaDialog.getByLabel('运算').selectOption('subtract')
  await formulaDialog.getByRole('button', { name: '创建公式列' }).click()
  const formulaCell = page.getByLabel('第1行温度差')
  if (await formulaCell.isEditable()) throw new Error('公式列应为只读')
  if (await formulaCell.inputValue() !== '-23.5') throw new Error(`公式初始结果错误：${await formulaCell.inputValue()}`)
  await page.getByLabel('第1行时间').fill('1')
  if (await formulaCell.inputValue() !== '-22.5') throw new Error(`源数据修改后公式未自动重算：${await formulaCell.inputValue()}`)

  await page.getByRole('button', { name: '图表', exact: true }).click()
  await page.locator('.chart-canvas canvas').waitFor()
  if (await page.locator('.chart-items > button').count() !== 2) throw new Error('示例项目应包含2个图表')
  await page.getByRole('button', { name: '智能推荐图表' }).click()
  await page.getByText('本地智能推荐').waitFor()
  await page.locator('.recommend-panel article').first().getByRole('button', { name: '采用建议' }).click()
  if (await page.locator('.chart-items > button').count() !== 3) throw new Error('采用智能推荐后应新增图表')
  await page.getByRole('button', { name: '看板', exact: true }).click()
  await page.getByRole('heading', { name: '数据看板' }).waitFor()
  if (await page.locator('.dashboard-grid article').count() !== 3) throw new Error('看板未展示全部图表')
  await page.getByLabel('筛选字段').selectOption({ label: '实验组' })
  await page.getByLabel('筛选值').selectOption({ label: 'A组' })
  await page.getByText('/ 5 行数据').waitFor()
  if (await page.locator('.dashboard-count b').textContent() !== '3') throw new Error('共享筛选未同步更新看板行数')
  await page.screenshot({ path: 'artifacts/datalab-dashboard.png', fullPage: true })

  await page.getByRole('button', { name: 'DataLab', exact: true }).click()
  const growthCard = page.locator('.project-card').filter({ hasText: '植物生长对比实验' })
  await growthCard.getByRole('button', { name: '打开项目' }).click()
  await page.getByRole('button', { name: '图表', exact: true }).click()
  await page.locator('.chart-canvas canvas').waitFor()
  const selectedSeries = await page.locator('.series-row input[type="checkbox"]:checked').count()
  if (selectedSeries !== 3) throw new Error(`多系列图表应选中3个Y字段，实际为${selectedSeries}个`)
  await page.getByLabel('图例位置').selectOption('bottom')
  await page.screenshot({ path: 'artifacts/datalab-chart.png', fullPage: true })

  await page.getByRole('button', { name: '导出', exact: true }).click()
  await page.getByRole('button', { name: '导出 CSV' }).waitFor()
  await page.getByRole('button', { name: '导出项目备份' }).waitFor()
  await page.screenshot({ path: 'artifacts/datalab-demo.png', fullPage: true })
  if (errors.length) throw new Error(`页面运行错误：${errors.join('; ')}`)
  console.log('E2E passed: CSV preview → cleaning/undo → cell undo/redo → auto-save → validation → formula recalculation → recommendation → linked dashboard → multi-series chart → export')
} finally {
  await browser.close()
}
