import { useRef, useState } from 'react'
import type { Project } from '../types'
import { exportBackup, exportCsv, parseBackup } from '../lib/files'
import { useStore } from '../store'

export default function ExportPanel({ project }: { project: Project }) {
  const ref = useRef<HTMLInputElement>(null); const { addProject } = useStore(); const [message, setMessage] = useState('')
  const restore = async (file?: File) => { if (!file) return; try { const restored = parseBackup(await file.text()); await addProject(restored); setMessage(`已恢复为新项目“${restored.name}”，可从项目首页打开。`) } catch (e) { setMessage(e instanceof Error ? e.message : '恢复失败') } }
  return <main className="export-shell"><div className="export-heading"><span className="eyebrow">EXPORT & BACKUP</span><h1>带走你的数据与成果</h1><p>导出不会改变当前项目。项目备份包含数据、字段设置和全部图表配置。</p></div>
    {message && <div className="inline-notice">{message}<button onClick={() => setMessage('')}>×</button></div>}
    <div className="export-grid"><article><span className="file-badge">CSV</span><h2>数据表</h2><p>导出UTF-8格式的完整数据，可在Excel或其他分析工具中继续使用。</p><dl><div><dt>数据行</dt><dd>{project.rows.length}</dd></div><div><dt>字段</dt><dd>{project.columns.length}</dd></div></dl><button className="primary full" onClick={() => exportCsv(project)}>导出 CSV</button></article>
      <article><span className="file-badge json">JSON</span><h2>项目备份</h2><p>保存项目的完整状态。更换设备或清除浏览器数据前，请务必导出备份。</p><dl><div><dt>图表</dt><dd>{project.charts.length}</dd></div><div><dt>格式版本</dt><dd>V1</dd></div></dl><button className="primary full" onClick={() => exportBackup(project)}>导出项目备份</button></article>
      <article><span className="file-badge restore">↥</span><h2>验证与恢复</h2><p>导入DataLab项目备份。系统会创建副本，不覆盖当前项目。</p><dl><div><dt>支持格式</dt><dd>.json</dd></div><div><dt>覆盖风险</dt><dd>无</dd></div></dl><button className="full" onClick={() => ref.current?.click()}>导入项目备份</button><input hidden ref={ref} type="file" accept=".json,.datalab.json" onChange={(e) => void restore(e.target.files?.[0])} /></article>
    </div><div className="privacy-note"><b>隐私说明</b><p>DataLab采用本地优先架构。项目数据保存在当前浏览器的IndexedDB中，不会上传到服务器；清除网站数据可能导致项目丢失。</p></div>
  </main>
}
