export type ColumnType = 'number' | 'text' | 'date' | 'category'
export type CellValue = string | number | null
export type ChartType = 'line' | 'bar' | 'scatter'
export type FormulaOperation = 'add' | 'subtract' | 'multiply' | 'divide' | 'average' | 'percentChange'

export interface FormulaDefinition {
  leftColumnId: string
  rightColumnId: string
  operation: FormulaOperation
}

export interface DataColumn {
  id: string
  name: string
  type: ColumnType
  unit: string
  required: boolean
  min: number | null
  max: number | null
  decimalPlaces: number | null
  formula?: FormulaDefinition
}

export interface DataRow {
  id: string
  values: Record<string, CellValue>
}

export interface ChartConfig {
  id: string
  name: string
  type: ChartType
  title: string
  xFieldId: string | null
  yFieldIds: string[]
  showLegend: boolean
  showGrid: boolean
  showLabels: boolean
  smooth: boolean
  showPoints: boolean
  showTrendLine: boolean
  color: string
  seriesColors: Record<string, string>
  legendPosition: 'top' | 'bottom' | 'left' | 'right'
  backgroundColor: string
  xAxisName: string
  yAxisName: string
  xMin: number | null
  xMax: number | null
  yMin: number | null
  yMax: number | null
  horizontal: boolean
  lineWidth: number
  lineStyle: 'solid' | 'dashed' | 'dotted'
  symbol: 'circle' | 'rect' | 'triangle' | 'diamond' | 'none'
  scatterSize: number
  fontSize: number
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: string
  name: string
  description: string
  version: 1
  columns: DataColumn[]
  rows: DataRow[]
  charts: ChartConfig[]
  createdAt: string
  updatedAt: string
}

export interface ValidationIssue {
  id: string
  level: 'error' | 'warning'
  code: string
  message: string
  rowId: string | null
  columnId: string | null
}

export interface ProjectBackup {
  format: 'datalab-project'
  version: 1
  exportedAt: string
  project: Project
}
