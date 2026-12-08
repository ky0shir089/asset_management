"use client"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { ASSET_TRANSFER_CONDITIONS, type assetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"
import { ArrowRightLeft } from "lucide-react"
import { DialogTrigger } from "@/components/ui/dialog"
import type { Dispatch, SetStateAction } from "react"

type Transfer = { id: string; transferDate: string; outletName: string; userName: string; status: "PENDING" | "RECEIVED"; receivedAt: Date | null }
type Props = { open: boolean; setOpen: (open: boolean) => void; isPending: boolean; fieldId: string; assetNumber: string; latestTransfer: Transfer | null; outletOptions: { value: string; label: string }[]; userOptions: { value: string; label: string }[]; hasDestinationOutlet: boolean; transferDate: string; setTransferDate: (value: string) => void; condition: string; setCondition: (value: (typeof ASSET_TRANSFER_CONDITIONS)[number] | "") => void; outletId: string; setOutletId: (value: string) => void; userId: string; setUserId: (value: string) => void; errors: Partial<Record<keyof assetTransferSchemaType, string>>; setErrors: Dispatch<SetStateAction<Partial<Record<keyof assetTransferSchemaType, string>>>>; onSubmit: () => void }

export default function AssetLeaseTransferDialog({ open, setOpen, isPending, fieldId, assetNumber, latestTransfer, outletOptions, userOptions, hasDestinationOutlet, transferDate, setTransferDate, condition, setCondition, outletId, setOutletId, userId, setUserId, errors, setErrors, onSubmit }: Props) {
  const conditionOptions = ASSET_TRANSFER_CONDITIONS.map((item) => ({ value: item, label: item }))
  return <Dialog open={open} onOpenChange={(nextOpen) => { if (isPending && !nextOpen) return; if (nextOpen) setErrors({}); setOpen(nextOpen) }}>
    {hasDestinationOutlet && latestTransfer?.status !== "PENDING" && <DialogTrigger render={<Button type="button" size="sm" variant="outline"><ArrowRightLeft className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />{latestTransfer ? "Transfer again" : "Transfer"}</Button>} />}
    <DialogContent showCloseButton={!isPending} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
      <form onSubmit={(event) => { event.preventDefault(); onSubmit() }} className="contents" aria-busy={isPending} noValidate>
        <DialogHeader className="space-y-1"><DialogTitle className="flex items-center gap-2 text-base font-semibold"><ArrowRightLeft className="h-4 w-4 text-primary" />Transfer Asset #{assetNumber}</DialogTitle><DialogDescription className="text-xs text-muted-foreground">Reassign asset location, condition, and user within lease company.</DialogDescription></DialogHeader>
        {latestTransfer && <div className="rounded-lg border bg-muted/40 p-3 text-xs"><span className="font-medium text-foreground">Current Assignment:</span>{" "}<span className="text-muted-foreground">{latestTransfer.outletName} · {latestTransfer.userName} · {latestTransfer.transferDate}</span></div>}
        <FieldGroup className="space-y-4 py-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.transferDate)}><FieldLabel htmlFor={`${fieldId}-date`} className="text-xs font-medium">Transfer Date</FieldLabel><Input id={`${fieldId}-date`} type="date" value={transferDate} onChange={(event) => { setTransferDate(event.target.value); setErrors((current) => ({ ...current, transferDate: undefined })) }} aria-invalid={Boolean(errors.transferDate)} disabled={isPending} required className="h-9 text-xs"/><FieldError>{errors.transferDate}</FieldError></Field>
            <Field data-invalid={Boolean(errors.condition)}><FieldLabel htmlFor={`${fieldId}-condition`} className="text-xs font-medium">Asset Condition</FieldLabel><SearchableSelect id={`${fieldId}-condition`} value={condition} onValueChange={(value) => { setCondition(value as (typeof ASSET_TRANSFER_CONDITIONS)[number] | ""); setErrors((current) => ({ ...current, condition: undefined })) }} options={conditionOptions} placeholder="Select condition" searchPlaceholder="Search condition..." emptyMessage="No matching condition" aria-invalid={Boolean(errors.condition)} disabled={isPending} required/><FieldError>{errors.condition}</FieldError></Field>
          </div>
          <Field data-invalid={Boolean(errors.outletId)}><FieldLabel htmlFor={`${fieldId}-outlet`} className="text-xs font-medium">Destination Outlet</FieldLabel><SearchableSelect id={`${fieldId}-outlet`} value={outletId} onValueChange={(value) => { setOutletId(value); setUserId(""); setErrors((current) => ({ ...current, outletId: undefined, userId: undefined })) }} options={outletOptions} placeholder="Select destination outlet" searchPlaceholder="Search outlet..." emptyMessage="No active outlets for this lease company" aria-invalid={Boolean(errors.outletId)} disabled={isPending || !hasDestinationOutlet} required/><FieldDescription>Active outlets within lease company.</FieldDescription><FieldError>{errors.outletId}</FieldError></Field>
          <Field data-invalid={Boolean(errors.userId)}><FieldLabel htmlFor={`${fieldId}-user`} className="text-xs font-medium">Assigned User</FieldLabel><SearchableSelect id={`${fieldId}-user`} value={userId} onValueChange={(value) => { setUserId(value); setErrors((current) => ({ ...current, userId: undefined })) }} options={userOptions} placeholder={outletId ? "Select assigned user" : "Select outlet first"} searchPlaceholder="Search user..." emptyMessage={outletId ? "No eligible users for this outlet" : "Select an outlet first"} aria-invalid={Boolean(errors.userId)} disabled={isPending || !outletId} required/><FieldDescription>Follows user latest Talenta login assignment.</FieldDescription><FieldError>{errors.userId}</FieldError></Field>
        </FieldGroup>
        <DialogFooter className="gap-2 sm:gap-0"><Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending} size="sm">Cancel</Button><Button type="submit" disabled={isPending || !hasDestinationOutlet} size="sm">{isPending ? "Transferring…" : "Confirm Transfer"}</Button>{isPending && <span className="sr-only" role="status">Transferring asset</span>}</DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}
