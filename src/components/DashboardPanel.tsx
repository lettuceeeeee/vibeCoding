import { useMemo, useState } from 'react'
import type { Project } from '../types'
import EChartView from './EChartView'

export default function DashboardPanel({ project }: { project: Project }) {
  const filterColumns = project.columns.filter((column) => column.type !== 'number')
  const [filterColumnId, setFilterColumnId] = useState(filterColumns[0]?.id ?? '')
  const [filterValue, setFilterValue] = useState('')
  const values = useMemo(() => {
    if (!filterColumnId) return []
    return [...new Set(project.rows.map((row) => String(row.values[filterColumnId] ?? '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'))
  }, [project.rows, filterColumnId])
  const filteredProject = useMemo(() => ({ ...project, rows: filterValue ? project.rows.filter((row) => String(row.values[filterColumnId] ?? '') === filterValue) : project.rows }), [project, filterColumnId, filterValue])
  const filterColumn = project.columns.find((column) => column.id === filterColumnId)

  return <main className="dashboard-shell">
    <header className="dashboard-heading"><div><span className="eyebrow">多图联动</span><h1>数据看板</h1><p>共享筛选条件会同时作用于全部图表，图表交互也使用同一联动组。</p></div><div className="dashboard-count"><b>{filteredProject.rows.length}</b><span>/ {project.rows.length} 行数据</span></div></header>
    <section className="dashboard-controls"><label>筛选字段<select value={filterColumnId} onChange={(event) => { setFilterColumnId(event.target.value); setFilterValue('') }}><option value="">不筛选</option>{filterColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label><label>筛选值<select disabled={!filterColumnId} value={filterValue} onChange={(event) => setFilterValue(event.target.value)}><option value="">全部</option>{values.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><button disabled={!filterValue} onClick={() => setFilterValue('')}>清除筛选</button>{filterValue && <p>当前：{filterColumn?.name} = <b>{filterValue}</b></p>}</section>
    {project.charts.length ? <section className="dashboard-grid">{project.charts.map((chart) => <article key={chart.id}><div className="dashboard-chart-title"><span>{chart.type === 'line' ? '折线图' : chart.type === 'bar' ? '柱状图' : '散点图'}</span><b>{chart.name}</b></div>{chart.xFieldId && chart.yFieldIds.length ? <EChartView project={filteredProject} chart={chart} group={`dashboard-${project.id}`} compact /> : <div className="empty compact"><p>该图表尚未配置字段。</p></div>}</article>)}</section> : <div className="empty"><div className="empty-icon">⌁</div><h3>还没有可展示的图表</h3><p>先在“图表”页创建图表，再回到看板查看联动效果。</p></div>}
  </main>
}
