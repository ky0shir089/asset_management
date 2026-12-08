"use client"

import type { purchaseRequestDetailOptionType } from "@/data/select"
import type { purchaseOrderSchemaType } from "@/lib/formSchemas/purchase-order-schema"
import type { Control, FieldArrayWithId } from "react-hook-form"
import PurchaseOrderDetailSection from "./PurchaseOrderDetailSection"

interface Props {
  control: Control<purchaseOrderSchemaType>
  fields: FieldArrayWithId<purchaseOrderSchemaType, "details", "fieldId">[]
  prDetails: purchaseRequestDetailOptionType[]
  removeDetail: (index: number) => void
  subtotal: number
  shippingCost: number
  grandTotal: number
  detailError?: string
}

export default function PurchaseOrderDetailsSection({ control, fields, prDetails, removeDetail, subtotal, shippingCost, grandTotal, detailError }: Props) {
  return <>
    <div className="rounded-lg border p-4">
      <div className="mb-4"><h3 className="font-semibold">Order Details</h3><p className="text-sm text-muted-foreground">Order items loaded from the selected purchase request. Remove items or reduce quantity if needed.</p></div>
      {detailError && <p className="mb-2 text-sm text-destructive">{detailError}</p>}
      <div className="flex flex-col gap-4">
        {fields.length ? fields.map((item, index) => <PurchaseOrderDetailSection key={item.fieldId} index={index} control={control} prDetails={prDetails} removeDetail={() => removeDetail(index)} canRemove={fields.length > 1} />) : <p className="py-4 text-center text-sm text-muted-foreground">Select a purchase request above to populate order items.</p>}
      </div>
    </div>
    {fields.length > 0 && <div className="rounded-lg border bg-muted/40 p-4">
      <h3 className="mb-4 font-semibold">Summary</h3>
      <div className="ml-auto flex max-w-xs flex-col gap-2 text-right">
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal:</span><span className="font-semibold">{subtotal.toLocaleString("id-ID")}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Shipping Cost:</span><span className="font-semibold">{Number(shippingCost).toLocaleString("id-ID")}</span></div>
        <div className="mt-2 flex justify-between border-t pt-2 text-lg"><span className="font-bold">Grand Total:</span><span className="font-bold text-primary">{grandTotal.toLocaleString("id-ID")}</span></div>
      </div>
    </div>}
  </>
}
