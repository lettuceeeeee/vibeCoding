import { useEffect, useState } from 'react'
import type { ColumnType, DataColumn } from '../types'
import { parseCsv, type ParsedCsv } from '../lib/files'

const columnTypes: Array<{ value: ColumnType; label: string }> = [
  { value: 'number', label: '数值' }, { value: 'text', label: '文本' },
  { value: 'date', label: '日期' }, { value: 'category', label: '分类' },
]

export default function CsvImportDialog({ file, mode, onCancel, onConfirm }: {
  file: File
  mode: 'create' | 'replace'
  onCancel: () => void
  onConfirm: (parsed: ParsedCsv) => void | Promise<void>
}) {
  const [parsed, setParsed] = useState<ParsedCsv | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    void parseCsv(file).then((result) => { if (active) setParsed(result) }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'CSV解析失败') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [file])

  const updateColumn = (columnId: string, patch: Partial<DataColumn>) => {
    setParsed((current) => current ? { ...current, columns: current.columns.map((column) => column.id === columnId ? { ...column, ...patch } : column) } : current)
  }
  const confirm = async () => {
    if (!parsed) return
    setSubmitting(true)
    try { await onConfirm(parsed) } finally { setSubmitting(false) }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
    <section className="import-dialog" role="dialog" aria-modal="true" aria-labelledby="csv-dialog-title">
      <header className="dialog-header"><div><span className="eyebrow">CSV导入预览</span><h2 id="csv-dialog-title">确认数据后再导入</h2><p>{file.name} · {(file.size / 1024).toFixed(1)} KB</p></div><button aria-label="关闭导入预览" onClick={onCancel}>×</button></header>
      {loading && <div className="dialog-state"><div className="loader" /><p>正在解析CSV…</p></div>}
      {error && <div className="dialog-state error-state"><h3>无法解析文件</h3><p>{error}</p></div>}
      {parsed && <div className="dialog-body">
        <div className="import-summary"><span><b>{parsed.rows.length}</b> 数据行</span><span><b>{parsed.columns.length}</b> 个字段</span><span><b>{parsed.warnings.length}</b> 条提醒</span></div>
        {parsed.warnings.length > 0 && <div className="import-warnings"><b>导入提醒</b><ul>{parsed.warnings.slice(0, 6).map((warning) => <li key={warning}>{warning}</li>)}</ul>{parsed.warnings.length > 6 && <p>另有 {parsed.warnings.length - 6} 条提醒</p>}</div>}
        <section className="import-section"><div className="import-section-title"><h3>字段识别</h3><p>系统已推测字段类型，你可以在导入前修正。</p></div><div className="column-mapping">{parsed.columns.map((column) => <div className="column-map-row" key={column.id}><input aria-label={`${column.name}字段名称`} value={column.name} onChange={(event) => updateColumn(column.id, { name: event.target.value })} /><select aria-label={`${column.name}字段类型`} value={column.type} onChange={(event) => updateColumn(column.id, { type: event.target.value as ColumnType })}>{columnTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></div>)}</div></section>
        <section className="import-section"><div className="import-section-title"><h3>前10行预览</h3><p>空白单元格将在导入后保存为缺失值。</p></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{parsed.columns.map((column) => <th key={column.id}>{column.name || '未命名字段'}</th>)}</tr></thead><tbody>{parsed.rows.slice(0, 10).map((row) => <tr key={row.id}>{parsed.columns.map((column) => <td key={column.id}>{String(row.values[column.id] ?? '') || <span className="empty-value">空</span>}</td>)}</tr>)}</tbody></table></div></section>
      </div>}
      <footer className="dialog-actions"><p>{mode === 'replace' ? '确认后将替换当前数据并清空现有图表。' : '确认后将创建一个新的本地项目。'}</p><div><button onClick={onCancel}>取消</button><button className="primary" disabled={!parsed || submitting} onClick={() => void confirm()}>{submitting ? '导入中…' : mode === 'replace' ? '确认替换' : '创建项目'}</button></div></footer>
    </section>
  </div>
}
