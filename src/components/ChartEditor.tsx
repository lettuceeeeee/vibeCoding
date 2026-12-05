import { useRef, useState } from 'react'
import type { ChartConfig, ChartType, Project } from '../types'
import { useStore } from '../store'
import EChartView, { type ChartHandle } from './EChartView'
import { dateStamp, safeName } from '../lib/files'

export default function ChartEditor({ project }: { project: Project }) {
  const store = useStore(); const [selectedId, setSelectedId] = useState(project.charts[0]?.id ?? '')
  const [newType, setNewType] = useState<ChartType>('line'); const chart = project.charts.find((item) => item.id === selectedId) ?? project.charts[0]
  const chartRef = useRef<ChartHandle>(null)
  const patch = (value: Partial<ChartConfig>) => chart && store.updateChart(project.id, chart.id, value)
  const exportPng = () => { const url = chartRef.current?.exportPng(); if (!url || !chart) return; const a = document.createElement('a'); a.href = url; a.download = `${safeName(project.name)}_${safeName(chart.name)}_${dateStamp()}.png`; a.click() }
  const add = () => { store.addChart(project.id, newType); setTimeout(() => { const latest = useStore.getState().projects.find((p) => p.id === project.id)?.charts.at(-1); if (latest) setSelectedId(latest.id) }, 0) }
  return <main className="content-shell chart-layout">
    <aside className="chart-list"><div className="panel-heading"><span className="eyebrow">CHARTS</span><h2>图表</h2></div><div className="new-chart"><select value={newType} onChange={(e) => setNewType(e.target.value as ChartType)}><option value="line">折线图</option><option value="bar">柱状图</option><option value="scatter">散点图</option></select><button className="primary" onClick={add}>＋ 新建</button></div>
      <div className="chart-items">{project.charts.map((item) => <button key={item.id} className={chart?.id === item.id ? 'active' : ''} onClick={() => setSelectedId(item.id)}><span className={`chart-kind ${item.type}`}>{item.type === 'line' ? '线' : item.type === 'bar' ? '柱' : '点'}</span><span>{item.name}</span></button>)}</div>
    </aside>
    <section className="chart-stage">{chart ? <><div className="stage-toolbar"><div><span className="eyebrow">实时预览</span><h2>{chart.name}</h2></div><button onClick={exportPng}>导出 PNG</button></div>{chart.xFieldId && chart.yFieldIds.length ? <EChartView ref={chartRef} project={project} chart={chart} /> : <div className="empty"><div className="empty-icon">⌁</div><h3>选择数据字段</h3><p>在右侧选择X轴和Y轴后生成图表。</p></div>}</> : <div className="empty"><div className="empty-icon">⌁</div><h3>还没有图表</h3><p>从左侧选择类型并创建第一个图表。</p></div>}</section>
    <aside className="side-panel chart-settings">{chart && <><div className="panel-heading"><span className="eyebrow">图表设置</span><h2>数据与样式</h2></div>
      <label>图表名称<input value={chart.name} onChange={(e) => patch({ name: e.target.value })} /></label><label>图表标题<input value={chart.title} onChange={(e) => patch({ title: e.target.value })} /></label>
      <label>X轴字段<select value={chart.xFieldId ?? ''} onChange={(e) => patch({ xFieldId: e.target.value || null })}><option value="">请选择</option>{project.columns.filter((column) => chart.type !== 'scatter' || column.type === 'number').map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label>
      <label>Y轴字段<select multiple value={chart.yFieldIds} onChange={(e) => patch({ yFieldIds: Array.from(e.target.selectedOptions).map((option) => option.value).slice(0, chart.type === 'scatter' ? 1 : 5) })}>{project.columns.filter((column) => column.type === 'number').map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select><small>按住 Ctrl 可多选；散点图只使用一个Y字段</small></label>
      <label>主色<input type="color" value={chart.color} onChange={(e) => patch({ color: e.target.value })} /></label>
      <div className="check-grid"><label className="check"><input type="checkbox" checked={chart.showLegend} onChange={(e) => patch({ showLegend: e.target.checked })} />显示图例</label><label className="check"><input type="checkbox" checked={chart.showGrid} onChange={(e) => patch({ showGrid: e.target.checked })} />显示网格</label><label className="check"><input type="checkbox" checked={chart.showLabels} onChange={(e) => patch({ showLabels: e.target.checked })} />数据标签</label>{chart.type === 'line' && <label className="check"><input type="checkbox" checked={chart.smooth} onChange={(e) => patch({ smooth: e.target.checked })} />平滑曲线</label>}{chart.type === 'scatter' && <label className="check"><input type="checkbox" checked={chart.showTrendLine} onChange={(e) => patch({ showTrendLine: e.target.checked })} />趋势线与拟合</label>}</div>
      <button className="danger ghost full" onClick={() => { if (confirm(`确定删除图表“${chart.name}”吗？`)) { store.deleteChart(project.id, chart.id); setSelectedId(project.charts.find((c) => c.id !== chart.id)?.id ?? '') } }}>删除图表</button>
    </>}</aside>
  </main>
}
