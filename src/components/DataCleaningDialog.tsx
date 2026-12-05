import { useMemo, useState } from 'react'
import type { Project } from '../types'
import { analyzeCleaning, cleanRows, type CleaningOptions, type CleaningResult } from '../lib/cleaning'

export default function DataCleaningDialog({ project, onCancel, onConfirm }: {
  project: Project
  onCancel: () => void
  onConfirm: (result: CleaningResult) => void
}) {
  const analysis = useMemo(() => analyzeCleaning(project.columns, project.rows), [project.columns, project.rows])
  const [options, setOptions] = useState<CleaningOptions>({ trimWhitespace: analysis.trimmedCells > 0, removeEmptyRows: analysis.removedEmptyRows > 0, removeDuplicateRows: analysis.removedDuplicateRows > 0 })
  const selectedImpact = (options.trimWhitespace ? analysis.trimmedCells : 0) + (options.removeEmptyRows ? analysis.removedEmptyRows : 0) + (options.removeDuplicateRows ? analysis.removedDuplicateRows : 0)
  const toggle = (key: keyof CleaningOptions) => setOptions((current) => ({ ...current, [key]: !current[key] }))
  const confirm = () => onConfirm(cleanRows(project.columns, project.rows, options))

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
    <section className="cleaning-dialog" role="dialog" aria-modal="true" aria-labelledby="cleaning-title">
      <header className="dialog-header"><div><span className="eyebrow">安全数据清洗</span><h2 id="cleaning-title">选择要执行的操作</h2><p>所有操作会合并为一个历史步骤，完成后可以撤销。</p></div><button aria-label="关闭数据清洗" onClick={onCancel}>×</button></header>
      <div className="cleaning-options">
        <label className={`cleaning-option ${analysis.trimmedCells === 0 ? 'unavailable' : ''}`}><input type="checkbox" checked={options.trimWhitespace} disabled={analysis.trimmedCells === 0} onChange={() => toggle('trimWhitespace')} /><span><b>去除文本首尾空格</b><small>将影响 {analysis.trimmedCells} 个单元格，不改变文本中间的空格。</small></span></label>
        <label className={`cleaning-option ${analysis.removedEmptyRows === 0 ? 'unavailable' : ''}`}><input type="checkbox" checked={options.removeEmptyRows} disabled={analysis.removedEmptyRows === 0} onChange={() => toggle('removeEmptyRows')} /><span><b>删除全空行</b><small>将删除 {analysis.removedEmptyRows} 行；任意字段有内容的行都会保留。</small></span></label>
        <label className={`cleaning-option ${analysis.removedDuplicateRows === 0 ? 'unavailable' : ''}`}><input type="checkbox" checked={options.removeDuplicateRows} disabled={analysis.removedDuplicateRows === 0} onChange={() => toggle('removeDuplicateRows')} /><span><b>删除完全重复行</b><small>将删除 {analysis.removedDuplicateRows} 行，每组重复数据保留第一行。</small></span></label>
      </div>
      <div className="cleaning-note"><b>不会执行的操作</b><p>不会填补缺失值、删除异常数值、修改日期或自动更改字段类型。</p></div>
      <footer className="dialog-actions"><p>{selectedImpact ? `预计处理 ${selectedImpact} 个单元格或数据行。` : '当前数据没有可执行的安全清洗项。'}</p><div><button onClick={onCancel}>取消</button><button className="primary" disabled={selectedImpact === 0} onClick={confirm}>执行清洗</button></div></footer>
    </section>
  </div>
}
