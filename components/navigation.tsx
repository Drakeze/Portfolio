"use client"

import { Menu, Moon, Sun } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { Container } from "@/components/container"
import { Dot } from "@/components/dot"
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet"

const NAV_LINKS = [
  { href: "/work", label: "Work" },
  { href: "/ideas", label: "Ideas" },
  { href: "/about", label: "About" },
]

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  // resolvedTheme is unknowable on the server, so the icon must not render until
  // after hydration. This is next-themes' documented pattern; the one extra
  // mount render is the point, not an accident.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-11 h-11" />
  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="flex items-center justify-center w-11 h-11 rounded-full text-muted-foreground hover:text-foreground transition-[color,background-color,border-color,opacity,scale] duration-150 active:scale-[0.98]"
      aria-label="Toggle theme"
    >
      {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  )
}

export function Navigation() {
  const pathname = usePathname()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/")
  }

  function linkClass(href: string) {
    if (!isActive(href)) return "text-muted-foreground hover:text-foreground transition-colors"
    if (href === "/ideas") return "font-medium text-primary-text"
    return "font-medium text-foreground"
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <Container className="h-16 flex items-center justify-between gap-4">
        {/* Branding */}
        <Link href="/" className="flex items-baseline gap-2 min-w-0 py-3 -my-3">
          <span className="font-semibold text-[17px] text-foreground whitespace-nowrap">Anthony Shead</span>
          <span className="hidden sm:inline font-mono text-[13px] text-muted-foreground whitespace-nowrap">/ drakeze</span>
        </Link>

        {/* Center links — absolutely centred so they don't shift with right-side content */}
        <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={`text-sm py-3 -my-3 ${linkClass(link.href)}`}>
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right: availability chip + theme toggle + CTA */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <Dot variant="status" />
            <span className="font-mono text-[12px] text-muted-foreground">Available · Los Angeles</span>
          </div>
          <ThemeToggle />
          <Link
            href="/contact"
            className="relative rounded-full bg-foreground text-background px-5 py-2 text-sm after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] font-medium whitespace-nowrap hover:opacity-90 transition-[color,background-color,border-color,opacity,scale] duration-150 active:scale-[0.98]"
          >
            Let&apos;s talk →
          </Link>
        </div>

        {/* Mobile */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <ThemeToggle />
          <Link
            href="/contact"
            className="relative rounded-full bg-foreground text-background px-3 py-1.5 text-[13px] after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] font-medium whitespace-nowrap shrink-0 transition-[scale] duration-150 active:scale-[0.98]"
          >
            Let&apos;s talk<span className="hidden sm:inline"> →</span>
          </Link>
          <Sheet>
            <SheetTrigger asChild>
              <button
                className="flex items-center justify-center rounded-md p-3 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64 pt-14">
              <nav className="flex flex-col gap-1 px-2">
                {[...NAV_LINKS, { href: "/contact", label: "Contact" }].map((link) => (
                  <SheetClose asChild key={link.href}>
                    <Link
                      href={link.href}
                      className={`rounded-md px-4 py-3 text-base transition-colors ${
                        isActive(link.href)
                          ? "font-medium text-foreground bg-muted"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </nav>
  )
}
