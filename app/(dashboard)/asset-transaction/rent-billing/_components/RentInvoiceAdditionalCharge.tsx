"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState } from "react"
import { NumericFormat } from "react-number-format"
import { toast } from "sonner"

export function RentInvoiceAdditionalCharge({
  onAdd,
}: {
  onAdd: (description: string, amount: number) => void
}) {
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")

  function handleAdd() {
    const trimmed = description.trim()
    const numericAmount = Number(amount)
    if (!trimmed || !Number.isSafeInteger(numericAmount) || numericAmount <= 0) {
      toast.error("Enter item description and a positive amount")
      return
    }
    onAdd(trimmed, numericAmount)
    setDescription("")
    setAmount("")
  }

  return (
    <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
      <div className="space-y-2">
        <Label htmlFor="additional-description">Additional charge</Label>
        <Input
          id="additional-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Repair, late fee…"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="additional-amount">Amount (IDR)</Label>
        <NumericFormat
          id="additional-amount"
          customInput={Input}
          thousandSeparator="."
          decimalSeparator=","
          decimalScale={0}
          allowNegative={false}
          isAllowed={({ floatValue }) =>
            floatValue === undefined || floatValue <= 2_000_000_000
          }
          value={amount}
          onValueChange={({ value }) => setAmount(value)}
        />
      </div>
      <Button type="button" variant="outline" onClick={handleAdd}>
        Add item
      </Button>
    </div>
  )
}
