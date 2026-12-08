"use client"

import { Button } from "@/components/ui/button"
import { ASSET_TRANSFER_CONDITIONS, assetTransferSchema, type assetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"
import { ArrowRightLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import { assetTransferStore } from "../action"
import AssetLeaseTransferDialog from "./AssetLeaseTransferDialog"

interface AssetLeaseTransferActionProps {
  rentId: string
  rentDetailId: string
  assetNumber: string
  defaultTransferDate: string
  currentOutlet: { id: string; name: string }
  latestTransfer: { id: string; transferDate: string; outletName: string; userName: string; status: "PENDING" | "RECEIVED"; receivedAt: Date | null } | null
  outlets: Array<{ id: string; outletId: string; name: string }>
  users: Array<{ id: string; name: string; outletId: string }>
}

export default function AssetLeaseTransferAction({ rentId, rentDetailId, assetNumber, defaultTransferDate, currentOutlet, latestTransfer, outlets, users }: AssetLeaseTransferActionProps) {
  const router = useRouter()
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [transferDate, setTransferDate] = useState(defaultTransferDate)
  const [condition, setCondition] = useState<(typeof ASSET_TRANSFER_CONDITIONS)[number] | "">("")
  const [outletId, setOutletId] = useState("")
  const [userId, setUserId] = useState("")
  const [errors, setErrors] = useState<Partial<Record<keyof assetTransferSchemaType, string>>>({})
  const eligibleUsers = useMemo(() => users.filter((user) => user.outletId === outletId), [outletId, users])
  const outletOptions = outlets.filter((outlet) => outlet.id !== currentOutlet.id).map((outlet) => ({ value: outlet.id, label: `${outlet.name} (${outlet.outletId})` }))
  const hasDestinationOutlet = outletOptions.length > 0
  const awaitingReceipt = latestTransfer?.status === "PENDING"
  const userOptions = eligibleUsers.map((user) => ({ value: user.id, label: user.name }))

  function resetForm() {
    setTransferDate(defaultTransferDate)
    setCondition("")
    setOutletId("")
    setUserId("")
    setErrors({})
  }

  function submit() {
    const validation = assetTransferSchema.safeParse({ rentId, rentDetailId, transferDate, condition, outletId, userId, expectedOutletId: currentOutlet.id, expectedTransferId: latestTransfer?.id ?? null })
    if (!validation.success) {
      setErrors(Object.fromEntries(validation.error.issues.map((issue) => [issue.path[0], issue.message])))
      return
    }
    setErrors({})
    startTransition(async () => {
      try {
        const result = await assetTransferStore(validation.data)
        if (!result.success) { toast.error(result.message); return }
        toast.success(result.message)
        setOpen(false)
        resetForm()
        router.refresh()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Something went wrong")
      }
    })
  }

  return <div className="flex min-w-44 flex-col items-start gap-2">
    {latestTransfer && <div className="text-xs leading-5 text-muted-foreground"><p className="font-medium text-foreground">{latestTransfer.outletName}</p><p>{latestTransfer.userName}</p><p>{latestTransfer.transferDate}</p></div>}
    <AssetLeaseTransferDialog open={open} setOpen={setOpen} isPending={isPending} fieldId={fieldId} assetNumber={assetNumber} latestTransfer={latestTransfer} outletOptions={outletOptions} userOptions={userOptions} hasDestinationOutlet={hasDestinationOutlet} transferDate={transferDate} setTransferDate={setTransferDate} condition={condition} setCondition={setCondition} outletId={outletId} setOutletId={setOutletId} userId={userId} setUserId={setUserId} errors={errors} setErrors={setErrors} onSubmit={submit} />
    {awaitingReceipt ? <p className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">Awaiting receipt</p> : !hasDestinationOutlet && <p className="text-xs text-muted-foreground">No other active destination outlets.</p>}
  </div>
}
