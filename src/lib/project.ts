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
    showTrendLine: false, color: '#2563eb', createdAt: now, updatedAt: now,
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
