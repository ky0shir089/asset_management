"use client"

import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { purchaseOrderShowType } from "@/data/purchase-order"
import type { purchaseRequestDetailOptionType, purchaseRequestOptionType, supplierOptionType, supplierAccountOptionType } from "@/data/select"
import { purchaseOrderSchema, type purchaseOrderSchemaType } from "@/lib/formSchemas/purchase-order-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState, useTransition } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { purchaseOrderStore, purchaseOrderUpdate } from "../action"
import PurchaseOrderAttachments from "./PurchaseOrderAttachments"
import PurchaseOrderDetailsSection from "./PurchaseOrderDetailsSection"
import PurchaseOrderInfoSection from "./PurchaseOrderInfoSection"

interface PurchaseOrderFormProps {
  data?: purchaseOrderShowType
  suppliers: supplierOptionType[]
  purchaseRequests: purchaseRequestOptionType[]
  purchaseRequestDetails: purchaseRequestDetailOptionType[]
  supplierAccounts: supplierAccountOptionType[]
}

function getToday() {
  return new Date().toISOString().split("T")[0]
}

export default function PurchaseOrderForm({ data, suppliers, purchaseRequests, purchaseRequestDetails, supplierAccounts: initialSupplierAccounts }: PurchaseOrderFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [supplierAccounts, setSupplierAccounts] = useState(initialSupplierAccounts)
  const [loadingAccounts, setLoadingAccounts] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const [attachmentError, setAttachmentError] = useState("")

  const initialDetails = data?.details?.length ? data.details.map((d) => ({
    id: d.id, prDtlId: d.prDtlId, quantity: d.quantity ?? 0, price: d.price ?? 0,
  })) : []
  const form = useForm<purchaseOrderSchemaType>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      date: data?.date ?? getToday(), prId: data?.prId ?? "", supplierId: data?.supplierId ?? "",
      supplierAccountId: data?.supplierAccountId ?? "", pvNo: data?.pvNo ?? "",
      description: data?.description ?? "", shippingCost: data?.shippingCost ?? 0, details: initialDetails,
    },
  })
  const { fields: detailFields, replace: replaceDetails, remove: removeDetail } = useFieldArray({ control: form.control, name: "details", keyName: "fieldId" })
  const selectedPrId = useWatch({ control: form.control, name: "prId" })
  const selectedSupplierId = useWatch({ control: form.control, name: "supplierId" })
  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId)
  const supplierAddressText = selectedSupplier ? [
    selectedSupplier.address, selectedSupplier.village?.name,
    selectedSupplier.village?.district?.name, selectedSupplier.village?.regency?.name,
    selectedSupplier.village?.province?.name, selectedSupplier.village?.postalCode,
  ].filter(Boolean).join(", ") : ""
  const shippingCost = useWatch({ control: form.control, name: "shippingCost" }) ?? 0
  const watchedDetails = useWatch({ control: form.control, name: "details" }) ?? []

  const fetchSupplierAccounts = useCallback(async (supplierId: string) => {
    if (!supplierId) { setSupplierAccounts([]); return }
    setLoadingAccounts(true)
    try {
      const res = await fetch(`/api/supplier-accounts?supplierId=${supplierId}`)
      if (res.ok) setSupplierAccounts(await res.json())
    } catch {
      setSupplierAccounts([])
    } finally {
      setLoadingAccounts(false)
    }
  }, [])

  useEffect(() => {
    if (data?.id) return
    if (!selectedPrId) { replaceDetails([]); return }
    const filteredPrDetails = purchaseRequestDetails.filter((dtl) => dtl.prId === selectedPrId && dtl.remainingQuantity > 0)
    replaceDetails(filteredPrDetails.map((dtl) => ({ prDtlId: dtl.id, quantity: dtl.remainingQuantity, price: dtl.price })))
  }, [selectedPrId, purchaseRequestDetails, replaceDetails, data?.id])

  const currentPrDetails = purchaseRequestDetails.filter((dtl) => dtl.prId === selectedPrId)
  const subtotal = watchedDetails.reduce((sum, d) => sum + Number(d?.quantity ?? 0) * Number(d?.price ?? 0), 0)
  const grandTotal = subtotal + Number(shippingCost)

  function onSubmit(values: purchaseOrderSchemaType) {
    startTransition(async () => {
      const formData = new FormData()
      attachments.forEach((file) => formData.append("attachments", file))
      const result = data?.id ? await purchaseOrderUpdate(data.id, values, formData) : await purchaseOrderStore(values, formData)
      if (result.success) {
        form.reset()
        setAttachments([])
        setAttachmentError("")
        toast.success(result.message)
        router.push("/asset-transaction/purchase-order")
      } else {
        if (attachments.length) setAttachmentError(result.message ?? "Upload failed.")
        toast.error(result.message)
      }
    })
  }

  return (
    <form id="form" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-8">
      <PurchaseOrderInfoSection form={form} suppliers={suppliers} purchaseRequests={purchaseRequests} supplierAccounts={supplierAccounts} selectedSupplierId={selectedSupplierId} loadingAccounts={loadingAccounts} supplierAddressText={supplierAddressText} fetchSupplierAccounts={fetchSupplierAccounts} isEditing={Boolean(data?.id)} />
      <PurchaseOrderAttachments data={data} attachments={attachments} setAttachments={setAttachments} attachmentError={attachmentError} setAttachmentError={setAttachmentError} />
      <PurchaseOrderDetailsSection control={form.control} fields={detailFields} prDetails={currentPrDetails} removeDetail={removeDetail} subtotal={subtotal} shippingCost={shippingCost} grandTotal={grandTotal} detailError={form.formState.errors.details?.root?.message} />
      <Field><Button type="submit" id="form" disabled={isPending || detailFields.length === 0}><LoadingSwap isLoading={isPending}>{data?.id ? "Update" : "Create"}</LoadingSwap></Button></Field>
    </form>
  )
}
