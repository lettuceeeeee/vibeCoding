import { nanoid } from 'nanoid'
import type { ChartConfig, ColumnType, DataColumn, DataRow, Project } from '../types'

export function makeColumn(name: string, type: ColumnType = 'text', unit = ''): DataColumn {
  return { id: nanoid(), name, type, unit, required: false, min: null, max: null, decimalPlaces: null }
}

export function makeRow(columns: DataColumn[], values: Array<string | number | null> = []): DataRow {
  return {
    id: nanoid(),
    values: Object.fromEntries(columns.map((column, index) => [column.id, values[index] ?? null])),
  }
}

export function makeChart(type: ChartConfig['type'] = 'line'): ChartConfig {
  const now = new Date().toISOString()
  const label = type === 'line' ? '折线图' : type === 'bar' ? '柱状图' : '散点图'
  return {
    id: nanoid(), name: `未命名${label}`, type, title: label, xFieldId: null, yFieldIds: [],
    showLegend: true, showGrid: true, showLabels: false, smooth: false, showPoints: true,
    showTrendLine: false, color: '#245b78', seriesColors: {}, legendPosition: 'top',
    backgroundColor: '#ffffff', xAxisName: '', yAxisName: '', xMin: null, xMax: null,
    yMin: null, yMax: null, horizontal: false, lineWidth: 2, lineStyle: 'solid',
    symbol: 'circle', scatterSize: 10, fontSize: 12, createdAt: now, updatedAt: now,
  }
}

export function createBlankProject(name = '未命名项目'): Project {
  const now = new Date().toISOString()
  const columns = [makeColumn('变量1', 'number'), makeColumn('变量2', 'number'), makeColumn('分组', 'category')]
  return {
    id: nanoid(), name, description: '', version: 1, columns,
    rows: Array.from({ length: 5 }, () => makeRow(columns)), charts: [], createdAt: now, updatedAt: now,
  }
}

export function createSampleProject(): Project {
  const project = createBlankProject('温度变化实验')
  project.description = '记录加热过程中温度随时间的变化'
  project.columns[0] = { ...project.columns[0], name: '时间', unit: 's', type: 'number' }
  project.columns[1] = { ...project.columns[1], name: '温度', unit: '℃', type: 'number' }
  project.columns[2] = { ...project.columns[2], name: '实验组', type: 'category' }
  const values = [[0, 22.1, 'A组'], [10, 25.4, 'A组'], [20, 29.8, 'A组'], [30, 34.2, 'A组'], [40, 39.1, 'A组']]
  project.rows = values.map((row) => makeRow(project.columns, row))
  const line = makeChart('line')
  line.name = '温度变化折线图'; line.title = '温度随时间变化'; line.xFieldId = project.columns[0].id; line.yFieldIds = [project.columns[1].id]
  const scatter = makeChart('scatter')
  scatter.name = '温度趋势散点图'; scatter.title = '温度与时间关系'; scatter.xFieldId = project.columns[0].id; scatter.yFieldIds = [project.columns[1].id]; scatter.showTrendLine = true
  project.charts = [line, scatter]
  return project
}

export function createHookeLawProject(): Project {
  const project = createBlankProject('胡克定律实验')
  project.description = '根据负载与弹簧伸长量计算线性趋势和拟合优度'
  project.columns[0] = { ...project.columns[0], name: '负载', unit: 'N', type: 'number', min: 0 }
  project.columns[1] = { ...project.columns[1], name: '伸长量', unit: 'cm', type: 'number', min: 0 }
  project.columns[2] = { ...project.columns[2], name: '测量批次', type: 'category' }
  const values = [[0, 0.1, '第1批'], [1, 0.82, '第1批'], [2, 1.61, '第1批'], [3, 2.36, '第1批'], [4, 3.19, '第1批'], [5, 3.91, '第1批'], [6, 4.75, '第1批']]
  project.rows = values.map((row) => makeRow(project.columns, row))
  const scatter = makeChart('scatter')
  scatter.name = '负载与伸长量拟合'; scatter.title = '弹簧伸长量与负载关系'; scatter.xFieldId = project.columns[0].id; scatter.yFieldIds = [project.columns[1].id]; scatter.showTrendLine = true
  project.charts = [scatter]
  return project
}

export function createGrowthProject(): Project {
  const project = createBlankProject('植物生长对比实验')
  project.description = '比较三种实验条件下植物高度随周次的变化'
  project.columns[0] = { ...project.columns[0], name: '周次', unit: '周', type: 'number', min: 1 }
  project.columns[1] = { ...project.columns[1], name: '对照组', unit: 'cm', type: 'number', min: 0 }
  project.columns[2] = { ...project.columns[2], name: '低浓度组', unit: 'cm', type: 'number', min: 0 }
  project.columns.push(makeColumn('高浓度组', 'number', 'cm'))
  const values = [[1, 3.2, 3.4, 3.1], [2, 5.1, 5.8, 4.7], [3, 7.4, 8.6, 6.5], [4, 9.3, 11.2, 8.0], [5, 11.5, 14.1, 9.2], [6, 13.1, 16.8, 10.1]]
  project.rows = values.map((row) => makeRow(project.columns, row))
  const line = makeChart('line')
  line.name = '各组生长趋势'; line.title = '不同实验条件下的植物生长趋势'; line.xFieldId = project.columns[0].id; line.yFieldIds = project.columns.slice(1).map((column) => column.id); line.smooth = true
  const bar = makeChart('bar')
  bar.name = '各周高度对比'; bar.title = '各实验组每周高度对比'; bar.xFieldId = project.columns[0].id; bar.yFieldIds = project.columns.slice(1).map((column) => column.id)
  project.charts = [line, bar]
  return project
}

export function createValidationProject(): Project {
  const project = createBlankProject('数据校验练习')
  project.description = '包含空值、非法数值、越界数值、错误日期和重复行，用于测试校验功能'
  project.columns[0] = { ...project.columns[0], name: '样品编号', type: 'text', required: true }
  project.columns[1] = { ...project.columns[1], name: '质量', unit: 'g', type: 'number', required: true, min: 0, max: 100 }
  project.columns[2] = { ...project.columns[2], name: '测量日期', type: 'date', required: true }
  const values = [
    ['S-001', 22.4, '2026-12-01'], ['S-002', 31.8, '2026-12-01'], ['', 18.2, '2026-12-02'],
    ['S-004', '无法称量', '2026-12-02'], ['S-005', 135, '2026-13-40'], ['S-002', 31.8, '2026-12-01'],
  ]
  project.rows = values.map((row) => makeRow(project.columns, row))
  project.charts = []
  return project
}

export function createDemoProjects(): Project[] {
  return [createSampleProject(), createHookeLawProject(), createGrowthProject(), createValidationProject()]
}
