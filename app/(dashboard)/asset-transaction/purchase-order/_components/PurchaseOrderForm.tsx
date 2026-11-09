"use client"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { LoadingSwap } from "@/components/ui/loading-swap"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { purchaseOrderShowType } from "@/data/purchase-order"
import {
  MAX_PO_ATTACHMENT_SIZE_BYTES,
  MAX_PO_ATTACHMENT_SIZE_MB,
} from "@/lib/upload-constants"
import type {
  purchaseRequestDetailOptionType,
  purchaseRequestOptionType,
  supplierOptionType,
  supplierAccountOptionType,
} from "@/data/select"
import {
  purchaseOrderSchema,
  purchaseOrderSchemaType,
} from "@/lib/formSchemas/purchase-order-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { FileText, MapPin, Upload, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition, useEffect, useState, useCallback } from "react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { NumericFormat } from "react-number-format"
import { purchaseOrderStore, purchaseOrderUpdate } from "../action"
import PurchaseOrderDetailSection from "./PurchaseOrderDetailSection"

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

export default function PurchaseOrderForm({
  data,
  suppliers,
  purchaseRequests,
  purchaseRequestDetails,
  supplierAccounts: initialSupplierAccounts,
}: PurchaseOrderFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [supplierAccounts, setSupplierAccounts] = useState(
    initialSupplierAccounts
  )
  const [loadingAccounts, setLoadingAccounts] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const [attachmentError, setAttachmentError] = useState("")

  const supplierItems = suppliers.map((s) => ({
    label: s.name,
    value: s.id,
  }))

  const prItems = purchaseRequests.map((pr) => ({
    label: pr.prNo,
    value: pr.id,
  }))

  // Format initial details if editing
  const initialDetails = data?.details?.length
    ? data.details.map((d) => ({
        id: d.id,
        prDtlId: d.prDtlId,
        quantity: d.quantity ?? 0,
        price: d.price ?? 0,
      }))
    : []

  const form = useForm<purchaseOrderSchemaType>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      date: data?.date ?? getToday(),
      prId: data?.prId ?? "",
      supplierId: data?.supplierId ?? "",
      supplierAccountId: data?.supplierAccountId ?? "",
      pvNo: data?.pvNo ?? "",
      description: data?.description ?? "",
      shippingCost: data?.shippingCost ?? 0,
      details: initialDetails,
    },
  })

  const {
    fields: detailFields,
    replace: replaceDetails,
    remove: removeDetail,
  } = useFieldArray({
    control: form.control,
    name: "details",
    keyName: "fieldId",
  })

  const selectedPrId = useWatch({
    control: form.control,
    name: "prId",
  })

  const selectedSupplierId = useWatch({
    control: form.control,
    name: "supplierId",
  })

  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId)
  const supplierAddressText = selectedSupplier
    ? [
        selectedSupplier.address,
        selectedSupplier.village?.name,
        selectedSupplier.village?.district?.name,
        selectedSupplier.village?.regency?.name,
        selectedSupplier.village?.province?.name,
        selectedSupplier.village?.postalCode,
      ]
        .filter(Boolean)
        .join(", ")
    : ""

  const shippingCost =
    useWatch({
      control: form.control,
      name: "shippingCost",
    }) ?? 0

  const watchedDetails =
    useWatch({
      control: form.control,
      name: "details",
    }) ?? []

  // Fetch supplier accounts when supplier changes
  const fetchSupplierAccounts = useCallback(async (supplierId: string) => {
    if (!supplierId) {
      setSupplierAccounts([])
      return
    }
    setLoadingAccounts(true)
    try {
      const res = await fetch(`/api/supplier-accounts?supplierId=${supplierId}`)
      if (res.ok) {
        const accounts = await res.json()
        setSupplierAccounts(accounts)
      }
    } catch {
      setSupplierAccounts([])
    } finally {
      setLoadingAccounts(false)
    }
  }, [])

  const supplierAccountItems = supplierAccounts.map((sa) => ({
    label: `${sa.bank?.name} - ${sa.accountNo} (${sa.accountName})`,
    value: sa.id,
  }))

  // Auto-populate detail lines on PR select (only in Create mode)
  useEffect(() => {
    if (data?.id) return // skip in edit mode

    if (!selectedPrId) {
      replaceDetails([])
      return
    }

    const filteredPrDetails = purchaseRequestDetails.filter(
      (dtl) => dtl.prId === selectedPrId && dtl.remainingQuantity > 0
    )

    replaceDetails(
      filteredPrDetails.map((dtl) => ({
        prDtlId: dtl.id,
        quantity: dtl.remainingQuantity,
        price: dtl.price,
      }))
    )
  }, [selectedPrId, purchaseRequestDetails, replaceDetails, data?.id])

  // Filter purchase request detail metadata for the selected PR
  const currentPrDetails = purchaseRequestDetails.filter(
    (dtl) => dtl.prId === selectedPrId
  )

  // Calculations for summary card
  const subtotal = watchedDetails.reduce((sum, d) => {
    const qty = Number(d?.quantity ?? 0)
    const price = Number(d?.price ?? 0)
    return sum + qty * price
  }, 0)

  const grandTotal = subtotal + Number(shippingCost)

  function onSubmit(values: purchaseOrderSchemaType) {
    startTransition(async () => {
      const formData = new FormData()
      attachments.forEach((file) => formData.append("attachments", file))
      const result = data?.id
        ? await purchaseOrderUpdate(data.id, values, formData)
        : await purchaseOrderStore(values, formData)

      if (result.success) {
        form.reset()
        setAttachments([])
        setAttachmentError("")
        toast.success(result.message)
        router.push("/asset-transaction/purchase-order")
      } else {
        if (attachments.length)
          setAttachmentError(result.message ?? "Upload failed.")
        toast.error(result.message)
      }
    })
  }

  return (
    <form
      id="form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-8"
    >
      {/* Order Info */}
      <div className="rounded-lg border p-4">
        <h3 className="mb-4 font-semibold">Order Info</h3>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Controller
              name="date"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Date</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="date"
                    aria-invalid={fieldState.invalid}
                    required
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="prId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Purchase Request No
                  </FieldLabel>
                  <SearchableSelect
                    id={field.name}
                    name={field.name}
                    options={prItems}
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder="Select PR No"
                    searchPlaceholder="Search PR No..."
                    emptyMessage="No PR No found"
                    disabled={!purchaseRequests.length || Boolean(data?.id)}
                    required
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="pvNo"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>PV No</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="PV No"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="supplierId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Supplier</FieldLabel>
                  <SearchableSelect
                    id={field.name}
                    name={field.name}
                    options={supplierItems}
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val)
                      form.setValue("supplierAccountId", "")
                      fetchSupplierAccounts(val)
                    }}
                    placeholder="Select Supplier"
                    searchPlaceholder="Search supplier..."
                    emptyMessage="No supplier found"
                    disabled={!suppliers.length}
                    required
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="supplierAccountId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Supplier Account</FieldLabel>
                  <SearchableSelect
                    id={field.name}
                    name={field.name}
                    options={supplierAccountItems}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    placeholder={
                      loadingAccounts
                        ? "Loading accounts..."
                        : "Select Supplier Account"
                    }
                    searchPlaceholder="Search account..."
                    emptyMessage="No supplier account found"
                    disabled={
                      !selectedSupplierId ||
                      loadingAccounts ||
                      supplierAccountItems.length === 0
                    }
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </div>

          {selectedSupplierId && (
            <div className="flex items-start gap-2.5 rounded-md border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground transition-all">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-0.5">
                <span className="font-medium text-foreground">
                  Supplier Address
                </span>
                <p className="leading-relaxed">
                  {supplierAddressText || "No address details recorded."}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Description"
                    autoComplete="off"
                    required
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="shippingCost"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Shipping Cost</FieldLabel>
                  <NumericFormat
                    required
                    value={Number(field.value)}
                    customInput={Input}
                    thousandSeparator
                    onValueChange={(values) => {
                      const val = values.floatValue ?? 0
                      field.onChange(val)
                    }}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </div>
        </FieldGroup>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <h3 className="font-semibold">Purchase Order Attachment</h3>
          <p
            id="attachment-help"
            className={
              attachmentError
                ? "text-sm text-destructive"
                : "text-sm text-muted-foreground"
            }
            aria-live="polite"
            role={attachmentError ? "alert" : undefined}
          >
            {attachmentError ||
              `Upload multiple PDF documents, up to ${MAX_PO_ATTACHMENT_SIZE_MB} MB each.`}
          </p>
        </div>

        <div className="space-y-2">
          {attachments.map((file, index) => (
            <div
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-3"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="truncate text-sm font-medium">
                  {file.name}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="size-11"
                aria-label={`Remove ${file.name}`}
                onClick={() => {
                  setAttachments((files) => files.filter((_, i) => i !== index))
                  setAttachmentError("")
                }}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
          {data?.documents.map((document) => (
            <div
              key={document.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-3"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="truncate text-sm font-medium">
                  {document.fileName}
                </span>
              </div>
              <a
                href={`/asset-transaction/purchase-order/${data.id}/attachment/${document.id}`}
                className="text-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Download PDF
              </a>
            </div>
          ))}
          {!attachments.length && !data?.documents.length && (
            <p className="text-sm text-muted-foreground">
              No document attached.
            </p>
          )}
        </div>

        <label
          htmlFor="purchase-order-attachment"
          className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted"
        >
          <Upload className="size-4" aria-hidden="true" />
          Choose PDFs
          <Input
            id="purchase-order-attachment"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="sr-only"
            aria-describedby="attachment-help"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? [])
              if (!files.length) return
              const invalidType = files.some(
                (file) =>
                  file.type !== "application/pdf" ||
                  !file.name.toLowerCase().endsWith(".pdf")
              )
              const tooLarge = files.some(
                (file) => file.size > MAX_PO_ATTACHMENT_SIZE_BYTES
              )
              if (invalidType || tooLarge) {
                setAttachmentError(
                  invalidType
                    ? attachments.length
                      ? "Choose PDF documents only. Previously selected files remain."
                      : "Choose PDF documents only."
                    : attachments.length
                      ? `Each PDF must be no larger than ${MAX_PO_ATTACHMENT_SIZE_MB} MB. Previously selected files remain.`
                      : `Each PDF must be no larger than ${MAX_PO_ATTACHMENT_SIZE_MB} MB.`
                )
                event.currentTarget.value = ""
                return
              }
              setAttachmentError("")
              setAttachments((current) => [...current, ...files])
              event.currentTarget.value = ""
            }}
          />
        </label>
      </div>

      {/* Asset Details */}
      <div className="rounded-lg border p-4">
        <div className="mb-4">
          <h3 className="font-semibold">Order Details</h3>
          <p className="text-sm text-muted-foreground">
            Order items loaded from the selected purchase request. Remove items
            or reduce quantity if needed.
          </p>
        </div>

        {form.formState.errors.details?.root && (
          <p className="mb-2 text-sm text-destructive">
            {form.formState.errors.details.root.message}
          </p>
        )}

        <div className="flex flex-col gap-4">
          {detailFields.length ? (
            detailFields.map((item, index) => (
              <PurchaseOrderDetailSection
                key={item.fieldId}
                index={index}
                control={form.control}
                prDetails={currentPrDetails}
                removeDetail={() => removeDetail(index)}
                canRemove={detailFields.length > 1}
              />
            ))
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Select a purchase request above to populate order items.
            </p>
          )}
        </div>
      </div>

      {/* Summary Card */}
      {detailFields.length > 0 && (
        <div className="rounded-lg border bg-muted/40 p-4">
          <h3 className="mb-4 font-semibold">Summary</h3>
          <div className="ml-auto flex max-w-xs flex-col gap-2 text-right">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal:</span>
              <span className="font-semibold">
                {subtotal.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping Cost:</span>
              <span className="font-semibold">
                {Number(shippingCost).toLocaleString("id-ID")}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t pt-2 text-lg">
              <span className="font-bold">Grand Total:</span>
              <span className="font-bold text-primary">
                {grandTotal.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>
      )}

      <Field>
        <Button
          type="submit"
          id="form"
          disabled={isPending || detailFields.length === 0}
        >
          <LoadingSwap isLoading={isPending}>
            {data?.id ? "Update" : "Create"}
          </LoadingSwap>
        </Button>
      </Field>
    </form>
  )
}
