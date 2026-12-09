import { cmp, collection, collectionNames, isId } from "@/lib/db"

import { type Skill, type SkillInput, type SkillUpdateInput } from "./types"

const skills = collection<Skill>(collectionNames.skills)

export async function listSkills() {
  const all = await skills.all()
  return all.sort((a, b) => cmp(a.order, b.order) || cmp(a.name, b.name))
}

export async function getSkillById(id: string) {
  return isId(id) ? skills.get(id) : null
}

export async function createSkill(input: SkillInput) {
  return skills.insert({ ...input, status: input.status ?? "active" })
}

export async function updateSkill(id: string, input: SkillUpdateInput) {
  return isId(id) ? skills.patch(id, input) : null
}

export async function deleteSkill(id: string) {
  return isId(id) ? skills.remove(id) : null
}
