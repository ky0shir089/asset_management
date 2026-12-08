import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { ReactNode } from "react"

export const priceFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
})
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
})
const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
})

export function formatDate(value: string | Date | null) {
  return value ? dateFormatter.format(new Date(value)) : "-"
}

export function formatDateTime(value: Date | null) {
  return value ? dateTimeFormatter.format(value) : "-"
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export function InfoItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border bg-muted/20 p-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium break-words">{value}</dd>
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  )
}

export function UserIdentity({
  image,
  label,
  name,
}: {
  image: string | null
  label: string
  name: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg bg-muted/40 p-3">
      <Avatar aria-hidden="true">
        {image && <AvatarImage src={image} alt="" />}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-medium break-words">{name}</p>
      </div>
    </div>
  )
}
