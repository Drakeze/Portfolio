import type { Metadata } from "next"
import Link from "next/link"

import { AccentHeading } from "@/components/accent-heading"
import { Container } from "@/components/container"
import { Dot, type DotVariant } from "@/components/dot"
import { Eyebrow } from "@/components/eyebrow"
import { siteConfig } from "@/lib/seo"
import { caseStudies, isDraftCaseStudy } from "@/lib/types/projects"

export const metadata: Metadata = {
  title: `Ideas - ${siteConfig.name}`,
  description:
    "What Anthony Shead is learning and building beyond client work: architecture, civil and network engineering, and Earth Plus.",
}

// Copy here is a first draft from Anthony's own account of how each field started.
const FIELDS: { id: string; title: string; status: string; dot: DotVariant; note: string }[] = [
  {
    id: "architecture",
    title: "Architecture",
    status: "Portfolio in progress",
    dot: "architecture",
    note: "Where my architectural portfolio will live: design studies, drawings and process notes. It started with building houses in Minecraft.",
  },
  {
    id: "civil",
    title: "Civil Engineering",
    status: "Learning",
    dot: "architecture",
    note: "How structures, streets and roads hold together, and how to test a skyscraper before it is built.",
  },
  {
    id: "network",
    title: "Network Engineering",
    status: "Learning",
    dot: "tool",
    note: "How systems get wired and connected, from early breadboards to how AI models are organised.",
  },
  {
    id: "earth-plus",
    title: "Earth Plus",
    status: "Non-profit and clothing brand",
    dot: "product",
    note: "Community-first, built around one question I ask of everything I make: how can this help more people?",
  },
]

export default function IdeasPage() {
  const published = caseStudies.filter((study) => !isDraftCaseStudy(study))

  return (
    <Container as="main" className="flex-1 py-16 lg:py-20">
      <div className="flex flex-col gap-2 mb-10">
        <Eyebrow number="02" label="IDEAS" />
        <AccentHeading plain="Ideas in " accent="progress." as="h1" size="lg" />
      </div>

      <p className="text-[19px] text-muted-foreground max-w-[640px] leading-relaxed mb-12">
        The things I am learning and building beyond client work, and how they keep connecting. Work holds what is
        shipped; this is where it starts.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FIELDS.map((field) => (
          <section
            key={field.id}
            id={field.id}
            className="flex flex-col gap-4 rounded-2xl border border-border p-6"
          >
            <div className="flex items-center gap-2">
              <Dot variant={field.dot} />
              <span className="font-mono text-[12px] tracking-[0.1em] text-muted-foreground uppercase">
                {field.status}
              </span>
            </div>
            <h2 className="text-[24px] font-medium leading-tight tracking-[-0.02em]">{field.title}</h2>
            <p className="text-[16px] text-muted-foreground leading-relaxed">{field.note}</p>

            {field.id === "architecture" && published.length > 0 && (
              <ul className="flex flex-col gap-2 pt-2">
                {published.map((study) => (
                  <li key={study.slug}>
                    <Link
                      href={`/ideas/${study.slug}`}
                      className="font-mono text-[13px] text-foreground hover:text-primary transition-colors"
                    >
                      {study.title} →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Container>
  )
}
