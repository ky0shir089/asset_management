"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState } from "react"
import { rentInvoiceCancel } from "../action"
import {
  money,
  type ActionRunner,
  type Invoice,
} from "./rent-invoice-detail-types"
import { RentInvoicePaymentForm } from "./RentInvoicePaymentForm"

export function RentInvoiceSummaryCard({
  invoice,
  subtotal,
  vatRate,
  vatAmount,
  withholdingRate,
  withholdingAmount,
  appliedDeposit,
  total,
  isPending,
  run,
  onIssue,
}: {
  invoice: Invoice
  subtotal: number
  vatRate: number
  vatAmount: number
  withholdingRate: number
  withholdingAmount: number
  appliedDeposit: number
  total: number
  isPending: boolean
  run: ActionRunner
  onIssue: () => void
}) {
  const [cancelReason, setCancelReason] = useState("")

  return (
    <div className="space-y-3 rounded-lg border p-4 lg:col-start-2 lg:row-start-1">
      <h2 className="text-lg font-semibold">Invoice total</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{money.format(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>PPN ({vatRate}%)</dt>
          <dd className="tabular-nums">{money.format(vatAmount)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>PPh withholding ({withholdingRate}%)</dt>
          <dd className="tabular-nums">{money.format(withholdingAmount)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Deposit deduction</dt>
          <dd className="tabular-nums">−{money.format(appliedDeposit)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-t pt-3 text-base font-semibold">
          <dt>Grand total</dt>
          <dd className="tabular-nums">{money.format(total)}</dd>
        </div>
        {invoice.status !== "DRAFT" && (
          <>
            <div className="flex justify-between gap-3">
              <dt>Paid</dt>
              <dd className="tabular-nums">
                {money.format(invoice.paidAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 font-medium">
              <dt>Balance</dt>
              <dd className="tabular-nums">{money.format(invoice.balance)}</dd>
            </div>
          </>
        )}
      </dl>

      {invoice.status === "DRAFT" && invoice.canEdit && (
        <Button className="w-full" onClick={onIssue} disabled={isPending}>
          Issue invoice
        </Button>
      )}

      {invoice.status === "ISSUED" && invoice.canEdit && invoice.balance > 0 && (
        <RentInvoicePaymentForm
          invoiceId={invoice.id}
          balance={invoice.balance}
          isPending={isPending}
          run={run}
        />
      )}

      {invoice.canEdit &&
        (invoice.status === "ISSUED" || invoice.status === "DRAFT") &&
        invoice.paidAmount === 0 && (
          <div className="space-y-2 border-t pt-4">
            <Label htmlFor="cancel-reason">Cancellation reason</Label>
            <Input
              id="cancel-reason"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              placeholder="Reason required for audit"
            />
            <Button
              variant="destructive"
              disabled={isPending || !cancelReason.trim()}
              onClick={() =>
                run(() =>
                  rentInvoiceCancel({
                    invoiceId: invoice.id,
                    reason: cancelReason,
                  })
                )
              }
            >
              Cancel invoice
            </Button>
          </div>
        )}
    </div>
  )
}
