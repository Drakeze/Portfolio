import { cmp, collection, collectionNames, isId } from "@/lib/db"

import { type Company, type CompanyInput, type CompanyUpdateInput } from "./types"

const companies = collection<Company>(collectionNames.companies)

export async function listCompanies() {
  const all = await companies.all()
  return all.sort((a, b) => cmp(a.order, b.order) || cmp(b.createdAt, a.createdAt))
}

export async function getCompanyById(id: string) {
  return isId(id) ? companies.get(id) : null
}

export async function getCompanyBySlug(slug: string) {
  return (await companies.all()).find((p) => p.slug === slug) ?? null
}

export async function createCompany(input: CompanyInput) {
  const now = new Date()
  return companies.insert({ ...input, createdAt: now, updatedAt: now })
}

export async function updateCompany(id: string, input: CompanyUpdateInput) {
  return isId(id) ? companies.patch(id, { ...input, updatedAt: new Date() }) : null
}

export async function deleteCompany(id: string) {
  return isId(id) ? companies.remove(id) : null
}

export async function countCompanies() {
  return companies.count()
}
