import type { Metadata } from "next"

import { Container } from "@/components/container"
import { getPublicCompanies, getPublicProjects } from "@/lib/public-content"
import { siteConfig } from "@/lib/seo"
import type { Project } from "@/lib/types/projects"

import { WorkGrid } from "./work-grid"

// Was force-dynamic: TTFB on the main content page waited on the DB every
// request. Admin mutations call revalidatePath("/work"), so edits are still
// immediate.
export const revalidate = 3600

export const metadata: Metadata = {
  title: `Work - ${siteConfig.name}`,
  description: "Selected projects and work by Anthony Shead: full-stack development across web, systems, and tooling.",
}

export default async function WorkPage() {
  const [all, companies] = await Promise.all([getPublicProjects(), getPublicCompanies()])

  const companyProjects: Project[] = companies.map((c) => ({
    title: c.title,
    description: c.shortDescription,
    tags: c.tags,
    liveUrl: c.liveUrl,
    githubUrl: c.githubUrl,
    kind: "company" as const,
    dot: "client" as const,
    meta: c.tags.slice(0, 3).join(" · "),
    role: "Co-Founder",
    discipline: "dev" as const,
    year: new Date().getFullYear(),
    summary: c.shortDescription,
  }))

  const devProjects = all.filter((p) => (p.discipline ?? "dev") === "dev")
  const serializable = [...devProjects, ...companyProjects]
     
    .map(({ Banner: _b, ...rest }) => rest)

  return (
    <Container as="main" className="flex-1 py-16 lg:py-20">
      <WorkGrid projects={serializable} />
    </Container>
  )
}
