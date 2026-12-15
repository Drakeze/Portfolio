import { companies } from "../lib/types/companies"
import { projects } from "../lib/types/projects"
import { flush, upsert } from "./seed-lib"

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
}

function seedProjects() {
  for (const [index, project] of projects.entries()) {
    const slug = project.slug && project.slug.length > 0 ? project.slug : slugify(project.title)

    upsert("projects", slug, {
          title: project.title,
          slug,
          description: project.description,
          techStack: project.tags,
          image: project.image,
          liveUrl: project.liveUrl,
          githubUrl: project.githubUrl,
          featured: index < 3,
          order: index,
          updatedAt: new Date(),
      createdAt: new Date(),
    })
  }
}

function seedCompanies() {
  for (const [index, company] of companies.entries()) {
    upsert("companies", company.slug, {
          title: company.title,
          slug: company.slug,
          tagline: company.tagline,
          longDescription: company.longDescription,
          gallery: company.gallery,
          techStack: company.tags,
          liveUrl: company.liveUrl,
          githubUrl: company.githubUrl,
          order: index,
          updatedAt: new Date(),
      createdAt: new Date(),
    })
  }
}

seedProjects()
seedCompanies()
flush()
