import Papa from 'papaparse'
import { nanoid } from 'nanoid'
import type { DataColumn, Project, ProjectBackup } from '../types'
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

export function parseCsv(file: File): Promise<{ columns: DataColumn[]; rows: ReturnType<typeof makeRow>[] }> {
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('CSV文件不能超过5MB'))
  return new Promise((resolve, reject) => Papa.parse<string[]>(file, {
    skipEmptyLines: 'greedy',
    complete: (result) => {
      if (result.errors.length && !result.data.length) return reject(new Error(result.errors[0].message))
      const matrix = result.data
      if (matrix.length < 2) return reject(new Error('CSV至少需要表头和一行数据'))
      if (matrix.length - 1 > 10000 || matrix[0].length > 100) return reject(new Error('CSV最多支持10000行、100列'))
      const used = new Map<string, number>()
      const headers = matrix[0].map((raw, index) => {
        const base = String(raw || `未命名列_${index + 1}`).trim()
        const count = (used.get(base) ?? 0) + 1; used.set(base, count)
        return count === 1 ? base : `${base}_${count}`
      })
      const infer = (index: number) => {
        const values = matrix.slice(1).map((row) => row[index]).filter((value) => value !== undefined && value !== '')
        return values.length && values.every((value) => Number.isFinite(Number(value))) ? 'number' : 'text'
      }
      const columns = headers.map((header, index) => makeColumn(header, infer(index)))
      const rows = matrix.slice(1).map((values) => makeRow(columns, columns.map((_, index) => values[index] ?? null)))
      resolve({ columns, rows })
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
