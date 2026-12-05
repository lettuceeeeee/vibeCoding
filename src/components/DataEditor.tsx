import { useEffect, useMemo, useRef, useState } from 'react'
import type { ColumnType, Project } from '../types'
import { useStore } from '../store'
import { exportCsv, type ParsedCsv } from '../lib/files'
import { statistics, validate } from '../lib/analysis'
import CsvImportDialog from './CsvImportDialog'
import DataCleaningDialog from './DataCleaningDialog'
import type { CleaningResult } from '../lib/cleaning'
import FormulaColumnDialog from './FormulaColumnDialog'
import { formulaLabels } from '../lib/formula'

const types: Array<{ value: ColumnType; label: string }> = [{ value: 'number', label: '数值' }, { value: 'text', label: '文本' }, { value: 'date', label: '日期' }, { value: 'category', label: '分类' }]
const fmt = (value: number | null) => value === null ? '—' : Number(value.toFixed(4)).toString()

export default function DataEditor({ project }: { project: Project }) {
  const store = useStore(); const fileRef = useRef<HTMLInputElement>(null)
  const [selectedColumnId, setSelectedColumnId] = useState(project.columns[0]?.id ?? '')
  const [issues, setIssues] = useState<ReturnType<typeof validate>>([]); const [notice, setNotice] = useState('')
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [showCleaning, setShowCleaning] = useState(false)
  const [showFormula, setShowFormula] = useState(false)
  const selectedColumn = project.columns.find((column) => column.id === selectedColumnId) ?? project.columns[0]
  const stats = useMemo(() => selectedColumn?.type === 'number' ? statistics(project.rows, selectedColumn.id) : null, [project.rows, selectedColumn])
  const importFile = (parsed: ParsedCsv) => {
    store.replaceData(project.id, parsed.columns, parsed.rows); setSelectedColumnId(parsed.columns[0]?.id ?? ''); setIssues([]); setNotice(`已导入 ${parsed.rows.length} 行、${parsed.columns.length} 列`); setCsvFile(null)
  }
  const applyCleaning = (result: CleaningResult) => {
    store.updateProject(project.id, (current) => ({ ...current, rows: result.rows })); setIssues([]); setShowCleaning(false)
    setNotice(`清洗完成：修整 ${result.trimmedCells} 个单元格，删除 ${result.removedEmptyRows} 个空行和 ${result.removedDuplicateRows} 个重复行。可使用撤销恢复。`)
  }
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      const actions = useStore.getState()
      if (event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) actions.redo(project.id); else actions.undo(project.id) }
      if (event.key.toLowerCase() === 'y') { event.preventDefault(); actions.redo(project.id) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [project.id])
  return <main className="content-shell data-layout">
    <section className="main-panel">
      <div className="toolbar"><button className="primary" onClick={() => store.addRow(project.id)}>＋ 添加行</button><button onClick={() => store.addColumn(project.id)}>＋ 添加列</button><button onClick={() => setShowFormula(true)}>ƒx 计算列</button><span className="toolbar-separator" /><button disabled={!(store.past[project.id]?.length)} onClick={() => store.undo(project.id)}>撤销</button><button disabled={!(store.future[project.id]?.length)} onClick={() => store.redo(project.id)}>重做</button><span className="toolbar-separator" /><button onClick={() => fileRef.current?.click()}>导入 CSV</button><button onClick={() => exportCsv(project)}>导出 CSV</button><button onClick={() => setShowCleaning(true)}>清理数据</button><button onClick={() => { const result = validate(project.columns, project.rows); setIssues(result); setNotice(result.length ? `发现 ${result.length} 个问题` : '校验通过，没有发现问题') }}>数据校验</button><input hidden ref={fileRef} type="file" accept=".csv,text/csv" onChange={(e) => { setCsvFile(e.target.files?.[0] ?? null); e.target.value = '' }} /></div>
      {notice && <div className="inline-notice">{notice}<button onClick={() => setNotice('')}>×</button></div>}
      <div className="table-wrap"><table className="data-table"><thead><tr><th className="row-no">#</th>{project.columns.map((column) => <th key={column.id} className={selectedColumn?.id === column.id ? 'selected' : ''} onClick={() => setSelectedColumnId(column.id)}><span>{column.name || '未命名列'}</span><small>{types.find((type) => type.value === column.type)?.label}{column.formula ? ' · 计算' : ''}{column.unit ? ` · ${column.unit}` : ''}</small></th>)}<th /></tr></thead>
        <tbody>{project.rows.map((row, rowIndex) => <tr key={row.id}><td className="row-no">{rowIndex + 1}</td>{project.columns.map((column) => { const invalid = issues.some((issue) => issue.rowId === row.id && issue.columnId === column.id); return <td key={column.id} className={invalid ? 'invalid-cell' : ''}><input className={column.formula ? 'formula-cell' : ''} readOnly={Boolean(column.formula)} aria-label={`第${rowIndex + 1}行${column.name}`} value={row.values[column.id] ?? ''} onChange={(e) => store.updateCell(project.id, row.id, column.id, e.target.value || null)} /></td> })}<td><button className="icon danger" aria-label="删除行" onClick={() => store.deleteRow(project.id, row.id)}>×</button></td></tr>)}</tbody></table>
        {project.rows.length === 0 && <div className="empty compact"><p>暂无数据，添加一行或导入CSV。</p></div>}
      </div>
      <footer className="status-bar">{project.rows.length} 行 · {project.columns.length} 列 · {issues.filter((issue) => issue.level === 'error').length} 个错误 · {issues.filter((issue) => issue.level === 'warning').length} 个警告</footer>
    </section>
    <aside className="side-panel">
      {selectedColumn ? <><div className="panel-heading"><span className="eyebrow">字段设置</span><h2>{selectedColumn.name || '未命名列'}</h2></div>
        <label>字段名称<input value={selectedColumn.name} onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { name: e.target.value })} /></label>
        {selectedColumn.formula && <div className="formula-summary"><b>自动计算字段</b><span>{formulaLabels[selectedColumn.formula.operation].replace('A', project.columns.find((column) => column.id === selectedColumn.formula?.leftColumnId)?.name ?? '已删除字段').replace('B', project.columns.find((column) => column.id === selectedColumn.formula?.rightColumnId)?.name ?? '已删除字段')}</span></div>}
        <label>数据类型<select disabled={Boolean(selectedColumn.formula)} value={selectedColumn.type} onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { type: e.target.value as ColumnType })}>{types.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
        <label>单位<input value={selectedColumn.unit} placeholder="例如 ℃、s、kg" onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { unit: e.target.value })} /></label>
        <label className="check"><input type="checkbox" checked={selectedColumn.required} onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { required: e.target.checked })} />必填字段</label>
        {selectedColumn.type === 'number' && <div className="field-row"><label>最小值<input type="number" value={selectedColumn.min ?? ''} onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { min: e.target.value === '' ? null : Number(e.target.value) })} /></label><label>最大值<input type="number" value={selectedColumn.max ?? ''} onChange={(e) => store.updateColumn(project.id, selectedColumn.id, { max: e.target.value === '' ? null : Number(e.target.value) })} /></label></div>}
        {stats && <div className="stats"><h3>统计摘要</h3><div className="stats-grid"><span>有效值<b>{stats.valid}</b></span><span>缺失值<b>{stats.missing}</b></span><span>平均值<b>{fmt(stats.mean)}</b></span><span>中位数<b>{fmt(stats.median)}</b></span><span>最小值<b>{fmt(stats.min)}</b></span><span>最大值<b>{fmt(stats.max)}</b></span><span>标准差<b>{fmt(stats.stdDev)}</b></span><span>无效值<b>{stats.invalid}</b></span></div></div>}
        <button className="danger ghost full" onClick={() => { if (confirm(`确定删除字段“${selectedColumn.name}”吗？`)) { store.deleteColumn(project.id, selectedColumn.id); setSelectedColumnId(project.columns.find((c) => c.id !== selectedColumn.id)?.id ?? '') } }}>删除字段</button>
      </> : <div className="empty compact"><p>添加一个字段开始录入。</p></div>}
      {issues.length > 0 && <div className="issues"><h3>校验结果</h3>{issues.slice(0, 20).map((issue) => <div className={`issue ${issue.level}`} key={issue.id}><b>{issue.code}</b><span>{issue.message}</span></div>)}{issues.length > 20 && <p className="muted">另有 {issues.length - 20} 个问题</p>}</div>}
    </aside>
    {csvFile && <CsvImportDialog file={csvFile} mode="replace" onCancel={() => setCsvFile(null)} onConfirm={importFile} />}
    {showCleaning && <DataCleaningDialog project={project} onCancel={() => setShowCleaning(false)} onConfirm={applyCleaning} />}
    {showFormula && <FormulaColumnDialog project={project} onCancel={() => setShowFormula(false)} onConfirm={(column, rows) => { store.updateProject(project.id, (current) => ({ ...current, columns: [...current.columns, column], rows })); setSelectedColumnId(column.id); setShowFormula(false); setNotice(`已创建计算列“${column.name}”，源数据变化时将自动更新。`) }} />}
  </main>
}
