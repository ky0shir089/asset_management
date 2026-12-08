"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useRef, useState } from "react"
import { NumericFormat } from "react-number-format"
import { rentInvoiceRecordPayment } from "../action"
import type { ActionRunner } from "./rent-invoice-detail-types"

const allowedProofTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])

export function RentInvoicePaymentForm({
  invoiceId,
  balance,
  isPending,
  run,
}: {
  invoiceId: string
  balance: number
  isPending: boolean
  run: ActionRunner
}) {
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10))
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState<"BANK_TRANSFER" | "CASH" | "OTHER">(
    "BANK_TRANSFER"
  )
  const [reference, setReference] = useState("")
  const [proof, setProof] = useState<File | null>(null)
  const [proofError, setProofError] = useState("")
  const proofInput = useRef<HTMLInputElement>(null)

  function handleProof(file: File | null) {
    setProofError("")
    if (!file) {
      setProof(null)
      return
    }
    if (!allowedProofTypes.has(file.type) || file.size > 1_048_576) {
      setProof(null)
      setProofError("Choose JPEG, PNG, WebP, or PDF under 1 MB.")
      return
    }
    setProof(file)
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <h3 className="font-medium">Record payment</h3>
      <div className="space-y-2">
        <Label htmlFor="payment-date">Payment date</Label>
        <Input
          id="payment-date"
          type="date"
          value={paidAt}
          onChange={(event) => setPaidAt(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="payment-method">Method</Label>
        <Select
          value={method}
          onValueChange={(value) => setMethod(value as typeof method)}
        >
          <SelectTrigger id="payment-method" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
            <SelectItem value="CASH">Cash</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="payment-amount">Amount (IDR)</Label>
        <NumericFormat
          id="payment-amount"
          customInput={Input}
          thousandSeparator="."
          decimalSeparator=","
          decimalScale={0}
          allowNegative={false}
          isAllowed={({ floatValue }) =>
            floatValue === undefined || floatValue <= balance
          }
          value={amount}
          onValueChange={({ value }) => setAmount(value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="payment-reference">Transaction reference</Label>
        <Input
          id="payment-reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="payment-proof">
          Payment proof (optional, max 1 MB)
        </Label>
        <Input
          ref={proofInput}
          id="payment-proof"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          aria-invalid={!!proofError}
          aria-describedby={proofError ? "payment-proof-error" : undefined}
          onChange={(event) => handleProof(event.target.files?.[0] ?? null)}
        />
        {proofError && (
          <p
            id="payment-proof-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {proofError}
          </p>
        )}
      </div>
      <Button
        className="w-full"
        disabled={isPending || !amount}
        onClick={() =>
          run(
            () => {
              const formData = new FormData()
              formData.set("invoiceId", invoiceId)
              formData.set("paidAt", paidAt)
              formData.set("method", method)
              formData.set("amount", amount)
              formData.set("reference", reference)
              if (proof) formData.set("proof", proof)
              return rentInvoiceRecordPayment(formData)
            },
            () => {
              setAmount("")
              setMethod("BANK_TRANSFER")
              setReference("")
              setProof(null)
              setProofError("")
              if (proofInput.current) proofInput.current.value = ""
            }
          )
        }
      >
        Record payment
      </Button>
    </div>
  )
}
