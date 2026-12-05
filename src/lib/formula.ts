import { nanoid } from 'nanoid'
import type { DataColumn, DataRow, FormulaDefinition, FormulaOperation } from '../types'

export const formulaLabels: Record<FormulaOperation, string> = {
  add: 'A + B', subtract: 'A − B', multiply: 'A × B', divide: 'A ÷ B',
  average: '(A + B) ÷ 2', percentChange: '(B − A) ÷ A × 100%',
}

export function calculateFormula(leftValue: unknown, rightValue: unknown, operation: FormulaOperation): number | null {
  if (leftValue === null || leftValue === '' || rightValue === null || rightValue === '') return null
  const left = Number(leftValue), right = Number(rightValue)
  if (!Number.isFinite(left) || !Number.isFinite(right)) return null
  if ((operation === 'divide' && right === 0) || (operation === 'percentChange' && left === 0)) return null
  switch (operation) {
    case 'add': return left + right
    case 'subtract': return left - right
    case 'multiply': return left * right
    case 'divide': return left / right
    case 'average': return (left + right) / 2
    case 'percentChange': return ((right - left) / left) * 100
  }
}

export function applyFormulaToRows(rows: DataRow[], formulaColumnId: string, formula: FormulaDefinition): DataRow[] {
  return rows.map((row) => ({ ...row, values: { ...row.values, [formulaColumnId]: calculateFormula(row.values[formula.leftColumnId], row.values[formula.rightColumnId], formula.operation) } }))
}

export function recalculateFormulaColumns(columns: DataColumn[], rows: DataRow[]): DataRow[] {
  return columns.filter((column) => column.formula).reduce((currentRows, column) => applyFormulaToRows(currentRows, column.id, column.formula!), rows)
}

export function createFormulaColumn(name: string, unit: string, formula: FormulaDefinition): DataColumn {
  return { id: nanoid(), name, type: 'number', unit, required: false, min: null, max: null, decimalPlaces: 4, formula }
}
