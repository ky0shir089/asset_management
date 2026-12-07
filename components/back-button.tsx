"use client"

import { useRouter } from "next/navigation"
import { buttonVariants } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

export function BackButton({
  href,
  className,
}: {
  href: string
  className?: string
}) {
  const router = useRouter()

  return (
    <button
      type="button"
      onClick={() =>
        window.history.length > 1 ? router.back() : router.push(href)
      }
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        className
      )}
    >
      <ArrowLeft data-icon="inline-start" />
      Kembali
    </button>
  )
}
