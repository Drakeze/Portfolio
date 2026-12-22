"use client"

import Image, { type ImageProps } from "next/image"
import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/** next/image that fades in over its (muted) parent once loaded. Parent must reserve the space. */
export function FadeImage({ className, onLoad, ...props }: ImageProps) {
  const ref = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)

  // Server-rendered images can finish before hydration, so onLoad never fires for them.
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true)
  }, [])

  return (
    <Image
      {...props}
      ref={ref}
      className={cn("transition-opacity duration-300 ease-out", loaded ? "opacity-100" : "opacity-0", className)}
      onLoad={(e) => {
        setLoaded(true)
        onLoad?.(e)
      }}
    />
  )
}
