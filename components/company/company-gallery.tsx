"use client"

import { useState } from "react"

import { FadeImage } from "@/components/fade-image"

export function CompanyGallery({ images }: { images: string[] }) {
  const [index, setIndex] = useState(0)

  if (!images?.length) return null

  const next = () => setIndex((prev) => (prev + 1) % images.length)
  const prev = () => setIndex((prev) => (prev - 1 + images.length) % images.length)

  return (
    <div className="space-y-4">
      <div className="relative w-full h-[400px] rounded-lg overflow-hidden border">
        <FadeImage
          src={images[index]}
          alt={`Gallery image ${index + 1}`}
          fill
          className="object-cover"
        />
      </div>

      <div className="flex justify-center gap-4">
        <button
          onClick={prev}
          className="px-4 py-2 border rounded-md hover:bg-muted transition-[color,background-color,border-color,opacity,scale] duration-150 active:scale-[0.98]"
        >
          Prev
        </button>
        <button
          onClick={next}
          className="px-4 py-2 border rounded-md hover:bg-muted transition-[color,background-color,border-color,opacity,scale] duration-150 active:scale-[0.98]"
        >
          Next
        </button>
      </div>
    </div>
  )
}