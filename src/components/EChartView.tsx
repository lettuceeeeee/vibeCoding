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
const palette = ['#245b78', '#9a5b34', '#48745c', '#75558a', '#a17a20']

export function buildOption(project: Project, chart: ChartConfig): EChartsOption | null {
  const xColumn = project.columns.find((column) => column.id === chart.xFieldId)
  const yColumns = chart.yFieldIds.map((id) => project.columns.find((column) => column.id === id)).filter(Boolean)
  if (!xColumn || !yColumns.length) return null
  const fontSize = chart.fontSize ?? 12
  const backgroundColor = chart.backgroundColor ?? '#ffffff'
  const xDefaultName = xColumn.unit ? `${xColumn.name} / ${xColumn.unit}` : xColumn.name
  const yDefaultName = yColumns[0]?.unit ? `${yColumns[0].name} / ${yColumns[0].unit}` : yColumns[0]?.name
  const xName = chart.xAxisName || xDefaultName
  const yName = chart.yAxisName || yDefaultName
  const legendPosition = chart.legendPosition ?? 'top'
  const legend = {
    show: chart.showLegend,
    orient: (legendPosition === 'left' || legendPosition === 'right' ? 'vertical' : 'horizontal') as 'vertical' | 'horizontal',
    ...(legendPosition === 'top' ? { top: 36, left: 'center' } : {}),
    ...(legendPosition === 'bottom' ? { bottom: 8, left: 'center' } : {}),
    ...(legendPosition === 'left' ? { left: 8, top: 'middle' } : {}),
    ...(legendPosition === 'right' ? { right: 8, top: 'middle' } : {}),
  }
  const grid = { left: legendPosition === 'left' && chart.showLegend ? 120 : 70, right: legendPosition === 'right' && chart.showLegend ? 120 : 35, top: 82, bottom: legendPosition === 'bottom' && chart.showLegend ? 75 : 58 }
  const axisStyle = { axisLine: { lineStyle: { color: '#7b8490' } }, axisLabel: { color: '#4b5563', fontSize }, nameTextStyle: { color: '#303a46', fontSize }, splitLine: { show: chart.showGrid, lineStyle: { color: '#e5e7eb' } } }
  const common = { backgroundColor, title: { text: chart.title || chart.name, left: 'center', textStyle: { fontSize: fontSize + 4, fontWeight: 500 } }, tooltip: { trigger: (chart.type === 'scatter' ? 'item' : 'axis') as 'item' | 'axis' }, legend, grid, textStyle: { fontSize, fontFamily: 'Segoe UI, Microsoft YaHei, sans-serif' }, animation: false }
  if (chart.type === 'scatter') {
    const yColumn = yColumns[0]!
    const points = project.rows.map((row) => [Number(row.values[xColumn.id]), Number(row.values[yColumn.id])] as [number, number]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    const pointColor = chart.seriesColors?.[yColumn.id] ?? chart.color ?? palette[0]
    const fit = regression(points); const series: SeriesOption[] = [{ type: 'scatter', name: yColumn.name, data: points, symbol: chart.symbol === 'none' ? 'circle' : (chart.symbol ?? 'circle'), symbolSize: chart.scatterSize ?? 10, itemStyle: { color: pointColor }, label: { show: chart.showLabels, fontSize } }]
    if (chart.showTrendLine && fit) { const xs = points.map(([x]) => x); const min = Math.min(...xs), max = Math.max(...xs); series.push({ type: 'line', name: '线性趋势', data: [[min, fit.slope * min + fit.intercept], [max, fit.slope * max + fit.intercept]], symbol: 'none', lineStyle: { type: 'dashed', width: 2, color: '#9a5b34' } }) }
    return { ...common, xAxis: { ...axisStyle, type: 'value', name: xName, nameLocation: 'middle', nameGap: 34, min: chart.xMin ?? undefined, max: chart.xMax ?? undefined }, yAxis: { ...axisStyle, type: 'value', name: yName, min: chart.yMin ?? undefined, max: chart.yMax ?? undefined }, series, graphic: fit && chart.showTrendLine ? [{ type: 'text', right: 30, top: 58, style: { text: `y = ${fit.slope.toFixed(4)}x ${fit.intercept >= 0 ? '+' : '-'} ${Math.abs(fit.intercept).toFixed(4)}   R² = ${fit.rSquared.toFixed(4)}   r = ${fit.correlation.toFixed(4)}`, fill: '#475569', font: `${fontSize}px sans-serif` } }] : [] }
  }
  const categories = project.rows.map((row) => String(row.values[xColumn.id] ?? ''))
  const series = yColumns.map((column, index) => {
    const color = chart.seriesColors?.[column!.id] ?? (index === 0 ? chart.color : palette[index % palette.length])
    return { type: chart.type, name: column!.name, data: project.rows.map((row) => { const value = Number(row.values[column!.id]); return Number.isFinite(value) ? value : null }), smooth: chart.type === 'line' && chart.smooth, symbol: chart.symbol ?? 'circle', showSymbol: chart.showPoints && chart.symbol !== 'none', label: { show: chart.showLabels, fontSize }, itemStyle: { color }, lineStyle: { color, width: chart.lineWidth ?? 2, type: chart.lineStyle ?? 'solid' } }
  })
  if (chart.type === 'bar' && chart.horizontal) {
    return { ...common, xAxis: { ...axisStyle, type: 'value', name: yName, nameLocation: 'middle', nameGap: 38, min: chart.yMin ?? undefined, max: chart.yMax ?? undefined }, yAxis: { ...axisStyle, type: 'category', name: xName, data: categories }, series }
  }
  return { ...common, xAxis: { ...axisStyle, type: 'category', name: xName, nameLocation: 'middle', nameGap: 34, data: categories }, yAxis: { ...axisStyle, type: 'value', name: yName, min: chart.yMin ?? undefined, max: chart.yMax ?? undefined }, series }
}

const EChartView = forwardRef<ChartHandle, { project: Project; chart: ChartConfig; group?: string; compact?: boolean }>(({ project, chart, group, compact = false }, ref) => {
  const node = useRef<HTMLDivElement>(null); const instance = useRef<echarts.ECharts | null>(null)
  useEffect(() => { if (!node.current) return; instance.current = echarts.init(node.current); if (group) { instance.current.group = group; echarts.connect(group) } const option = buildOption(project, chart); if (option) instance.current.setOption(option); const resize = () => instance.current?.resize(); window.addEventListener('resize', resize); return () => { window.removeEventListener('resize', resize); instance.current?.dispose() } }, [project, chart, group])
  useImperativeHandle(ref, () => ({ exportPng: () => instance.current?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: chart.backgroundColor ?? '#ffffff' }) ?? null }))
  return <div ref={node} className={`chart-canvas${compact ? ' dashboard-canvas' : ''}`} role="img" aria-label={chart.title || chart.name} />
})
export default EChartView
