import { useMemo, useState } from 'react'
import type { DataColumn, FormulaDefinition, FormulaOperation, Project } from '../types'
import { applyFormulaToRows, createFormulaColumn, formulaLabels } from '../lib/formula'

const operations = Object.entries(formulaLabels) as Array<[FormulaOperation, string]>

export default function FormulaColumnDialog({ project, onCancel, onConfirm }: { project: Project; onCancel: () => void; onConfirm: (column: DataColumn, rows: Project['rows']) => void }) {
  const sources = project.columns.filter((column) => column.type === 'number' && !column.formula)
  const [name, setName] = useState('计算结果')
  const [unit, setUnit] = useState('')
  const [leftColumnId, setLeftColumnId] = useState(sources[0]?.id ?? '')
  const [rightColumnId, setRightColumnId] = useState(sources[1]?.id ?? sources[0]?.id ?? '')
  const [operation, setOperation] = useState<FormulaOperation>('subtract')
  const formula: FormulaDefinition = useMemo(() => ({ leftColumnId, rightColumnId, operation }), [leftColumnId, rightColumnId, operation])
  const draft = useMemo(() => createFormulaColumn(name.trim() || '计算结果', unit.trim(), formula), [name, unit, formula])
  const previewRows = useMemo(() => applyFormulaToRows(project.rows.slice(0, 5), draft.id, formula), [project.rows, draft.id, formula])
  const left = sources.find((column) => column.id === leftColumnId)
  const right = sources.find((column) => column.id === rightColumnId)
  const canSubmit = Boolean(name.trim() && leftColumnId && rightColumnId)

  return <div className="modal-backdrop" role="presentation">
    <section className="cleaning-dialog formula-dialog" role="dialog" aria-modal="true" aria-labelledby="formula-title">
      <header className="dialog-header"><div><span className="eyebrow">自动计算</span><h2 id="formula-title">新建公式列</h2><p>源数据变化后自动重新计算，公式列不可手动编辑。</p></div><button aria-label="关闭" onClick={onCancel}>×</button></header>
      <div className="formula-body">
        {sources.length < 2 ? <div className="alert error">至少需要两个非公式数值字段，请先添加或修改字段类型。</div> : <>
          <div className="field-row"><label>结果字段名称<input value={name} maxLength={30} onChange={(event) => setName(event.target.value)} /></label><label>单位<input value={unit} maxLength={12} placeholder="例如 cm、%" onChange={(event) => setUnit(event.target.value)} /></label></div>
          <div className="formula-expression"><label>字段 A<select value={leftColumnId} onChange={(event) => setLeftColumnId(event.target.value)}>{sources.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label><label>运算<select value={operation} onChange={(event) => setOperation(event.target.value as FormulaOperation)}>{operations.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>字段 B<select value={rightColumnId} onChange={(event) => setRightColumnId(event.target.value)}>{sources.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label></div>
          <div className="formula-preview"><h3>计算预览</h3><p>{name || '结果'} = {formulaLabels[operation].replace('A', left?.name ?? 'A').replace('B', right?.name ?? 'B')}</p><table><thead><tr><th>{left?.name}</th><th>{right?.name}</th><th>{name || '结果'}</th></tr></thead><tbody>{previewRows.map((row) => <tr key={row.id}><td>{row.values[leftColumnId] ?? '—'}</td><td>{row.values[rightColumnId] ?? '—'}</td><td>{row.values[draft.id] ?? '无法计算'}</td></tr>)}</tbody></table></div>
        </>}
      </div>
      <footer className="dialog-actions"><p>除数为 0、空值或非数字时，结果保留为空。</p><div><button onClick={onCancel}>取消</button><button className="primary" disabled={!canSubmit || sources.length < 2} onClick={() => onConfirm(draft, applyFormulaToRows(project.rows, draft.id, formula))}>创建公式列</button></div></footer>
    </section>
  </div>
}
