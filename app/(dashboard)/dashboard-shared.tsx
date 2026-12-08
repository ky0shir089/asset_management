import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { DashboardFilterInput } from "@/data/dashboard"
import type { LucideIcon } from "lucide-react"

export const numberFormatter = new Intl.NumberFormat("id-ID")
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
const percentageFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
})

export const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat("en", { month: "long" }).format(
    new Date(2000, index, 1)
  ),
}))

export type ChartSegment = {
  label: string
  count: number
  color: string
  stroke: string
}

type MetricCardProps = {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  rail: string
  accent: string
}

export function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00Z`))
}

export function formatShare(count: number, total: number) {
  return percentageFormatter.format(total ? (count / total) * 100 : 0)
}

export function DashboardFilterSelect({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string
  name: keyof DashboardFilterInput
  label: string
  value?: string | number
  options: { value: string; label: string }[]
}) {
  const allLabel = `All ${label.toLowerCase()}`

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        key={`${name}-${value ?? "all"}`}
        name={name}
        items={[{ value: null, label: allLabel }, ...options]}
        defaultValue={value === undefined ? null : String(value)}
        disabled={options.length === 0}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={options.length ? allLabel : "No options"} />
        </SelectTrigger>
        <SelectContent align="start">
          <SelectGroup>
            <SelectItem value={null}>{allLabel}</SelectItem>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  rail,
  accent,
}: MetricCardProps) {
  return (
    <Card size="sm" className="relative min-w-0 gap-2 py-3">
      <span className={`absolute inset-x-0 top-0 h-1 ${rail}`} />
      <CardContent className="flex items-start gap-3 pt-1">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${accent}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[0.68rem] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1 text-xl leading-none font-bold tracking-tight wrap-break-word sm:text-2xl">
            {value}
          </p>
          <p className="mt-1.5 text-xs leading-snug text-muted-foreground">
            {detail}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export function DonutGraphic({
  segments,
  total,
  centerValue,
  centerLabel,
}: {
  segments: ChartSegment[]
  total: number
  centerValue: string
  centerLabel: string
}) {
  const visibleSegments = segments
    .filter((segment) => segment.count > 0)
    .map((segment, index, visible) => ({
      ...segment,
      share: total ? (segment.count / total) * 100 : 0,
      offset: visible
        .slice(0, index)
        .reduce(
          (sum, item) => sum + (total ? (item.count / total) * 100 : 0),
          0
        ),
    }))

  return (
    <div className="relative mx-auto size-40 shrink-0">
      <svg
        viewBox="0 0 120 120"
        className="size-full -rotate-90"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="60"
          cy="60"
          r="45"
          pathLength="100"
          fill="none"
          className="stroke-muted"
          strokeWidth="14"
        />
        {visibleSegments.map((segment) => (
          <circle
            key={segment.label}
            cx="60"
            cy="60"
            r="45"
            pathLength="100"
            fill="none"
            strokeWidth="14"
            strokeLinecap="butt"
            className={segment.stroke}
            strokeDasharray={`${segment.share} ${100 - segment.share}`}
            strokeDashoffset={-segment.offset}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <strong className="text-2xl leading-none tracking-tight">
          {centerValue}
        </strong>
        <span className="mt-1 max-w-20 text-xs leading-tight text-muted-foreground">
          {centerLabel}
        </span>
      </div>
    </div>
  )
}
