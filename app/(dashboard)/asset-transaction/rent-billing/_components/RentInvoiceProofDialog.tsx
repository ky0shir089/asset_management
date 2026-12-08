"use client"

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import Image from "next/image"
import type { ProofPreview } from "./rent-invoice-detail-types"

export function RentInvoiceProofDialog({
  proofPreview,
  onClose,
}: {
  proofPreview: ProofPreview | null
  onClose: () => void
}) {
  return (
    <Dialog
      open={proofPreview !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-full max-w-4xl overflow-y-auto sm:max-w-4xl">
        <DialogTitle className="pr-10">{proofPreview?.name}</DialogTitle>
        {proofPreview &&
          (proofPreview.name.toLowerCase().endsWith(".pdf") ? (
            <iframe
              src={proofPreview.url}
              title={proofPreview.name}
              className="h-[70dvh] w-full rounded-md border"
            />
          ) : (
            <Image
              src={proofPreview.url}
              alt={proofPreview.name}
              width={1200}
              height={900}
              unoptimized
              className="max-h-[70dvh] w-full rounded-md object-contain"
            />
          ))}
      </DialogContent>
    </Dialog>
  )
}
