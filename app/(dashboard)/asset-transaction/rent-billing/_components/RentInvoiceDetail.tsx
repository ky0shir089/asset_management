"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { rentInvoiceIssue, rentInvoiceUpdateDraft } from "../action"
import {
  groupInvoiceItems,
  type EditableItem,
  type Invoice,
  type ProofPreview,
} from "./rent-invoice-detail-types"
import { RentInvoiceAuditHistory } from "./RentInvoiceAuditHistory"
import { RentInvoiceBillingTerms } from "./RentInvoiceBillingTerms"
import { RentInvoiceHeader } from "./RentInvoiceHeader"
import { RentInvoiceItemsSection } from "./RentInvoiceItemsSection"
import { RentInvoicePaymentHistory } from "./RentInvoicePaymentHistory"
import { RentInvoiceProofDialog } from "./RentInvoiceProofDialog"
import { RentInvoiceSummaryCard } from "./RentInvoiceSummaryCard"

export function RentInvoiceDetail({ invoice }: { invoice: Invoice }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [items, setItems] = useState<EditableItem[]>(invoice.items)
  const [vatRate, setVatRate] = useState(invoice.vatRate)
  const [withholdingRate, setWithholdingRate] = useState(
    invoice.withholdingRate
  )
  const [depositDeduction, setDepositDeduction] = useState(
    invoice.depositDeduction
  )
  const [dueDate, setDueDate] = useState(invoice.dueDate)
  const [note, setNote] = useState(invoice.note ?? "")
  const [proofPreview, setProofPreview] = useState<ProofPreview | null>(null)

  const canEdit = invoice.canEdit && invoice.status === "DRAFT"
  const itemGroups = groupInvoiceItems(items)
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitAmount,
    0
  )
  const vatAmount = Math.round((subtotal * Number(vatRate || 0)) / 100)
  const withholdingAmount = Math.round(
    (subtotal * Number(withholdingRate || 0)) / 100
  )
  const appliedDeposit = Math.min(
    Number(depositDeduction || 0),
    subtotal + vatAmount - withholdingAmount
  )
  const total = subtotal + vatAmount - withholdingAmount - appliedDeposit

  function run(
    action: () => Promise<{ success: boolean; message: string }>,
    onSuccess?: () => void
  ) {
    startTransition(async () => {
      const result = await action()
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(result.message)
      onSuccess?.()
      router.refresh()
    })
  }

  function addAdditionalItem(description: string, amount: number) {
    setItems((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        rentDetailId: null,
        assetId: null,
        assetNumber: null,
        rentAmount: null,
        serialNumber: null,
        assetCodeId: null,
        assetCode: null,
        assetCodeName: null,
        description,
        itemType: "ADDITIONAL",
        quantity: 1,
        unitAmount: amount,
        amount,
      },
    ])
  }

  function draftInput() {
    return {
      note,
      dueDate,
      vatRate: Number(vatRate),
      withholdingRate: Number(withholdingRate),
      depositDeduction: Number(depositDeduction),
      items: items.map(
        ({
          id,
          description,
          itemType,
          rentDetailId,
          assetId,
          quantity,
          unitAmount,
        }) => ({
          id: id.startsWith("new-") ? undefined : id,
          description,
          itemType,
          rentDetailId,
          assetId,
          quantity,
          unitAmount,
        })
      ),
    }
  }

  function saveDraft() {
    run(() => rentInvoiceUpdateDraft(invoice.id, draftInput()))
  }

  function issueInvoice() {
    run(async () => {
      const saved = await rentInvoiceUpdateDraft(invoice.id, draftInput())
      if (!saved.success) return saved
      return rentInvoiceIssue(invoice.id)
    })
  }

  return (
    <main
      className="mx-auto w-full max-w-7xl space-y-5"
      aria-labelledby="invoice-title"
    >
      <RentInvoiceHeader invoice={invoice} canEdit={canEdit} />

      <RentInvoiceItemsSection
        itemGroups={itemGroups}
        canEdit={canEdit}
        isPending={isPending}
        setItems={setItems}
        onSaveDraft={saveDraft}
        onAddAdditionalItem={addAdditionalItem}
      />

      <section className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {canEdit && (
          <RentInvoiceBillingTerms
            note={note}
            setNote={setNote}
            dueDate={dueDate}
            setDueDate={setDueDate}
            vatRate={vatRate}
            setVatRate={setVatRate}
            withholdingRate={withholdingRate}
            setWithholdingRate={setWithholdingRate}
            depositDeduction={depositDeduction}
            setDepositDeduction={setDepositDeduction}
          />
        )}
        <RentInvoiceSummaryCard
          invoice={invoice}
          subtotal={subtotal}
          vatRate={vatRate}
          vatAmount={vatAmount}
          withholdingRate={withholdingRate}
          withholdingAmount={withholdingAmount}
          appliedDeposit={appliedDeposit}
          total={total}
          isPending={isPending}
          run={run}
          onIssue={issueInvoice}
        />
      </section>

      <RentInvoicePaymentHistory
        invoiceId={invoice.id}
        payments={invoice.payments}
        onViewProof={setProofPreview}
      />

      <RentInvoiceProofDialog
        proofPreview={proofPreview}
        onClose={() => setProofPreview(null)}
      />

      <RentInvoiceAuditHistory events={invoice.events} />
    </main>
  )
}
