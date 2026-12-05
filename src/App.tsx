import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './store'
import ProjectListPage from './pages/ProjectListPage'
import WorkspacePage from './pages/WorkspacePage'

export default function App() {
  const { loaded, load } = useStore()
  useEffect(() => { void load() }, [load])
  if (!loaded) return <main className="center-page"><div className="loader" /><p>正在读取本地项目…</p></main>
  return <Routes>
    <Route path="/projects" element={<ProjectListPage />} />
    <Route path="/project/:projectId/:section" element={<WorkspacePage />} />
    <Route path="*" element={<Navigate to="/projects" replace />} />
  </Routes>
}
