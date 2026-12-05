import Papa from 'papaparse'
import type { ParseResult } from 'papaparse'
import { nanoid } from 'nanoid'
import type { ColumnType, DataColumn, DataRow, Project, ProjectBackup } from '../types'
import { makeColumn, makeRow } from './project'

export function download(content: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function safeName(name: string) { return name.replace(/[\\/:*?"<>|]/g, '_').trim() || '未命名' }
export function dateStamp() { return new Date().toISOString().slice(0, 10).replaceAll('-', '') }

export function exportCsv(project: Project) {
  const data = project.rows.map((row) => Object.fromEntries(project.columns.map((column) => [column.name, row.values[column.id] ?? ''])))
  const csv = Papa.unparse(data, { columns: project.columns.map((column) => column.name) })
  download('\ufeff' + csv, `${safeName(project.name)}_数据_${dateStamp()}.csv`, 'text/csv;charset=utf-8')
}

export function exportBackup(project: Project) {
  const backup: ProjectBackup = { format: 'datalab-project', version: 1, exportedAt: new Date().toISOString(), project }
  download(JSON.stringify(backup, null, 2), `${safeName(project.name)}_备份_${dateStamp()}.datalab.json`, 'application/json;charset=utf-8')
}

export interface ParsedCsv {
  columns: DataColumn[]
  rows: DataRow[]
  warnings: string[]
}

function buildParsedCsv(result: ParseResult<string[]>): ParsedCsv {
  if (result.errors.length && !result.data.length) throw new Error(result.errors[0].message)
  const matrix = result.data
  if (matrix.length < 2) throw new Error('CSV至少需要表头和一行数据')
  if (matrix.length - 1 > 10000 || matrix[0].length > 100) throw new Error('CSV最多支持10000行、100列')
  const warnings = [...new Set(result.errors.map((error) => `第${(error.row ?? 0) + 1}行：${error.message}`))]
  const expectedColumns = matrix[0].length
  const inconsistentRows = matrix.slice(1).filter((row) => row.length !== expectedColumns).length
  if (inconsistentRows) warnings.push(`有 ${inconsistentRows} 行的列数与表头不一致，缺少的单元格将按空值处理。`)
  if (matrix.some((row) => row.some((value) => String(value).includes('�')))) warnings.push('文件中出现无法识别的字符，请确认CSV使用UTF-8编码。')
  const used = new Map<string, number>()
  const headers = matrix[0].map((raw, index) => {
    const original = String(raw ?? '').trim()
    if (!original) warnings.push(`第 ${index + 1} 列没有名称，已自动命名。`)
    const base = original || `未命名列_${index + 1}`
    const count = (used.get(base) ?? 0) + 1; used.set(base, count)
    if (count > 1) warnings.push(`字段“${base}”重复，已重命名为“${base}_${count}”。`)
    return count === 1 ? base : `${base}_${count}`
  })
  const infer = (index: number): ColumnType => {
    const values = matrix.slice(1).map((row) => String(row[index] ?? '').trim()).filter(Boolean)
    if (values.length && values.every((value) => Number.isFinite(Number(value)))) return 'number'
    if (values.length && values.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))) return 'date'
    const unique = new Set(values)
    if (values.length >= 3 && unique.size <= Math.min(20, Math.ceil(values.length * 0.4))) return 'category'
    return 'text'
  }
  const columns = headers.map((header, index) => makeColumn(header, infer(index)))
  const rows = matrix.slice(1).map((values) => makeRow(columns, columns.map((_, index) => values[index] ?? null)))
  return { columns, rows, warnings: [...new Set(warnings)] }
}

export function parseCsvText(text: string): ParsedCsv {
  return buildParsedCsv(Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' }))
}

export function parseCsv(file: File): Promise<ParsedCsv> {
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('CSV文件不能超过5MB'))
  return new Promise((resolve, reject) => Papa.parse<string[]>(file, {
    skipEmptyLines: 'greedy',
    complete: (result) => {
      try { resolve(buildParsedCsv(result)) } catch (error) { reject(error) }
    }, error: (error) => reject(error),
  }))
}

export function parseBackup(text: string): Project {
  const parsed = JSON.parse(text) as Partial<ProjectBackup>
  if (parsed.format !== 'datalab-project' || parsed.version !== 1 || !parsed.project) throw new Error('不是有效的DataLab V1项目备份')
  const project = parsed.project
  if (!Array.isArray(project.columns) || !Array.isArray(project.rows) || !Array.isArray(project.charts)) throw new Error('项目备份结构不完整')
  const now = new Date().toISOString()
  return { ...project, id: nanoid(), name: `${project.name}（已恢复）`, createdAt: now, updatedAt: now }
}
