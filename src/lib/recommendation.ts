import type { ChartType, Project } from '../types'

export interface ChartRecommendation {
  id: string
  type: ChartType
  title: string
  xFieldId: string
  yFieldIds: string[]
  reason: string
  showTrendLine: boolean
}

const hasTimeMeaning = (name: string) => /时间|日期|周次|月份|年份|time|date|week|month|year/i.test(name)

export function recommendCharts(project: Project): ChartRecommendation[] {
  const numeric = project.columns.filter((column) => column.type === 'number')
  const dimensions = project.columns.filter((column) => column.type === 'date' || column.type === 'category' || column.type === 'text')
  const timed = project.columns.find((column) => column.type === 'date' || hasTimeMeaning(column.name))
  const results: ChartRecommendation[] = []

  if (timed) {
    const ys = numeric.filter((column) => column.id !== timed.id).slice(0, 5)
    if (ys.length) results.push({ id: 'time-line', type: 'line', title: `${ys.map((item) => item.name).join('、')}变化趋势`, xFieldId: timed.id, yFieldIds: ys.map((item) => item.id), reason: `“${timed.name}”具有时间顺序，折线图适合观察连续变化。`, showTrendLine: false })
  }

  const dimension = dimensions[0]
  if (dimension && numeric.length) {
    const ys = numeric.filter((column) => column.id !== dimension.id).slice(0, 5)
    if (ys.length) results.push({ id: 'category-bar', type: 'bar', title: `按${dimension.name}对比`, xFieldId: dimension.id, yFieldIds: ys.map((item) => item.id), reason: `“${dimension.name}”是分类字段，柱状图便于比较各类别的数值差异。`, showTrendLine: false })
  }

  if (numeric.length >= 2) {
    const [x, y] = numeric
    results.push({ id: 'numeric-scatter', type: 'scatter', title: `${y.name}与${x.name}关系`, xFieldId: x.id, yFieldIds: [y.id], reason: `两个数值字段适合用散点图判断相关性，并用线性趋势线查看拟合方向。`, showTrendLine: project.rows.length >= 3 })
  }

  if (!results.length && numeric.length) {
    const x = project.columns.find((column) => column.id !== numeric[0].id)
    if (x) results.push({ id: 'fallback-bar', type: 'bar', title: `${numeric[0].name}对比`, xFieldId: x.id, yFieldIds: [numeric[0].id], reason: '当前数据包含一个数值字段，柱状图适合做基础对比。', showTrendLine: false })
  }
  return results.slice(0, 3)
}
