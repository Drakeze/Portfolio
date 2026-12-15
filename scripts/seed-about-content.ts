import { fallbackCertifications, fallbackSkills } from "../lib/types/about"
import { flush, upsert } from "./seed-lib"

function seedSkills() {
  const activeSkills = fallbackSkills.filter((skill) => skill.status === "active")
  const learningSkills = fallbackSkills.filter((skill) => skill.status === "learning")

  for (const [index, skill] of activeSkills.entries()) {
    upsert("skills", skill.name, {
          name: skill.name,
          status: "active",
          category: skill.category,
          experienceDuration: skill.experienceDuration,
          icon: skill.icon,
          blurb: skill.blurb,
          order: index,
    })
  }

  for (const [index, skill] of learningSkills.entries()) {
    upsert("skills", skill.name, {
          name: skill.name,
          status: "learning",
          category: skill.category,
          experienceDuration: skill.experienceDuration,
          icon: skill.icon,
          blurb: skill.blurb,
          order: activeSkills.length + index,
    })
  }
}

function seedCertifications() {
  for (const [index, cert] of fallbackCertifications.entries()) {
    upsert("certifications", cert.title, {
          ...cert,
          order: index,
    })
  }
}

seedSkills()
seedCertifications()
flush()
