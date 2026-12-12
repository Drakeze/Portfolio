import { cmp, collection, collectionNames, isId } from "@/lib/db"

import { type Project, type ProjectInput, type ProjectUpdateInput } from "./types"

const projects = collection<Project>(collectionNames.projects)

export async function listProjects() {
  const all = await projects.all()
  return all.sort((a, b) => cmp(a.order, b.order) || cmp(b.createdAt, a.createdAt))
}

export async function getProjectById(id: string) {
  return isId(id) ? projects.get(id) : null
}

export async function getProjectBySlug(slug: string) {
  return (await projects.all()).find((p) => p.slug === slug) ?? null
}

export async function createProject(input: ProjectInput) {
  const now = new Date()
  return projects.insert({ ...input, createdAt: now, updatedAt: now })
}

export async function updateProject(id: string, input: ProjectUpdateInput) {
  return isId(id) ? projects.patch(id, { ...input, updatedAt: new Date() }) : null
}

export async function deleteProject(id: string) {
  return isId(id) ? projects.remove(id) : null
}

export async function countProjects() {
  return projects.count()
}
