"use client"

import { BackButton } from "@/components/back-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"
import { dateLabel, type Invoice } from "./rent-invoice-detail-types"

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  ISSUED: "Issued",
  OVERDUE: "Overdue",
  PARTIALLY_PAID: "Partially paid",
  PAID: "Paid",
  CANCELLED: "Cancelled",
}

const statusBadgeClasses: Record<string, string> = {
  DRAFT: "border-border bg-muted text-foreground",
  ISSUED:
    "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200",
  OVERDUE:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200",
  PARTIALLY_PAID:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
  PAID: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  CANCELLED:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200",
}

export function RentInvoiceHeader({
  invoice,
  canEdit,
}: {
  invoice: Invoice
  canEdit: boolean
}) {
  return (
    <>
      <div className="flex">
        <BackButton href="/asset-transaction/rent-billing" />
      </div>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            Rent invoice · {invoice.companyName}
          </p>
          <h1
            id="invoice-title"
            className="mt-1 text-2xl font-semibold tracking-tight wrap-break-word"
          >
            {invoice.invoiceNo ?? `Draft ${invoice.id}`}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {dateLabel(invoice.periodStart)} – {dateLabel(invoice.periodEnd)} ·
            Due {dateLabel(invoice.dueDate)}
          </p>
          {invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (
            <Button
              variant="outline"
              className="mt-3 min-h-11 gap-2"
              nativeButton={false}
              render={
                <a
                  href={`/asset-transaction/rent-billing/${invoice.id}/pdf`}
                  aria-label={`Download invoice ${invoice.invoiceNo ?? invoice.id} as PDF`}
                />
              }
            >
              <Download aria-hidden="true" />
              Download PDF
            </Button>
          )}
        </div>
        <Badge
          variant="outline"
          className={
            statusBadgeClasses[invoice.paymentStatus] ??
            "border-border bg-muted text-muted-foreground"
          }
        >
          {statusLabels[invoice.paymentStatus] ?? invoice.paymentStatus}
        </Badge>
      </header>

      {!canEdit && invoice.note?.trim() && (
        <section
          className="rounded-lg border p-4"
          aria-labelledby="invoice-note-heading"
        >
          <h2 id="invoice-note-heading" className="font-semibold">
            Invoice note
          </h2>
          <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">
            {invoice.note}
          </p>
        </section>
      )}

      {invoice.status === "CANCELLED" && invoice.cancelReason && (
        <section
          className="space-y-1 rounded-lg border p-4"
          aria-labelledby="cancellation-reason-heading"
        >
          <h2 id="cancellation-reason-heading" className="font-semibold">
            Cancellation reason
          </h2>
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">
            {invoice.cancelReason}
          </p>
        </section>
      )}
    </>
  )
}
