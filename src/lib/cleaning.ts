import type { DataColumn, DataRow } from '../types'

export interface CleaningOptions {
  trimWhitespace: boolean
  removeEmptyRows: boolean
  removeDuplicateRows: boolean
}

export interface CleaningResult {
  rows: DataRow[]
  trimmedCells: number
  removedEmptyRows: number
  removedDuplicateRows: number
}

const isEmpty = (value: unknown) => value === null || value === undefined || String(value).trim() === ''

export function cleanRows(columns: DataColumn[], sourceRows: DataRow[], options: CleaningOptions): CleaningResult {
  let trimmedCells = 0
  let removedEmptyRows = 0
  let removedDuplicateRows = 0

  let rows = sourceRows.map((row) => {
    if (!options.trimWhitespace) return row
    const values = { ...row.values }
    columns.forEach((column) => {
      const value = values[column.id]
      if (typeof value === 'string' && value !== value.trim()) {
        values[column.id] = value.trim() || null
        trimmedCells += 1
      }
    })
    return { ...row, values }
  })

  if (options.removeEmptyRows) {
    rows = rows.filter((row) => {
      const empty = columns.every((column) => isEmpty(row.values[column.id]))
      if (empty) removedEmptyRows += 1
      return !empty
    })
  }

  if (options.removeDuplicateRows) {
    const seen = new Set<string>()
    rows = rows.filter((row) => {
      const signature = JSON.stringify(columns.map((column) => {
        const value = row.values[column.id]
        return typeof value === 'string' ? value.trim() : value ?? null
      }))
      if (seen.has(signature)) { removedDuplicateRows += 1; return false }
      seen.add(signature); return true
    })
  }

  return { rows, trimmedCells, removedEmptyRows, removedDuplicateRows }
}

export function analyzeCleaning(columns: DataColumn[], rows: DataRow[]): Omit<CleaningResult, 'rows'> {
  const result = cleanRows(columns, rows, { trimWhitespace: true, removeEmptyRows: true, removeDuplicateRows: true })
  return { trimmedCells: result.trimmedCells, removedEmptyRows: result.removedEmptyRows, removedDuplicateRows: result.removedDuplicateRows }
}
