import localforage from 'localforage'
import type { Project } from '../types'

const storage = localforage.createInstance({ name: 'datalab', storeName: 'projects' })

export async function listProjects(): Promise<Project[]> {
  const projects: Project[] = []
  await storage.iterate<Project, void>((project) => { projects.push(project) })
  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function saveProject(project: Project): Promise<void> {
  await storage.setItem(project.id, project)
}

export async function removeProject(id: string): Promise<void> {
  await storage.removeItem(id)
}
