"use client"

import AssetLeasePhotoInput from "@/components/asset-lease-photo-input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { assetLeaseReturnSchemaType } from "@/lib/formSchemas/asset-lease-schema"
import type { Dispatch, RefObject, SetStateAction } from "react"

type Props = { open: boolean; setOpen: (value: boolean) => void; isPending: boolean; fieldId: string; formRef: RefObject<HTMLFormElement | null>; assetNumber: string; defaultReturnDate: string; minimumReturnDate: string; outletOptions: { value: string; label: string }[]; dateEnd: string; setDateEnd: (value: string) => void; outletId: string; setOutletId: (value: string) => void; photos: File[]; setPhotos: (files: File[]) => void; errors: Partial<Record<keyof assetLeaseReturnSchemaType, string>>; setErrors: Dispatch<SetStateAction<Partial<Record<keyof assetLeaseReturnSchemaType, string>>>>; onSubmit: () => void }
export default function AssetLeaseReturnDialog({ open, setOpen, isPending, fieldId, formRef, assetNumber, defaultReturnDate, minimumReturnDate, outletOptions, dateEnd, setDateEnd, outletId, setOutletId, photos, setPhotos, errors, setErrors, onSubmit }: Props) {
  return <Dialog open={open} onOpenChange={(nextOpen) => { if (isPending && !nextOpen) return; if (nextOpen) setErrors({}); setOpen(nextOpen) }}><DialogContent showCloseButton={!isPending} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"><form ref={formRef} onSubmit={(event) => { event.preventDefault(); onSubmit() }} className="contents" aria-busy={isPending} noValidate>
    <DialogHeader><DialogTitle>Return asset {assetNumber}</DialogTitle><DialogDescription>Record actual return and make asset available at receiving LSA outlet.</DialogDescription></DialogHeader>
    <FieldGroup className="space-y-4 py-1">
      <Field data-invalid={Boolean(errors.dateEnd)}><FieldLabel htmlFor={`${fieldId}-date`}>Return date</FieldLabel><Input id={`${fieldId}-date`} type="date" min={minimumReturnDate} max={defaultReturnDate} value={dateEnd} onChange={(event) => { setDateEnd(event.target.value); setErrors((current) => ({ ...current, dateEnd: undefined })) }} aria-invalid={Boolean(errors.dateEnd)} disabled={isPending} required /><FieldError>{errors.dateEnd}</FieldError></Field>
      <Field data-invalid={Boolean(errors.outletId)}><FieldLabel htmlFor={`${fieldId}-outlet`}>Receiving outlet</FieldLabel><SearchableSelect id={`${fieldId}-outlet`} value={outletId} onValueChange={(value) => { setOutletId(value); setErrors((current) => ({ ...current, outletId: undefined })) }} options={outletOptions} placeholder="Select LSA outlet" searchPlaceholder="Search outlet..." emptyMessage="No active LSA outlet" aria-invalid={Boolean(errors.outletId)} disabled={isPending} required /><FieldDescription>Asset becomes TERSEDIA at this outlet.</FieldDescription><FieldError>{errors.outletId}</FieldError></Field>
      <Field data-invalid={Boolean(errors.photos)}><FieldLabel htmlFor={`${fieldId}-photos`}>Return photos</FieldLabel><AssetLeasePhotoInput id={`${fieldId}-photos`} files={photos} onChange={(files) => { setPhotos(files); setErrors((current) => ({ ...current, photos: undefined })) }} describedBy={`${fieldId}-photos-help ${fieldId}-photos-error`} disabled={isPending} /><FieldDescription id={`${fieldId}-photos-help`}>Upload 1–10 photos showing returned asset condition.</FieldDescription><FieldError id={`${fieldId}-photos-error`}>{errors.photos}</FieldError></Field>
    </FieldGroup>
    <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Cancel</Button><Button type="submit" disabled={isPending}>{isPending ? "Returning…" : "Confirm return"}</Button>{isPending && <span className="sr-only" role="status">Returning asset</span>}</DialogFooter>
  </form></DialogContent></Dialog>
}
