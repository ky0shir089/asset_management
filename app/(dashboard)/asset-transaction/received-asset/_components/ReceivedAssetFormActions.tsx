"use client"

import { Button } from "@/components/ui/button"
import { LoadingSwap } from "@/components/ui/loading-swap"

interface ReceivedAssetFormActionsProps {
  isPending: boolean
  hasOversizedFiles: boolean
  onCancel: () => void
}

export function ReceivedAssetFormActions({
  isPending,
  hasOversizedFiles,
  onCancel,
}: ReceivedAssetFormActionsProps) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={isPending || hasOversizedFiles}>
        <LoadingSwap isLoading={isPending}>Receive Asset</LoadingSwap>
      </Button>
    </div>
  )
}
