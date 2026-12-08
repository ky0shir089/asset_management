"use client"

import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import { assetLeaseReturnSchema, type assetLeaseReturnSchemaType } from "@/lib/formSchemas/asset-lease-schema"
import { PackageCheck } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useRef, useState, useTransition } from "react"
import { toast } from "sonner"
import { assetLeaseReturn } from "../action"
import AssetLeaseReturnDialog from "./AssetLeaseReturnDialog"

interface Props { rentId: string; rentDetailId: string; assetNumber: string; defaultReturnDate: string; minimumReturnDate: string; hasPendingTransfer: boolean; outlets: Array<{ id: string; outletId: string; name: string }> }
export default function AssetLeaseReturnAction({ rentId, rentDetailId, assetNumber, defaultReturnDate, minimumReturnDate, hasPendingTransfer, outlets }: Props) {
  const router = useRouter(); const fieldId = useId(); const formRef = useRef<HTMLFormElement>(null)
  const [open, setOpen] = useState(false); const [isPending, startTransition] = useTransition()
  const [dateEnd, setDateEnd] = useState(defaultReturnDate); const [outletId, setOutletId] = useState(""); const [photos, setPhotos] = useState<File[]>([])
  const [errors, setErrors] = useState<Partial<Record<keyof assetLeaseReturnSchemaType, string>>>({})
  const outletOptions = outlets.map(({ id, outletId, name }) => ({ value: id, label: `${name} (${outletId})` }))
  const unavailableMessage = hasPendingTransfer ? "Receive pending transfer before return." : outlets.length === 0 ? "No active LSA receiving outlet." : null
  function resetForm() { setDateEnd(defaultReturnDate); setOutletId(""); setPhotos([]); setErrors({}) }
  function focusFirstError() { requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus()) }
  function submit() {
    const validation = assetLeaseReturnSchema.safeParse({ rentId, rentDetailId, dateEnd, outletId, photos })
    if (!validation.success) { setErrors(Object.fromEntries(validation.error.issues.map((issue) => [issue.path[0], issue.message]))); focusFirstError(); return }
    if (validation.data.dateEnd < minimumReturnDate) { setErrors({ dateEnd: "Return date cannot be before lease start or latest transfer date" }); focusFirstError(); return }
    setErrors({}); const formData = new FormData(); formData.set("rentId", validation.data.rentId); formData.set("rentDetailId", validation.data.rentDetailId); formData.set("dateEnd", validation.data.dateEnd); formData.set("outletId", validation.data.outletId); validation.data.photos.forEach((photo) => formData.append(`photos-${rentDetailId}`, photo))
    startTransition(async () => { try { const result = await assetLeaseReturn(formData); if (!result.success) { toast.error(result.message); return }; toast.success(result.message); setOpen(false); resetForm(); router.refresh() } catch (error) { toast.error(error instanceof Error ? error.message : "Something went wrong") } })
  }
  return <div className="flex min-w-40 flex-col items-start gap-2"><DialogTrigger render={<Button type="button" size="sm" variant="outline" disabled={Boolean(unavailableMessage)}><PackageCheck className="mr-1.5 size-3.5" aria-hidden="true" />Return asset</Button>} /><AssetLeaseReturnDialog open={open} setOpen={setOpen} isPending={isPending} fieldId={fieldId} formRef={formRef} assetNumber={assetNumber} defaultReturnDate={defaultReturnDate} minimumReturnDate={minimumReturnDate} outletOptions={outletOptions} dateEnd={dateEnd} setDateEnd={setDateEnd} outletId={outletId} setOutletId={setOutletId} photos={photos} setPhotos={setPhotos} errors={errors} setErrors={setErrors} onSubmit={submit} />{unavailableMessage && <p className="text-xs text-muted-foreground">{unavailableMessage}</p>}</div>
}
