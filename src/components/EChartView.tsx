import * as echarts from 'echarts/core'
import { BarChart, LineChart, ScatterChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { GridComponent, LegendComponent, TitleComponent, TooltipComponent, GraphicComponent } from 'echarts/components'
import type { EChartsOption, SeriesOption } from 'echarts'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import type { ChartConfig, Project } from '../types'
import { regression } from '../lib/analysis'

echarts.use([BarChart, LineChart, ScatterChart, CanvasRenderer, GridComponent, LegendComponent, TitleComponent, TooltipComponent, GraphicComponent])

export interface ChartHandle { exportPng: () => string | null }
export function buildOption(project: Project, chart: ChartConfig): EChartsOption | null {
  const xColumn = project.columns.find((column) => column.id === chart.xFieldId)
  const yColumns = chart.yFieldIds.map((id) => project.columns.find((column) => column.id === id)).filter(Boolean)
  if (!xColumn || !yColumns.length) return null
  const common = { title: { text: chart.title || chart.name, left: 'center' }, tooltip: { trigger: (chart.type === 'scatter' ? 'item' : 'axis') as 'item' | 'axis' }, legend: { show: chart.showLegend, top: 34 }, grid: { left: 60, right: 30, top: 78, bottom: 55 }, xAxis: { name: xColumn.unit ? `${xColumn.name} / ${xColumn.unit}` : xColumn.name, nameLocation: 'middle' as const, nameGap: 32, splitLine: { show: chart.showGrid } }, yAxis: { name: yColumns[0]?.unit ? `${yColumns[0].name} / ${yColumns[0].unit}` : yColumns[0]?.name, splitLine: { show: chart.showGrid } }, animation: false }
  if (chart.type === 'scatter') {
    const yColumn = yColumns[0]!
    const points = project.rows.map((row) => [Number(row.values[xColumn.id]), Number(row.values[yColumn.id])] as [number, number]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    const fit = regression(points); const series: SeriesOption[] = [{ type: 'scatter', name: yColumn.name, data: points, itemStyle: { color: chart.color }, label: { show: chart.showLabels } }]
    if (chart.showTrendLine && fit) { const xs = points.map(([x]) => x); const min = Math.min(...xs), max = Math.max(...xs); series.push({ type: 'line', name: '线性趋势', data: [[min, fit.slope * min + fit.intercept], [max, fit.slope * max + fit.intercept]], symbol: 'none', lineStyle: { type: 'dashed', color: '#f97316' } }) }
    return { ...common, xAxis: { ...common.xAxis, type: 'value' }, yAxis: { ...common.yAxis, type: 'value' }, series, graphic: fit && chart.showTrendLine ? [{ type: 'text', right: 28, top: 54, style: { text: `y = ${fit.slope.toFixed(4)}x ${fit.intercept >= 0 ? '+' : '-'} ${Math.abs(fit.intercept).toFixed(4)}   R² = ${fit.rSquared.toFixed(4)}   r = ${fit.correlation.toFixed(4)}`, fill: '#475569', font: '12px sans-serif' } }] : [] }
  }
  const categories = project.rows.map((row) => String(row.values[xColumn.id] ?? ''))
  const series = yColumns.map((column, index) => ({ type: chart.type, name: column!.name, data: project.rows.map((row) => { const value = Number(row.values[column!.id]); return Number.isFinite(value) ? value : null }), smooth: chart.type === 'line' && chart.smooth, showSymbol: chart.showPoints, label: { show: chart.showLabels }, itemStyle: { color: index === 0 ? chart.color : undefined }, lineStyle: { color: index === 0 ? chart.color : undefined } }))
  return { ...common, xAxis: { ...common.xAxis, type: 'category', data: categories }, yAxis: { ...common.yAxis, type: 'value' }, series }
}

const EChartView = forwardRef<ChartHandle, { project: Project; chart: ChartConfig }>(({ project, chart }, ref) => {
  const node = useRef<HTMLDivElement>(null); const instance = useRef<echarts.ECharts | null>(null)
  useEffect(() => { if (!node.current) return; instance.current = echarts.init(node.current); const option = buildOption(project, chart); if (option) instance.current.setOption(option); const resize = () => instance.current?.resize(); window.addEventListener('resize', resize); return () => { window.removeEventListener('resize', resize); instance.current?.dispose() } }, [project, chart])
  useImperativeHandle(ref, () => ({ exportPng: () => instance.current?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' }) ?? null }))
  return <div ref={node} className="chart-canvas" role="img" aria-label={chart.title || chart.name} />
})
export default EChartView
