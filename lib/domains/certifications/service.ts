import { cmp, collection, collectionNames, isId } from "@/lib/db"

import { type Certification, type CertificationInput, type CertificationUpdateInput } from "./types"

const certifications = collection<Certification>(collectionNames.certifications)

export async function listCertifications() {
  const all = await certifications.all()
  return all.sort((a, b) => cmp(a.order, b.order) || cmp(b.dateIssued, a.dateIssued))
}

export async function getCertificationById(id: string) {
  return isId(id) ? certifications.get(id) : null
}

export async function createCertification(input: CertificationInput) {
  return certifications.insert({ ...input, completed: input.completed ?? true })
}

export async function updateCertification(id: string, input: CertificationUpdateInput) {
  return isId(id) ? certifications.patch(id, input) : null
}

export async function deleteCertification(id: string) {
  return isId(id) ? certifications.remove(id) : null
}
