export type ColumnType = 'number' | 'text' | 'date' | 'category'
export type CellValue = string | number | null
export type ChartType = 'line' | 'bar' | 'scatter'

export interface DataColumn {
  id: string
  name: string
  type: ColumnType
  unit: string
  required: boolean
  min: number | null
  max: number | null
  decimalPlaces: number | null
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
