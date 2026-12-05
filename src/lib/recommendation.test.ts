import { describe, expect, it } from 'vitest'
import { recommendCharts } from './recommendation'
import { createSampleProject } from './project'

describe('chart recommendation', () => {
  it('explains line, bar and scatter recommendations from field semantics', () => {
    const project = createSampleProject()
    const recommendations = recommendCharts(project)
    expect(recommendations.map((item) => item.type)).toEqual(['line', 'bar', 'scatter'])
    expect(recommendations.every((item) => item.reason.length > 10)).toBe(true)
    expect(recommendations.find((item) => item.type === 'scatter')?.showTrendLine).toBe(true)
  })
})
