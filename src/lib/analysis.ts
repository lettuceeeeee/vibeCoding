import { nanoid } from 'nanoid'
import type { DataColumn, DataRow, ValidationIssue } from '../types'

export interface Statistics {
  total: number; valid: number; missing: number; invalid: number
  min: number | null; max: number | null; mean: number | null; median: number | null; stdDev: number | null
}

export function numericValues(rows: DataRow[], columnId: string): number[] {
  return rows.map((row) => row.values[columnId]).filter((value): value is string | number => value !== null && value !== '')
    .map(Number).filter(Number.isFinite)
}

export function statistics(rows: DataRow[], columnId: string): Statistics {
  const raw = rows.map((row) => row.values[columnId])
  const values = numericValues(rows, columnId).sort((a, b) => a - b)
  const missing = raw.filter((value) => value === null || value === '').length
  const invalid = raw.length - missing - values.length
  const mean = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  const median = values.length ? (values[Math.floor((values.length - 1) / 2)] + values[Math.ceil((values.length - 1) / 2)]) / 2 : null
  const stdDev = values.length > 1 && mean !== null
    ? Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1)) : null
  return { total: rows.length, valid: values.length, missing, invalid, min: values[0] ?? null, max: values.at(-1) ?? null, mean, median, stdDev }
}

export function regression(points: Array<[number, number]>) {
  if (points.length < 2 || new Set(points.map(([x]) => x)).size < 2) return null
  const n = points.length
  const sx = points.reduce((sum, [x]) => sum + x, 0)
  const sy = points.reduce((sum, [, y]) => sum + y, 0)
  const sxx = points.reduce((sum, [x]) => sum + x * x, 0)
  const sxy = points.reduce((sum, [x, y]) => sum + x * y, 0)
  const denominator = n * sxx - sx * sx
  const slope = (n * sxy - sx * sy) / denominator
  const intercept = (sy - slope * sx) / n
  const meanY = sy / n
  const ssTotal = points.reduce((sum, [, y]) => sum + (y - meanY) ** 2, 0)
  const ssResidual = points.reduce((sum, [x, y]) => sum + (y - (slope * x + intercept)) ** 2, 0)
  const rSquared = ssTotal === 0 ? 1 : 1 - ssResidual / ssTotal
  const meanX = sx / n
  const covariance = points.reduce((sum, [x, y]) => sum + (x - meanX) * (y - meanY), 0)
  const spread = Math.sqrt(points.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0) * ssTotal)
  return { slope, intercept, rSquared, correlation: spread === 0 ? 0 : covariance / spread }
}

export function validate(columns: DataColumn[], rows: DataRow[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const names = new Map<string, number>()
  columns.forEach((column) => names.set(column.name.trim(), (names.get(column.name.trim()) ?? 0) + 1))
  columns.forEach((column) => {
    if (!column.name.trim()) issues.push({ id: nanoid(), level: 'error', code: 'V001', message: '存在未命名字段', rowId: null, columnId: column.id })
    else if ((names.get(column.name.trim()) ?? 0) > 1) issues.push({ id: nanoid(), level: 'error', code: 'V002', message: `字段名称“${column.name}”重复`, rowId: null, columnId: column.id })
  })
  rows.forEach((row, rowIndex) => columns.forEach((column) => {
    const value = row.values[column.id]
    const empty = value === null || String(value).trim() === ''
    if (empty && column.required) issues.push({ id: nanoid(), level: 'error', code: 'V003', message: `第${rowIndex + 1}行“${column.name}”不能为空`, rowId: row.id, columnId: column.id })
    if (!empty && column.type === 'number') {
      const number = Number(value)
      if (!Number.isFinite(number)) issues.push({ id: nanoid(), level: 'error', code: 'V004', message: `第${rowIndex + 1}行“${column.name}”应为数字`, rowId: row.id, columnId: column.id })
      else if ((column.min !== null && number < column.min) || (column.max !== null && number > column.max)) issues.push({ id: nanoid(), level: 'warning', code: 'V005', message: `第${rowIndex + 1}行“${column.name}”超出设置范围`, rowId: row.id, columnId: column.id })
    }
    if (!empty && column.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) issues.push({ id: nanoid(), level: 'error', code: 'V006', message: `第${rowIndex + 1}行“${column.name}”日期格式无效`, rowId: row.id, columnId: column.id })
  }))
  const seen = new Map<string, number>()
  rows.forEach((row, index) => {
    const signature = JSON.stringify(columns.map((column) => row.values[column.id] ?? null))
    if (seen.has(signature) && columns.some((column) => row.values[column.id] !== null)) issues.push({ id: nanoid(), level: 'warning', code: 'V007', message: `第${index + 1}行与第${(seen.get(signature) ?? 0) + 1}行重复`, rowId: row.id, columnId: null })
    else seen.set(signature, index)
  })
  return issues
}
