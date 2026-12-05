import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createBlankProject, createDemoProjects } from '../lib/project'
import { parseBackup, type ParsedCsv } from '../lib/files'
import { useStore } from '../store'
import CsvImportDialog from '../components/CsvImportDialog'

export default function ProjectListPage() {
  const { projects, addProject, deleteProject } = useStore()
  const navigate = useNavigate()
  const csvRef = useRef<HTMLInputElement>(null), backupRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [csvFile, setCsvFile] = useState<File | null>(null)

  const create = async () => {
    const project = createBlankProject('我的实验项目')
    await addProject(project); navigate(`/project/${project.id}/data`)
  }
  const loadDemoSet = async () => {
    const demos = createDemoProjects()
    await Promise.all(demos.map((project) => addProject(project)))
    setMessage('已载入4个测试案例：温度变化、胡克定律、植物生长对比和数据校验练习。')
  }
  const importCsv = async (parsed: ParsedCsv) => {
    if (!csvFile) return
    const project = createBlankProject(csvFile.name.replace(/\.csv$/i, ''))
    project.columns = parsed.columns; project.rows = parsed.rows
    await addProject(project); setCsvFile(null); navigate(`/project/${project.id}/data`)
  }
  const importBackup = async (file?: File) => {
    if (!file) return
    try { const project = parseBackup(await file.text()); await addProject(project); navigate(`/project/${project.id}/data`) }
    catch (e) { setError(e instanceof Error ? e.message : '恢复失败') }
  }
  return <main className="home-shell">
    <header className="hero">
      <div><span className="eyebrow">LOCAL-FIRST DATA TOOL</span><h1>DataLab</h1><p>把实验数据变成清晰、可信、可导出的图表。</p></div>
      <button className="primary large" onClick={() => void create()}>＋ 新建项目</button>
    </header>
    <section className="quick-grid">
      <button className="quick-card" onClick={() => csvRef.current?.click()}><b>导入 CSV</b><span>从已有数据开始分析</span></button>
      <button className="quick-card" onClick={() => void loadDemoSet()}><b>载入测试案例</b><span>4个案例覆盖图表、拟合与校验</span></button>
      <button className="quick-card" onClick={() => backupRef.current?.click()}><b>恢复备份</b><span>导入 .datalab.json 项目</span></button>
      <input ref={csvRef} hidden type="file" accept=".csv,text/csv" onChange={(e) => { setCsvFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
      <input ref={backupRef} hidden type="file" accept=".json,.datalab.json" onChange={(e) => void importBackup(e.target.files?.[0])} />
    </section>
    {csvFile && <CsvImportDialog file={csvFile} mode="create" onCancel={() => setCsvFile(null)} onConfirm={importCsv} />}
    {error && <div className="alert error">{error}<button onClick={() => setError('')}>关闭</button></div>}
    {message && <div className="inline-notice">{message}<button onClick={() => setMessage('')}>×</button></div>}
    <section className="projects-section">
      <div className="section-title"><div><h2>本地项目</h2><p>数据仅保存在当前浏览器中，请定期导出备份。</p></div><span>{projects.length} 个项目</span></div>
      {projects.length === 0 ? <div className="empty"><div className="empty-icon">⌁</div><h3>还没有项目</h3><p>创建空白项目，或用示例数据快速体验完整流程。</p></div> :
        <div className="project-grid">{projects.map((project) => <article className="project-card" key={project.id}>
          <div className="project-accent" /><div className="project-body"><span className="muted">最近修改 {new Date(project.updatedAt).toLocaleString('zh-CN')}</span><h3>{project.name}</h3><p>{project.description || '暂无项目说明'}</p>
          <div className="project-meta"><span>{project.rows.length} 行数据</span><span>{project.charts.length} 个图表</span></div></div>
          <div className="card-actions"><button className="primary" onClick={() => navigate(`/project/${project.id}/data`)}>打开项目</button><button className="danger ghost" onClick={() => { if (confirm(`确定删除“${project.name}”吗？该操作无法撤销。`)) void deleteProject(project.id) }}>删除</button></div>
        </article>)}</div>}
    </section>
  </main>
}
