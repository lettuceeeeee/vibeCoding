import { useMemo, useRef, useState } from 'react'
import type { ChartConfig, ChartType, Project } from '../types'
import { useStore } from '../store'
import EChartView, { type ChartHandle } from './EChartView'
import { dateStamp, safeName } from '../lib/files'
import { recommendCharts } from '../lib/recommendation'
import { makeChart } from '../lib/project'

const palette = ['#245b78', '#9a5b34', '#48745c', '#75558a', '#a17a20']
const nullableNumber = (value: string) => value === '' ? null : Number(value)

export default function ChartEditor({ project }: { project: Project }) {
  const store = useStore()
  const [selectedId, setSelectedId] = useState(project.charts[0]?.id ?? '')
  const [newType, setNewType] = useState<ChartType>('line')
  const [showRecommendations, setShowRecommendations] = useState(false)
  const chart = project.charts.find((item) => item.id === selectedId) ?? project.charts[0]
  const chartRef = useRef<ChartHandle>(null)
  const patch = (value: Partial<ChartConfig>) => chart && store.updateChart(project.id, chart.id, value)
  const exportPng = () => {
    const url = chartRef.current?.exportPng()
    if (!url || !chart) return
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${safeName(project.name)}_${safeName(chart.name)}_${dateStamp()}.png`; anchor.click()
  }
  const add = () => {
    store.addChart(project.id, newType)
    setTimeout(() => { const latest = useStore.getState().projects.find((item) => item.id === project.id)?.charts.at(-1); if (latest) setSelectedId(latest.id) }, 0)
  }
  const toggleY = (columnId: string, checked: boolean) => {
    if (!chart) return
    const next = checked ? [...chart.yFieldIds, columnId].slice(0, 5) : chart.yFieldIds.filter((id) => id !== columnId)
    const colors = { ...(chart.seriesColors ?? {}) }
    if (checked && !colors[columnId]) colors[columnId] = palette[next.indexOf(columnId) % palette.length]
    patch({ yFieldIds: next, seriesColors: colors })
  }
  const resetStyle = () => patch({
    showLegend: true, showGrid: true, showLabels: false, smooth: false, showPoints: true,
    legendPosition: 'top', backgroundColor: '#ffffff', xAxisName: '', yAxisName: '',
    xMin: null, xMax: null, yMin: null, yMax: null, horizontal: false, lineWidth: 2,
    lineStyle: 'solid', symbol: 'circle', scatterSize: 10, fontSize: 12, seriesColors: {}, color: '#245b78',
  })
  const numericColumns = project.columns.filter((column) => column.type === 'number' && column.id !== chart?.xFieldId)
  const recommendations = useMemo(() => recommendCharts(project), [project])
  const adoptRecommendation = (recommendation: ReturnType<typeof recommendCharts>[number]) => {
    const next = { ...makeChart(recommendation.type), name: recommendation.title, title: recommendation.title, xFieldId: recommendation.xFieldId, yFieldIds: recommendation.yFieldIds, showTrendLine: recommendation.showTrendLine }
    store.updateProject(project.id, (current) => ({ ...current, charts: [...current.charts, next] }))
    setSelectedId(next.id); setShowRecommendations(false)
  }

  return <main className="content-shell chart-layout">
    <aside className="chart-list">
      <div className="panel-heading"><span className="eyebrow">项目图表</span><h2>图表</h2></div>
      <div className="new-chart"><select aria-label="新图表类型" value={newType} onChange={(event) => setNewType(event.target.value as ChartType)}><option value="line">折线图</option><option value="bar">柱状图</option><option value="scatter">散点图</option></select><button className="primary" onClick={add}>＋ 新建</button></div>
      <button className="recommend-trigger" onClick={() => setShowRecommendations((value) => !value)}>智能推荐图表</button>
      {showRecommendations && <div className="recommend-panel"><div className="recommend-heading"><b>本地智能推荐</b><span>规则可解释 · 不上传数据</span></div>{recommendations.length ? recommendations.map((item) => <article key={item.id}><strong>{item.type === 'line' ? '折线图' : item.type === 'bar' ? '柱状图' : '散点图'} · {item.title}</strong><p>{item.reason}</p><button onClick={() => adoptRecommendation(item)}>采用建议</button></article>) : <p className="field-hint">至少需要一个数值字段和一个可作横轴的字段。</p>}<small>这是本地规则引擎，不调用外部大模型。</small></div>}
      <div className="chart-items">{project.charts.map((item) => <button key={item.id} className={chart?.id === item.id ? 'active' : ''} onClick={() => setSelectedId(item.id)}><span className={`chart-kind ${item.type}`}>{item.type === 'line' ? '线' : item.type === 'bar' ? '柱' : '点'}</span><span>{item.name}</span></button>)}</div>
    </aside>

    <section className="chart-stage">{chart ? <>
      <div className="stage-toolbar"><div><span className="eyebrow">实时预览</span><h2>{chart.name}</h2></div><button onClick={exportPng}>导出 PNG</button></div>
      {chart.xFieldId && chart.yFieldIds.length ? <EChartView ref={chartRef} project={project} chart={chart} /> : <div className="empty"><div className="empty-icon">⌁</div><h3>选择数据字段</h3><p>在右侧选择X轴和Y轴后生成图表。</p></div>}
    </> : <div className="empty"><div className="empty-icon">⌁</div><h3>还没有图表</h3><p>从左侧选择类型并创建第一个图表。</p></div>}</section>

    <aside className="side-panel chart-settings">{chart && <>
      <div className="panel-heading"><span className="eyebrow">配置</span><h2>数据与样式</h2></div>

      <fieldset className="settings-section"><legend>基本信息</legend>
        <label>图表名称<input value={chart.name} onChange={(event) => patch({ name: event.target.value })} /></label>
        <label>图表标题<input value={chart.title} onChange={(event) => patch({ title: event.target.value })} /></label>
      </fieldset>

      <fieldset className="settings-section"><legend>数据字段</legend>
        <label>X轴字段<select value={chart.xFieldId ?? ''} onChange={(event) => { const id = event.target.value || null; patch({ xFieldId: id, yFieldIds: chart.yFieldIds.filter((fieldId) => fieldId !== id) }) }}><option value="">请选择</option>{project.columns.filter((column) => chart.type !== 'scatter' || column.type === 'number').map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label>
        {chart.type === 'scatter' ? <label>Y轴字段<select value={chart.yFieldIds[0] ?? ''} onChange={(event) => { const id = event.target.value; patch({ yFieldIds: id ? [id] : [] }) }}><option value="">请选择一个数值字段</option>{numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</select></label> : <div className="series-picker">
          <div className="picker-heading"><span>Y轴字段</span><b>{chart.yFieldIds.length}/5</b></div>
          {numericColumns.length ? numericColumns.map((column, index) => { const checked = chart.yFieldIds.includes(column.id); const seriesIndex = chart.yFieldIds.indexOf(column.id); const color = chart.seriesColors?.[column.id] ?? (seriesIndex === 0 ? chart.color : palette[index % palette.length]); return <div className={`series-row ${checked ? 'selected' : ''}`} key={column.id}><label className="check"><input type="checkbox" checked={checked} disabled={!checked && chart.yFieldIds.length >= 5} onChange={(event) => toggleY(column.id, event.target.checked)} />{column.name}</label>{checked && <input aria-label={`${column.name}系列颜色`} className="series-color" type="color" value={color} onChange={(event) => patch({ seriesColors: { ...(chart.seriesColors ?? {}), [column.id]: event.target.value } })} />}</div> }) : <p className="field-hint">没有其他数值字段，请先到数据页修改字段类型。</p>}
        </div>}
      </fieldset>

      <fieldset className="settings-section"><legend>外观</legend>
        <div className="field-row"><label>背景色<input type="color" value={chart.backgroundColor ?? '#ffffff'} onChange={(event) => patch({ backgroundColor: event.target.value })} /></label><label>字号<input type="number" min="10" max="20" value={chart.fontSize ?? 12} onChange={(event) => patch({ fontSize: Number(event.target.value) })} /></label></div>
        <div className="check-grid"><label className="check"><input type="checkbox" checked={chart.showLegend} onChange={(event) => patch({ showLegend: event.target.checked })} />显示图例</label><label className="check"><input type="checkbox" checked={chart.showGrid} onChange={(event) => patch({ showGrid: event.target.checked })} />显示网格</label><label className="check"><input type="checkbox" checked={chart.showLabels} onChange={(event) => patch({ showLabels: event.target.checked })} />数据标签</label></div>
        {chart.showLegend && <label>图例位置<select value={chart.legendPosition ?? 'top'} onChange={(event) => patch({ legendPosition: event.target.value as ChartConfig['legendPosition'] })}><option value="top">顶部</option><option value="bottom">底部</option><option value="left">左侧</option><option value="right">右侧</option></select></label>}
      </fieldset>

      <fieldset className="settings-section"><legend>坐标轴</legend>
        <label>X轴名称<input value={chart.xAxisName ?? ''} placeholder="留空使用字段名" onChange={(event) => patch({ xAxisName: event.target.value })} /></label>
        <label>Y轴名称<input value={chart.yAxisName ?? ''} placeholder="留空使用字段名" onChange={(event) => patch({ yAxisName: event.target.value })} /></label>
        {chart.type === 'scatter' && <div className="field-row"><label>X轴最小值<input type="number" value={chart.xMin ?? ''} onChange={(event) => patch({ xMin: nullableNumber(event.target.value) })} /></label><label>X轴最大值<input type="number" value={chart.xMax ?? ''} onChange={(event) => patch({ xMax: nullableNumber(event.target.value) })} /></label></div>}
        <div className="field-row"><label>Y轴最小值<input type="number" value={chart.yMin ?? ''} onChange={(event) => patch({ yMin: nullableNumber(event.target.value) })} /></label><label>Y轴最大值<input type="number" value={chart.yMax ?? ''} onChange={(event) => patch({ yMax: nullableNumber(event.target.value) })} /></label></div>
      </fieldset>

      {chart.type === 'line' && <fieldset className="settings-section"><legend>折线样式</legend>
        <div className="field-row"><label>线宽<input type="number" min="1" max="8" value={chart.lineWidth ?? 2} onChange={(event) => patch({ lineWidth: Number(event.target.value) })} /></label><label>线型<select value={chart.lineStyle ?? 'solid'} onChange={(event) => patch({ lineStyle: event.target.value as ChartConfig['lineStyle'] })}><option value="solid">实线</option><option value="dashed">虚线</option><option value="dotted">点线</option></select></label></div>
        <label>数据点形状<select value={chart.symbol ?? 'circle'} onChange={(event) => patch({ symbol: event.target.value as ChartConfig['symbol'] })}><option value="circle">圆形</option><option value="rect">方形</option><option value="triangle">三角形</option><option value="diamond">菱形</option><option value="none">不显示</option></select></label>
        <div className="check-grid"><label className="check"><input type="checkbox" checked={chart.smooth} onChange={(event) => patch({ smooth: event.target.checked })} />平滑曲线</label><label className="check"><input type="checkbox" checked={chart.showPoints} onChange={(event) => patch({ showPoints: event.target.checked })} />显示数据点</label></div>
      </fieldset>}

      {chart.type === 'bar' && <fieldset className="settings-section"><legend>柱状图样式</legend><label className="check"><input type="checkbox" checked={chart.horizontal ?? false} onChange={(event) => patch({ horizontal: event.target.checked })} />使用横向柱状图</label></fieldset>}

      {chart.type === 'scatter' && <fieldset className="settings-section"><legend>散点样式</legend>
        <div className="field-row"><label>点大小<input type="number" min="4" max="30" value={chart.scatterSize ?? 10} onChange={(event) => patch({ scatterSize: Number(event.target.value) })} /></label><label>点形状<select value={chart.symbol ?? 'circle'} onChange={(event) => patch({ symbol: event.target.value as ChartConfig['symbol'] })}><option value="circle">圆形</option><option value="rect">方形</option><option value="triangle">三角形</option><option value="diamond">菱形</option></select></label></div>
        <label className="check"><input type="checkbox" checked={chart.showTrendLine} onChange={(event) => patch({ showTrendLine: event.target.checked })} />趋势线、拟合公式与R²</label>
      </fieldset>}

      <div className="settings-actions"><button onClick={resetStyle}>恢复默认样式</button><button className="danger ghost" onClick={() => { if (confirm(`确定删除图表“${chart.name}”吗？`)) { store.deleteChart(project.id, chart.id); setSelectedId(project.charts.find((item) => item.id !== chart.id)?.id ?? '') } }}>删除图表</button></div>
    </>}</aside>
  </main>
}
