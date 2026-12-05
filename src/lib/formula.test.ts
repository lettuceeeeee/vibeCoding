import { describe, expect, it } from 'vitest'
import { applyFormulaToRows, calculateFormula, recalculateFormulaColumns } from './formula'
import type { DataColumn, DataRow } from '../types'

describe('formula columns', () => {
  it('supports arithmetic and safe zero handling', () => {
    expect(calculateFormula(10, 4, 'subtract')).toBe(6)
    expect(calculateFormula(10, 4, 'average')).toBe(7)
    expect(calculateFormula(10, 15, 'percentChange')).toBe(50)
    expect(calculateFormula(10, 0, 'divide')).toBeNull()
    expect(calculateFormula('', 2, 'add')).toBeNull()
  })

  it('recalculates saved formula columns from source values', () => {
    const formula = { leftColumnId: 'a', rightColumnId: 'b', operation: 'multiply' as const }
    const columns = [{ id: 'a', type: 'number' }, { id: 'b', type: 'number' }, { id: 'total', type: 'number', formula }] as DataColumn[]
    const rows = [{ id: 'row', values: { a: 3, b: 4, total: null } }] as DataRow[]
    expect(applyFormulaToRows(rows, 'total', formula)[0].values.total).toBe(12)
    expect(recalculateFormulaColumns(columns, [{ ...rows[0], values: { ...rows[0].values, a: 5 } }])[0].values.total).toBe(20)
  })
})
