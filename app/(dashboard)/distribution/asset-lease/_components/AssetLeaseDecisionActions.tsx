"use client"

import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { assetLeaseApprove, assetLeaseReject } from "../action"
import { assetLeaseApproveSchema, assetLeaseRejectSchema } from "@/lib/formSchemas/asset-lease-schema"
import AssetLeaseDecisionDialogs from "./AssetLeaseDecisionDialogs"
import type { LeaseDecisionDetail } from "./AssetLeaseDecisionEvidence"

type Props = { id: string; status: string; rentDate: string; defaultReceiveDate: string; details: LeaseDecisionDetail[] }
export default function AssetLeaseDecisionActions({ id, status, rentDate, defaultReceiveDate, details }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [receiveDate, setReceiveDate] = useState(defaultReceiveDate)
  const [reason, setReason] = useState("")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [approvePhotos, setApprovePhotos] = useState<Record<string, File[]>>({})
  const [rejectPhotos, setRejectPhotos] = useState<Record<string, File[]>>({})
  const [approvePhotoErrors, setApprovePhotoErrors] = useState<Record<string, string>>({})
  const [rejectPhotoErrors, setRejectPhotoErrors] = useState<Record<string, string>>({})
  if (status !== "NEW") return null
  const decisionDetails = (photos: Record<string, File[]>) => details.map((detail) => ({ rentDetailId: detail.id, photos: photos[detail.id] ?? [] }))
  const formData = (photos: Record<string, File[]>, values: Record<string, string>) => {
    const data = new FormData(); Object.entries(values).forEach(([key, value]) => data.set(key, value))
    details.forEach((detail) => (photos[detail.id] ?? []).forEach((photo) => data.append(`photos-${detail.id}`, photo)))
    return data
  }
  const validationError = (issues: Array<{ path: PropertyKey[]; message: string }>) => {
    const photoErrors: Record<string, string> = {}; let formError: string | null = null
    for (const issue of issues) { if (issue.path[0] === "details" && typeof issue.path[1] === "number") { const detail = details[issue.path[1]]; if (detail) photoErrors[detail.id] ??= issue.message } else formError ??= issue.message }
    return { photoErrors, formError }
  }
  function decide(kind: "approve" | "reject") {
    const photos = kind === "approve" ? approvePhotos : rejectPhotos
    const parsed = kind === "approve"
      ? assetLeaseApproveSchema.safeParse({ id, rentDate, receiveDate, details: decisionDetails(photos) })
      : assetLeaseRejectSchema.safeParse({ id, reason, details: decisionDetails(photos) })
    if (!parsed.success) {
      const errors = validationError(parsed.error.issues)
      setFieldError(errors.formError)
      ;(kind === "approve" ? setApprovePhotoErrors : setRejectPhotoErrors)(errors.photoErrors)
      return
    }
    setFieldError(null)
    ;(kind === "approve" ? setApprovePhotoErrors : setRejectPhotoErrors)({})
    startTransition(async () => {
      try {
        const result = kind === "approve"
          ? await assetLeaseApprove(formData(photos, { id, receiveDate }))
          : await assetLeaseReject(formData(photos, { id, reason }))
        if (!result.success) { toast.error(result.message); return }
        toast.success(result.message)
        if (kind === "approve") { setApprovePhotos({}); setApproveOpen(false) } else { setReason(""); setRejectPhotos({}); setRejectOpen(false) }
        router.replace("/distribution/asset-lease")
      } catch (error) { toast.error(error instanceof Error ? error.message : "Something went wrong") }
    })
  }
  return <div className="flex flex-wrap gap-2"><Button type="button" variant="destructive" size="sm" disabled={isPending} onClick={() => { setFieldError(null); setRejectPhotoErrors({}); setRejectOpen(true) }}>Reject</Button><Button type="button" size="sm" disabled={isPending} onClick={() => { setFieldError(null); setApprovePhotoErrors({}); setApproveOpen(true) }}>Approve</Button><AssetLeaseDecisionDialogs details={details} isPending={isPending} approveOpen={approveOpen} setApproveOpen={setApproveOpen} rejectOpen={rejectOpen} setRejectOpen={setRejectOpen} receiveDate={receiveDate} setReceiveDate={setReceiveDate} rentDate={rentDate} reason={reason} setReason={setReason} fieldError={fieldError} setFieldError={setFieldError} approvePhotos={approvePhotos} setApprovePhotos={setApprovePhotos} rejectPhotos={rejectPhotos} setRejectPhotos={setRejectPhotos} approvePhotoErrors={approvePhotoErrors} setApprovePhotoErrors={setApprovePhotoErrors} rejectPhotoErrors={rejectPhotoErrors} setRejectPhotoErrors={setRejectPhotoErrors} onApprove={() => decide("approve")} onReject={() => decide("reject")} />
  </div>
}
