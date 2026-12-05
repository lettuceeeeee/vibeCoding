import { describe, expect, it } from 'vitest'
import { regression, statistics, validate } from './analysis'
import type { DataRow, ProjectBackup } from '../types'
import { createDemoProjects, createSampleProject } from './project'
import { parseBackup, parseCsvText } from './files'
import { cleanRows } from './cleaning'

describe('statistics', () => {
  it('calculates descriptive statistics and ignores invalid values', () => {
    const rows: DataRow[] = [1, 2, 3, null, 'x'].map((value, index) => ({ id: String(index), values: { a: value } }))
    expect(statistics(rows, 'a')).toMatchObject({ total: 5, valid: 3, missing: 1, invalid: 1, min: 1, max: 3, mean: 2, median: 2, stdDev: 1 })
  })
})

describe('regression', () => {
  it('fits a perfect straight line', () => {
    const fit = regression([[0, 1], [1, 3], [2, 5]])!
    expect(fit.slope).toBeCloseTo(2); expect(fit.intercept).toBeCloseTo(1); expect(fit.rSquared).toBeCloseTo(1); expect(fit.correlation).toBeCloseTo(1)
  })
})

describe('validation and backup', () => {
  it('cleans whitespace, empty rows and exact duplicates', () => {
    const project = createSampleProject()
    const first = project.rows[0]
    const textColumn = project.columns[2]
    const rows: DataRow[] = [
      { ...first, id: 'a', values: { ...first.values, [textColumn.id]: '  A组  ' } },
      { ...first, id: 'b', values: { ...first.values, [textColumn.id]: 'A组' } },
      { id: 'empty', values: Object.fromEntries(project.columns.map((column) => [column.id, null])) },
    ]
    const result = cleanRows(project.columns, rows, { trimWhitespace: true, removeEmptyRows: true, removeDuplicateRows: true })
    expect(result.rows).toHaveLength(1)
    expect(result).toMatchObject({ trimmedCells: 1, removedEmptyRows: 1, removedDuplicateRows: 1 })
  })

  it('infers CSV field types and reports duplicate headers', () => {
    const parsed = parseCsvText('时间,实验组,时间\n1,A,2026-12-01\n2,A,2026-12-02\n3,B,2026-12-03')
    expect(parsed.columns.map((column) => column.name)).toEqual(['时间', '实验组', '时间_2'])
    expect(parsed.columns.map((column) => column.type)).toEqual(['number', 'category', 'date'])
    expect(parsed.warnings.some((warning) => warning.includes('重复'))).toBe(true)
  })

  it('creates four distinct built-in demo projects', () => {
    const demos = createDemoProjects()
    expect(demos).toHaveLength(4)
    expect(new Set(demos.map((project) => project.id)).size).toBe(4)
    expect(demos.flatMap((project) => project.charts).map((chart) => chart.type)).toEqual(expect.arrayContaining(['line', 'bar', 'scatter']))
  })

  it('reports invalid required numeric data', () => {
    const project = createSampleProject()
    project.columns[1].required = true
    project.rows[0].values[project.columns[1].id] = 'not-a-number'
    expect(validate(project.columns, project.rows).some((issue) => issue.code === 'V004')).toBe(true)
  })

  it('restores a valid backup as a new project', () => {
    const project = createSampleProject()
    const backup: ProjectBackup = { format: 'datalab-project', version: 1, exportedAt: new Date().toISOString(), project }
    const restored = parseBackup(JSON.stringify(backup))
    expect(restored.id).not.toBe(project.id)
    expect(restored.rows).toHaveLength(5)
    expect(restored.charts).toHaveLength(2)
  })
})
