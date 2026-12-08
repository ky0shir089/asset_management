"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { NumericFormat } from "react-number-format"

export function RentInvoiceBillingTerms({
  note,
  setNote,
  dueDate,
  setDueDate,
  vatRate,
  setVatRate,
  withholdingRate,
  setWithholdingRate,
  depositDeduction,
  setDepositDeduction,
}: {
  note: string
  setNote: (value: string) => void
  dueDate: string
  setDueDate: (value: string) => void
  vatRate: number
  setVatRate: (value: number) => void
  withholdingRate: number
  setWithholdingRate: (value: number) => void
  depositDeduction: number
  setDepositDeduction: (value: number) => void
}) {
  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h2 className="text-lg font-semibold">Billing terms</h2>
      <div className="space-y-2">
        <Label htmlFor="invoice-note">Note (optional)</Label>
        <Textarea
          id="invoice-note"
          value={note}
          onChange={(event) => setNote(event.target.value.slice(0, 255))}
          maxLength={255}
          rows={3}
          aria-describedby="invoice-note-hint"
          placeholder="Add context for this invoice"
        />
        <p id="invoice-note-hint" className="text-sm text-muted-foreground">
          {note.length}/255 characters. Saved with invoice for reference.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="invoice-due-date">Due date</Label>
          <Input
            id="invoice-due-date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invoice-vat-rate">PPN (%)</Label>
          <NumericFormat
            id="invoice-vat-rate"
            customInput={Input}
            thousandSeparator="."
            decimalSeparator=","
            decimalScale={0}
            allowNegative={false}
            isAllowed={({ floatValue }) =>
              floatValue === undefined || floatValue <= 100
            }
            value={vatRate}
            onValueChange={({ floatValue }) => setVatRate(floatValue ?? 0)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invoice-withholding-rate">PPh withholding (%)</Label>
          <NumericFormat
            id="invoice-withholding-rate"
            customInput={Input}
            thousandSeparator="."
            decimalSeparator=","
            decimalScale={0}
            allowNegative={false}
            isAllowed={({ floatValue }) =>
              floatValue === undefined || floatValue <= 100
            }
            value={withholdingRate}
            onValueChange={({ floatValue }) =>
              setWithholdingRate(floatValue ?? 0)
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invoice-deposit">Deposit deduction (IDR)</Label>
          <NumericFormat
            id="invoice-deposit"
            customInput={Input}
            thousandSeparator="."
            decimalSeparator=","
            decimalScale={0}
            allowNegative={false}
            value={depositDeduction}
            onValueChange={({ floatValue }) =>
              setDepositDeduction(floatValue ?? 0)
            }
          />
        </div>
      </div>
    </div>
  )
}
