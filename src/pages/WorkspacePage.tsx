import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import DataEditor from '../components/DataEditor'
import ChartEditor from '../components/ChartEditor'
import ExportPanel from '../components/ExportPanel'
import DashboardPanel from '../components/DashboardPanel'

export default function WorkspacePage() {
  const { projectId = '', section = 'data' } = useParams(); const navigate = useNavigate()
  const { projects, saveState, updateProject } = useStore(); const project = projects.find((item) => item.id === projectId)
  if (!project) return <main className="center-page"><h2>项目不存在</h2><button className="primary" onClick={() => navigate('/projects')}>返回项目首页</button></main>
  const go = (next: string) => navigate(`/project/${project.id}/${next}`)
  return <div className="workspace">
    <header className="app-header"><button className="brand" onClick={() => navigate('/projects')}>DataLab</button><span className="divider" />
      <input className="project-title" value={project.name} maxLength={50} onChange={(e) => updateProject(project.id, (p) => ({ ...p, name: e.target.value }))} />
      <nav><button className={section === 'data' ? 'active' : ''} onClick={() => go('data')}>数据</button><button className={section === 'charts' ? 'active' : ''} onClick={() => go('charts')}>图表</button><button className={section === 'dashboard' ? 'active' : ''} onClick={() => go('dashboard')}>看板</button><button className={section === 'export' ? 'active' : ''} onClick={() => go('export')}>导出</button></nav>
      <span className={`save-state ${saveState}`}>{saveState === 'saved' ? '● 已保存' : saveState === 'saving' ? '● 保存中' : '● 保存失败'}</span>
    </header>
    {section === 'data' && <DataEditor project={project} />}
    {section === 'charts' && <ChartEditor project={project} />}
    {section === 'dashboard' && <DashboardPanel project={project} />}
    {section === 'export' && <ExportPanel project={project} />}
  </div>
}
