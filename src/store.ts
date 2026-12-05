import { create } from 'zustand'
import type { CellValue, ChartConfig, DataColumn, DataRow, Project } from './types'
import { listProjects, removeProject, saveProject } from './lib/storage'
import { makeChart, makeColumn, makeRow } from './lib/project'
import { recalculateFormulaColumns } from './lib/formula'

type SaveState = 'saved' | 'saving' | 'error'
interface Store {
  projects: Project[]; loaded: boolean; saveState: SaveState
  past: Record<string, Project[]>; future: Record<string, Project[]>
  load: () => Promise<void>; addProject: (project: Project) => Promise<void>; deleteProject: (id: string) => Promise<void>
  updateProject: (id: string, updater: (project: Project) => Project) => void
  addRow: (id: string) => void; deleteRow: (id: string, rowId: string) => void
  updateCell: (id: string, rowId: string, columnId: string, value: CellValue) => void
  addColumn: (id: string) => void; updateColumn: (id: string, columnId: string, patch: Partial<DataColumn>) => void; deleteColumn: (id: string, columnId: string) => void
  replaceData: (id: string, columns: DataColumn[], rows: DataRow[]) => void
  addChart: (id: string, type: ChartConfig['type']) => void; updateChart: (id: string, chartId: string, patch: Partial<ChartConfig>) => void; deleteChart: (id: string, chartId: string) => void
  undo: (id: string) => void; redo: (id: string) => void
}

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>()
export const useStore = create<Store>((set, get) => {
  const queueSave = (id: string) => {
    set({ saveState: 'saving' })
    const existingTimer = saveTimers.get(id)
    if (existingTimer) clearTimeout(existingTimer)
    const timer = setTimeout(async () => {
      const project = get().projects.find((item) => item.id === id)
      if (!project) return
      try { await saveProject(project); set({ saveState: 'saved' }) } catch { set({ saveState: 'error' }) }
      saveTimers.delete(id)
    }, 500)
    saveTimers.set(id, timer)
  }
  const mutate = (id: string, updater: (project: Project) => Project) => {
    set((state) => {
      const current = state.projects.find((project) => project.id === id)
      if (!current) return state
      const next = { ...updater(current), updatedAt: new Date().toISOString() }
      return {
        projects: state.projects.map((project) => project.id === id ? next : project),
        past: { ...state.past, [id]: [...(state.past[id] ?? []), current].slice(-50) },
        future: { ...state.future, [id]: [] },
      }
    })
    queueSave(id)
  }
  return {
    projects: [], loaded: false, saveState: 'saved', past: {}, future: {},
    load: async () => set({ projects: await listProjects(), loaded: true }),
    addProject: async (project) => { await saveProject(project); set((state) => ({ projects: [project, ...state.projects], past: { ...state.past, [project.id]: [] }, future: { ...state.future, [project.id]: [] } })) },
    deleteProject: async (id) => { await removeProject(id); set((state) => { const past = { ...state.past }, future = { ...state.future }; delete past[id]; delete future[id]; return { projects: state.projects.filter((project) => project.id !== id), past, future } }) },
    updateProject: mutate,
    addRow: (id) => mutate(id, (p) => ({ ...p, rows: [...p.rows, makeRow(p.columns)] })),
    deleteRow: (id, rowId) => mutate(id, (p) => ({ ...p, rows: p.rows.filter((row) => row.id !== rowId) })),
    updateCell: (id, rowId, columnId, value) => mutate(id, (p) => {
      const rows = p.rows.map((row) => row.id === rowId ? { ...row, values: { ...row.values, [columnId]: value } } : row)
      return { ...p, rows: recalculateFormulaColumns(p.columns, rows) }
    }),
    addColumn: (id) => mutate(id, (p) => { const column = makeColumn(`变量${p.columns.length + 1}`); return { ...p, columns: [...p.columns, column], rows: p.rows.map((row) => ({ ...row, values: { ...row.values, [column.id]: null } })) } }),
    updateColumn: (id, columnId, patch) => mutate(id, (p) => { const columns = p.columns.map((column) => column.id === columnId ? { ...column, ...patch } : column); return { ...p, columns, rows: recalculateFormulaColumns(columns, p.rows) } }),
    deleteColumn: (id, columnId) => mutate(id, (p) => { const columns = p.columns.filter((column) => column.id !== columnId); const rows = p.rows.map((row) => { const values = { ...row.values }; delete values[columnId]; return { ...row, values } }); return { ...p, columns, rows: recalculateFormulaColumns(columns, rows) } }),
    replaceData: (id, columns, rows) => mutate(id, (p) => ({ ...p, columns, rows, charts: [] })),
    addChart: (id, type) => mutate(id, (p) => ({ ...p, charts: [...p.charts, makeChart(type)] })),
    updateChart: (id, chartId, patch) => mutate(id, (p) => ({ ...p, charts: p.charts.map((chart) => chart.id === chartId ? { ...chart, ...patch, updatedAt: new Date().toISOString() } : chart) })),
    deleteChart: (id, chartId) => mutate(id, (p) => ({ ...p, charts: p.charts.filter((chart) => chart.id !== chartId) })),
    undo: (id) => {
      const state = get(); const history = state.past[id] ?? []; const current = state.projects.find((project) => project.id === id)
      if (!current || !history.length) return
      const previous = { ...history.at(-1)!, updatedAt: new Date().toISOString() }
      set({ projects: state.projects.map((project) => project.id === id ? previous : project), past: { ...state.past, [id]: history.slice(0, -1) }, future: { ...state.future, [id]: [current, ...(state.future[id] ?? [])].slice(0, 50) } })
      queueSave(id)
    },
    redo: (id) => {
      const state = get(); const future = state.future[id] ?? []; const current = state.projects.find((project) => project.id === id)
      if (!current || !future.length) return
      const next = { ...future[0], updatedAt: new Date().toISOString() }
      set({ projects: state.projects.map((project) => project.id === id ? next : project), past: { ...state.past, [id]: [...(state.past[id] ?? []), current].slice(-50) }, future: { ...state.future, [id]: future.slice(1) } })
      queueSave(id)
    },
  }
})
